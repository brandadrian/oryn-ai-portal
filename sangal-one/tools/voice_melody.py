"""Give a generated voice a sung line: keep its timbre, replace its pitch and stretch its open vowels.

Used by build_voices.py for calls such as Pipo's greeting. Works on the voice made by Piper only, no recording is read.
"""
import wave

import numpy as np
import pyworld

FRAME = 5.0  # milliseconds per analysis frame
ROUGHNESS = 0.75  # below 1: more air in the voice, a shout is never as clean as speech

# One entry per stretch of sound between two closures of the mouth: length in seconds, silence afterwards, pitch as (share of the length, hertz)
MELODIES = {
    # "Hoi mi" high and held, the closed mouth of the "t", then "tenaaand": a very long open "a" that climbs, tips over and sinks
    'greeting': [
        (0.74, 0.11, [(0, 198), (0.2, 205), (0.38, 244), (0.85, 247), (1, 236)]),
        (1.80, 0.0, [(0, 205), (0.06, 212), (0.24, 211), (0.3, 236), (0.42, 250), (0.48, 232), (0.54, 212), (0.62, 221), (0.72, 209), (0.8, 220), (0.92, 205), (1, 186)]),
    ],
}


def open_vowel(spectrum, loud, rate):
    """Range of frames in which the mouth is open, that is the part a singer would hold."""
    hertz = np.linspace(0, rate / 2, spectrum.shape[1])
    band = lambda low, high: spectrum[:, (hertz >= low) & (hertz < high)].mean(axis=1)
    openness = band(550, 1300) / (band(180, 420) + 1e-12) * np.sqrt(loud / loud.max())
    # The last long open stretch carries the call
    best = int(np.argmax(np.convolve(openness, np.ones(9) / 9, 'same')))
    first = last = best
    while first > 0 and openness[first - 1] > openness[best] * 0.45: first -= 1
    while last < len(openness) - 1 and openness[last + 1] > openness[best] * 0.45: last += 1
    return first, last


def read(source):
    with wave.open(str(source)) as file:
        return np.frombuffer(file.readframes(-1), '<i2').astype(float) / 32768, file.getframerate()


def sing_part(sound, rate, length, rest, line):
    """Pitch, timbre and breath of one stretch, `length` seconds long and following `line`."""
    pitch, times = pyworld.harvest(sound, rate, f0_floor=70, f0_ceil=450, frame_period=FRAME)
    spectrum = pyworld.cheaptrick(sound, pitch, times, rate)
    breath = pyworld.d4c(sound, pitch, times, rate)
    audible = np.flatnonzero(spectrum.mean(axis=1) > spectrum.mean(axis=1).max() * 0.002)
    inside = slice(audible[0], audible[-1] + 1)
    pitch, spectrum, breath = pitch[inside], spectrum[inside], breath[inside]
    loud = spectrum.mean(axis=1)
    first, last = open_vowel(spectrum, loud, rate)
    own = len(loud)
    hold = max(round(length * 1000 / FRAME) - (own - (last - first)), 2)
    path = np.concatenate([np.arange(first), np.linspace(first, last, hold), np.arange(last + 1, own)])
    low = np.floor(path).astype(int); high = np.minimum(low + 1, own - 1); mix = (path - low)[:, None]
    wobble = 1 + 0.006 * np.sin(np.arange(len(path)) * FRAME / 1000 * 2 * np.pi * 5.3)
    sung = np.interp(np.linspace(0, 1, len(path)), *zip(*line)) * wobble
    voiced = pitch[np.round(path).astype(int)] > 0
    voiced[first:first + hold] = True
    # The release of a closing consonant is a breath, not another sung tone
    closed = np.flatnonzero(loud[low] < loud.max() * 0.02)
    closed = closed[closed > first + hold]
    release = closed[0] if len(closed) else len(path)
    voiced[release:] = False
    # An even loudness over the held vowel, the source gets quieter towards its end
    shape = np.exp((1 - mix) * np.log(spectrum[low]) + mix * np.log(spectrum[high]))
    level = shape.mean(axis=1)[first:first + hold]
    gain = np.ones(len(path)); gain[first:first + hold] = (level.max() / level) ** 0.7
    gain[release:] = 0.12
    air = ((1 - mix) * breath[low] + mix * breath[high]) ** ROUGHNESS
    # Before a rest the mouth stays closed, the next stretch opens it again
    end = release if rest else len(path)
    return np.where(voiced, sung, 0)[:end], (shape * gain[:, None])[:end], air[:end]


def sing(sources, target, name):
    """Read one mono wave file for each stretch and write them as one call with the melody called `name`."""
    parts = []
    for source, (length, rest, line) in zip(sources, MELODIES[name], strict=True):
        sound, rate = read(source)
        parts.append(sing_part(sound, rate, length, rest, line))
        quiet, width = round(rest * 1000 / FRAME), parts[-1][1].shape[1]
        if quiet: parts.append((np.zeros(quiet), np.full((quiet, width), 1e-12), np.ones((quiet, width))))
    whole = [np.ascontiguousarray(np.concatenate(column)) for column in zip(*parts)]
    result = pyworld.synthesize(*whole, rate, FRAME)
    result *= 0.8 / np.abs(result).max()
    with wave.open(str(target), 'wb') as file:
        file.setnchannels(1); file.setsampwidth(2); file.setframerate(rate)
        file.writeframes((result * 32767).astype('<i2').tobytes())
