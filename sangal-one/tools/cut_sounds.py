#!/usr/bin/env python3
"""Cuts and levels the recordings of the ambient sounds (FR-094, FR-096) for the game.

Usage: python3 -I tools/cut_sounds.py FOLDER
FOLDER holds the originals, see docs/assets/sources/recordings on the branch sounds-recordings.
Needs ffmpeg and numpy. The parts are picked by level, not by ear.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "public/assets/sounds/2027"
LOOP_LUFS = -23.0
PEAK_DB = -3.0


def read(path: Path) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "f32le", "-"],
        check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def levels(x: np.ndarray, step: float) -> np.ndarray:
    n = int(step * RATE)
    return np.array([np.sqrt(np.mean(x[i:i + n] ** 2) + 1e-12) for i in range(0, len(x) - n + 1, n)])


def window(x: np.ndarray, seconds: float, pick: str) -> np.ndarray:
    """The steadiest or the loudest part of this length."""
    step = 0.25
    db = 20 * np.log10(levels(x, step))
    size = int(seconds / step)
    if size >= len(db):
        return x
    parts = [db[i:i + size] for i in range(len(db) - size + 1)]
    # Steady: little change, but not the quiet start or end of the file
    score = [p.std() + (p.mean() < np.median(db) - 6) * 100 if pick == "steady" else -p.mean() for p in parts]
    start = int(np.argmin(score) * step * RATE)
    return x[start:start + int(seconds * RATE)]


def part(x: np.ndarray, start: float, seconds: float) -> np.ndarray:
    return x[int(start * RATE):int((start + seconds) * RATE)]


def steps(x: np.ndarray, count: int) -> list[np.ndarray]:
    """Single steps: loud onsets that are at least 0.35 s apart."""
    env = levels(x, 0.01)
    found: list[int] = []
    for i in np.argsort(env)[::-1]:
        if all(abs(i - j) > 35 for j in found):
            found.append(int(i))
        if len(found) == count:
            break
    cuts = []
    for i in sorted(found):
        cut = part(x, max(0, i * 0.01 - 0.05), 0.3).copy()
        fade = int(0.05 * RATE)
        cut[:int(0.005 * RATE)] *= np.linspace(0, 1, int(0.005 * RATE))
        cut[-fade:] *= np.linspace(1, 0, fade)
        cuts.append(cut)
    return cuts


def lufs(x: np.ndarray) -> float:
    report = subprocess.run(
        ["ffmpeg", "-nostdin", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-af", "ebur128", "-f", "null", "-"],
        input=x.astype(np.float32).tobytes(), check=True, capture_output=True).stderr.decode()
    return float(report.rsplit("I:", 1)[1].split()[0])


def write(name: str, x: np.ndarray, *, loop: bool) -> None:
    peak = 20 * np.log10(np.abs(x).max() + 1e-12)
    gain = PEAK_DB - peak
    if loop:
        gain = min(gain, LOOP_LUFS - lufs(x))
    x = x * 10 ** (gain / 20)
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-",
         "-map_metadata", "-1", "-b:a", "96k", str(OUT / f"{name}.mp3")],
        input=x.astype(np.float32).tobytes(), check=True)


def main(folder: Path) -> None:
    source = lambda name: read(folder / f"{name}.mp3")
    car = source("car-inside-drive")
    # Picked from the course of the level: slow driving early, cruising later
    write("car-slow", part(car, 24, 8), loop=True)
    write("car-fast", part(car, 136, 8), loop=True)
    write("car-idle", window(source("car-idling"), 8, "steady"), loop=True)
    write("car-passing", window(source("car-passing"), 6, "loudest"), loop=False)
    write("bus-inside", window(source("bus-inside"), 16, "steady"), loop=True)
    write("bus-doors", window(source("bus-doors"), 3.5, "loudest"), loop=False)
    write("train-passing", window(source("tram-pass-by"), 12, "loudest"), loop=False)
    for i, cut in enumerate(steps(source("steps-concrete"), 6), 1):
        write(f"step-paving-{i}", cut, loop=False)
    for i, cut in enumerate(steps(source("steps-gravel"), 4), 1):
        write(f"step-gravel-{i}", cut, loop=False)
    for name, file, seconds in [
        ("city-crowd", "city-crowd", 24), ("birds", "birds-garden", 20), ("wind", "wind-trees", 20),
        ("fountain", "fountain-small", 8), ("sausages", "sausages-sizzling", 10), ("terrace", "terrace-crowd", 20),
    ]:
        write(name, window(source(file), seconds, "steady"), loop=True)
    write("stadium", source("stadium-cheering"), loop=False)
    # FR-108
    write("murmur-foyer", window(source("murmur-foyer"), 20, "steady"), loop=True)
    write("murmur-group", window(source("murmur-group"), 12, "steady"), loop=True)
    write("splash-water", window(source("splash-water"), 5, "loudest"), loop=False)
    write("splash-jump", window(source("splash-jump"), 5, "loudest"), loop=False)
    write("swim", window(source("swim"), 6, "loudest"), loop=False)
    write("laughter", source("laughter"), loop=False)


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
