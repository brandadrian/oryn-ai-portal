"""Builds the people who sit in buses, trains and cars (FR-087, FR-088, FR-122) from the near figures of 2027.

The figures of build_people.py are bent into a seat, get fewer triangles and share one picture. Every figure is one
mesh without a skeleton, because nobody sees them move behind the glass and one draw call then does for all.

    python tools/models/seated_people.py FOLDER    (figures of build_people.py with --plain)

Origin: on the seat below the hips, looking to -z like the vehicles. Passengers have their hands in the lap,
drivers reach for the wheel. The picture holds the first look of every figure in the upper half and the second one
in the lower half, side by side in the order of FIGURES.
"""

import json
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

from pack import pack
from people_kit import PAINTED, PARTS, colour

FOLDER = Path(__file__).resolve().parents[2] / "public/assets/models/2027/people"
SOURCE = Path(sys.argv[-1]) if Path(sys.argv[-1]).is_dir() else FOLDER
TRIANGLES = 1800
CELL = 512
FIGURES = {
    # Picture of build_people.py and the colours of its parts for both halves of the sheet
    "man": ("plain", dict(skin="#c99478", hair="#3a2a1f", top="#2c3e55", bottom="#4b5566", shoes="#2b2724"),
            dict(skin="#9a6a4f", hair="#1d1713", top="#6d6f4c", bottom="#2f2e31", shoes="#5a4636")),
    "man-older": ("jacket", dict(skin="#c7927a", hair="#a9a6a0", top="#6a6b6e", bottom="#3b3f47", shoes="#332b26"),
                  dict(skin="#b98468", hair="#8d877e", top="#6b5544", bottom="#8a7c66", shoes="#3d3128")),
    "woman": ("stripes", dict(skin="#d4a287", hair="#5b3a24", top="#8f3f35", bottom="#33405a", shoes="#d8d3ca"),
              dict(skin="#a8745a", hair="#241a15", top="#d6ccb6", bottom="#5d5a52", shoes="#3a3130")),
    "woman-bob": ("plain", dict(skin="#cf9c81", hair="#a5814f", top="#3f6b5b", bottom="#2d2c30", shoes="#4a3a30"),
                  dict(skin="#ba8466", hair="#2d211a", top="#5b7f9c", bottom="#b3a58a", shoes="#ece8df")),
}
DRIVERS = ("man-older", "woman")
# Angles about the axis through both shoulders, negative brings a limb to the front
PASSENGER = {"spine_01": -0.06, "thigh": -1.42, "calf": 1.42, "foot": 0.0, "upperarm": -0.42, "lowerarm": -0.5}
DRIVER = {"spine_01": -0.10, "thigh": -1.38, "calf": 0.55, "foot": 0.2, "upperarm": -0.85, "lowerarm": -0.55}


def read(path):
    data = path.read_bytes()
    length = struct.unpack("<I", data[12:16])[0]
    gltf, binary = json.loads(data[20:20 + length]), data[28 + length:]

    def values(index):
        accessor = gltf["accessors"][index]
        view = gltf["bufferViews"][accessor["bufferView"]]
        kind = {5126: np.float32, 5120: np.int8, 5121: np.uint8, 5123: np.uint16}[accessor["componentType"]]
        wide = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[accessor["type"]]
        start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        row = view.get("byteStride", wide * np.dtype(kind).itemsize) // np.dtype(kind).itemsize
        found = np.frombuffer(binary, kind, accessor["count"] * row, start).reshape(-1, row)[:, :wide]
        return found / np.iinfo(kind).max if accessor.get("normalized") else found

    primitive = gltf["meshes"][0]["primitives"][0]
    attributes = {name: values(index) for name, index in primitive["attributes"].items()}
    skin = gltf["skins"][0]
    # The places of the joints at rest, from the inverse bind matrices
    rests = {gltf["nodes"][joint]["name"]: np.linalg.inv(matrix.reshape(4, 4).T)[:3, 3]
             for joint, matrix in zip(skin["joints"], values(skin["inverseBindMatrices"]))}
    names = [gltf["nodes"][joint]["name"] for joint in skin["joints"]]
    parents = {gltf["nodes"][child]["name"]: node["name"] for node in gltf["nodes"] for child in node.get("children", [])}
    return attributes, values(primitive["indices"]).reshape(-1, 3), names, rests, parents


def posed(attributes, names, rests, parents, pose):
    moves = {}

    def move(name):
        if name not in rests:
            return np.eye(4)
        if name not in moves:
            angle = pose.get(name, pose.get(name[:-2], 0.0))
            turn, there, back = np.eye(4), np.eye(4), np.eye(4)
            turn[1:3, 1:3] = [[np.cos(angle), -np.sin(angle)], [np.sin(angle), np.cos(angle)]]
            there[:3, 3], back[:3, 3] = rests[name], -rests[name]
            moves[name] = move(parents.get(name)) @ there @ turn @ back
        return moves[name]

    matrices = np.stack([move(name) for name in names])
    points = np.c_[attributes["POSITION"], np.ones(len(attributes["POSITION"]))]
    blended = np.einsum("vj,vjab->vab", attributes["WEIGHTS_0"], matrices[attributes["JOINTS_0"]])
    return np.einsum("vab,vb->va", blended, points)[:, :3]


def on_the_seat(points, attributes, names, rests):
    """Moves the lowest point below the hips to the origin."""
    main = np.array(names)[attributes["JOINTS_0"][np.arange(len(points)), attributes["WEIGHTS_0"].argmax(1)]]
    hips = points[np.isin(main, ["pelvis", "thigh_l", "thigh_r"]) & (points[:, 2] < rests["pelvis"][2] + 0.05)]
    return points - np.array([0, np.percentile(hips[:, 1], 2), rests["pelvis"][2]]), main


def build(name, column, label, pose):
    attributes, triangles, names, rests, parents = read(SOURCE / f"{name}.glb")
    points, main = on_the_seat(posed(attributes, names, rests, parents, pose), attributes, names, rests)
    data = bpy.data.meshes.new(label)
    # From y up and looking to +z into the axes of Blender, looking to +y
    data.from_pydata([(-x, z, y) for x, y, z in points], [], triangles.tolist())
    layer = data.uv_layers.new(name="UVMap")
    uvs = attributes["TEXCOORD_0"]
    for loop in data.loops:
        u, v = np.clip(uvs[loop.vertex_index], 0.002, 0.998)
        layer.data[loop.index].uv = ((column + u) / len(FIGURES), 1 - v / 2)
    obj = bpy.data.objects.new(label, data)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    # Head and hands are what one looks at, and the hips are bent most. They keep more of their triangles
    fine = obj.vertex_groups.new(name="coarse")
    for i, bone in enumerate(main):
        fine.add([i], 0.12 if bone == "head" else 0.5 if bone.startswith(("hand", "neck", "pelvis")) else 1.0, "REPLACE")
    weld = obj.modifiers.new("weld", "WELD")
    weld.merge_threshold = 0.0002
    bpy.ops.object.modifier_apply(modifier=weld.name)
    fewer = obj.modifiers.new("fewer", "DECIMATE")
    fewer.vertex_group, fewer.vertex_group_factor = "coarse", 1.0
    fewer.ratio = TRIANGLES / len(obj.data.polygons)
    bpy.ops.object.modifier_apply(modifier=fewer.name)
    obj.vertex_groups.clear()
    obj.data.shade_smooth()
    high = max(vertex.co.z for vertex in obj.data.vertices)
    print(f"{label}: {len(obj.data.polygons)} triangles, {high:.2f} m above the seat")


def coloured(name, look, colours):
    """The picture with other colours, as the shader of the game does it (src/world/people/near-batch.ts)."""
    def light(values):
        return (np.asarray(values, float) / 255) ** 2.2

    with Image.open(SOURCE / f"{name}-{look}.webp") as image:
        painted = light(image.convert("RGB"))
    with Image.open(SOURCE / f"{name}-{look}-parts.webp") as image:
        parts = np.asarray(image.convert("RGB").resize(painted.shape[1::-1], Image.BILINEAR), float) / 255
    tint, covered = np.zeros_like(painted), np.zeros(painted.shape[:2])
    for part, place in PARTS.items():
        share = np.prod([parts[..., i] if place[i] else 1 - parts[..., i] for i in range(3)], axis=0)
        wanted = colours.get(part, colours["top"])
        tint += share[..., None] * light(colour(wanted)) / light(colour(PAINTED[part]))
        covered += share
    tint += (1 - covered)[..., None]
    return Image.fromarray((np.clip(painted * tint, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8))


def picture():
    sheet = Image.new("RGB", (CELL * len(FIGURES), CELL * 2))
    for column, (name, (look, *halves)) in enumerate(FIGURES.items()):
        for row, colours in enumerate(halves):
            image = coloured(name, look, colours)
            sheet.paste(image.resize((CELL, CELL), Image.LANCZOS), (column * CELL, row * CELL))
    sheet.save(FOLDER / "seated.webp", quality=86, method=6)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for column, name in enumerate(FIGURES):
        build(name, column, f"passenger-{name}", PASSENGER)
        if name in DRIVERS:
            build(name, column, f"driver-{name}", DRIVER)
    bpy.ops.export_scene.gltf(filepath=str(FOLDER / "seated.glb"), export_format="GLB", export_yup=True,
                              export_materials="NONE", export_normals=True)
    pack(FOLDER / "seated.glb")
    picture()
