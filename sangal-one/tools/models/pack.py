"""Packs the shapes of vehicles and seated people (FR-089, point 5): about a sixth of the file, less memory.

Corners that are alike are stored once, normals as small whole numbers, and the result is compressed. The game unpacks it with the decoder that comes with three.js. Names, places and empties
stay as they are. Lengths are kept to less than a millimetre.
The scripts of the vehicles call `pack` after the export. Needs Node, which fetches gltfpack when first used.
By hand, for files straight from Blender:  python3 tools/models/pack.py public/assets/models/2027/bus/post.glb
"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

GLTFPACK = "gltfpack@1.3"
# Keep names, materials, extras and places in the picture. Lengths and places stay floats: without a material in
# the file the scale of smaller numbers would be lost
OPTIONS = ["-kn", "-km", "-ke", "-kv", "-vpf", "-vtf", "-vn", "8", "-cc"]


def pack(path):
    """Replaces a fresh export by its packed form. A packed file stays as it is."""
    path = Path(path).resolve()
    if b"EXT_meshopt_compression" in path.read_bytes()[:200_000]:
        return
    small = path.with_suffix(".packed.glb")
    subprocess.run(["npx", "--yes", GLTFPACK, "-i", str(path), "-o", str(small), *OPTIONS], check=True)
    small.replace(path)


if __name__ == "__main__":
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(pack, sys.argv[1:]))
