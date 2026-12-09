#!/usr/bin/env python3
"""Rendert einen Clip mit dem Wan-2.2-Workflow über die ComfyUI-API (GPU-Modus "video" muss aktiv sein).
  ./render.py "Prompt …" [--seed 7] [--frames 81] [--size 832x480] [--url http://127.0.0.1:8188]
Gibt den Pfad der fertigen MP4 aus (~/Videos/comfyui/video/…)."""
import argparse, json, random, time, urllib.request
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("prompt", nargs="?")
ap.add_argument("--seed", type=int, default=None)
ap.add_argument("--frames", type=int, default=81, help="4n+1, 81 = 5 s bei 16 fps")
ap.add_argument("--size", default="832x480")
ap.add_argument("--url", default="http://127.0.0.1:8188")
a = ap.parse_args()

wf = json.loads((Path(__file__).parent / "workflows" / "wan22-t2v-action.api.json").read_text())
if a.prompt: wf["8"]["inputs"]["text"] = a.prompt
w, h = map(int, a.size.lower().split("x"))
wf["11"]["inputs"].update(width=w, height=h, length=a.frames)
wf["12"]["inputs"]["noise_seed"] = a.seed if a.seed is not None else random.randrange(2**32)

req = urllib.request.Request(a.url + "/prompt", json.dumps({"prompt": wf}).encode(), {"Content-Type": "application/json"})
pid = json.load(urllib.request.urlopen(req))["prompt_id"]
t0 = time.time()
print(f"prompt {pid}, seed {wf['12']['inputs']['noise_seed']} …", flush=True)
while True:
    h = json.load(urllib.request.urlopen(f"{a.url}/history/{pid}")).get(pid)
    if h and h.get("status", {}).get("completed"):
        break
    if h and h.get("status", {}).get("status_str") == "error":
        raise SystemExit(json.dumps(h["status"], indent=2)[:2000])
    time.sleep(2)
for out in h["outputs"].values():
    for f in out.get("images", []) + out.get("videos", []) + out.get("gifs", []):
        print(f"fertig in {time.time() - t0:.0f} s: ~/Videos/comfyui/{f.get('subfolder', '')}/{f['filename']}")
