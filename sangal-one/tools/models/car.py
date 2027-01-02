"""The sample car of 2027 (FR-122): a compact hatchback without brand, as a GLB model with its picture.

Run from the folder sangal-one, needs the Blender module:  pip install bpy==5.3.1 numpy pillow
    python3 tools/models/car.py

Blender axes: x to the right, y to the front, z up. Nodes: near (paint, trim, glass, lamp, driver, wheel-*) and
far. The game gives `paint` the colour of the car; every other mesh takes the picture, which holds single
colours and the tint of the glass. The number plate is added by the game.
"""
import math
import sys
from pathlib import Path

import bpy
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).parent))
from vehicle_mesh import Mesh, empty  # noqa: E402

FOLDER = Path(__file__).resolve().parents[2] / "public/assets/models/2027/car"

# ---------- The picture: fields of one colour and a pane of tinted glass ----------

SIZE, FIELD = 512, 64
COLOURS = {
    "black": 0x14181b, "dark": 0x2a2e31, "tyre": 0x111213, "rim": 0xc3c8cc, "hub": 0x585c60, "seat": 0x3a4148,
    "floor": 0x2f3235, "white": 0xfaf8e8, "red": 0xd61616, "amber": 0xff9614, "mirror": 0x9fb0bc, "skin": 0xd9a27e,
    "hair": 0x3a2a1e, "shirt": 0x2f5d8a,
}
GLASS_FROM = 128  # top of the glass pane in the picture


def swatch(name, corners):
    row, column = divmod(list(COLOURS).index(name), SIZE // FIELD)
    square = ((24, 24), (40, 24), (40, 40), (24, 40))
    return [((column * FIELD + square[i % 4][0]) / SIZE, (row * FIELD + square[i % 4][1]) / SIZE)
            for i in range(corners)]


def glass_uv(point):
    _, y, z = point
    return ((y + 2.2) / 4.4), (GLASS_FROM + (1.55 - z) / 0.65 * (SIZE - GLASS_FROM)) / SIZE


def picture():
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 255))
    draw = ImageDraw.Draw(image)
    for i, colour in enumerate(COLOURS.values()):
        row, column = divmod(i, SIZE // FIELD)
        draw.rectangle([column * FIELD, row * FIELD, column * FIELD + FIELD - 1, row * FIELD + FIELD - 1],
                       ((colour >> 16) & 255, (colour >> 8) & 255, colour & 255))
    for row in range(GLASS_FROM, SIZE):
        sky = max(0.0, 1 - (row - GLASS_FROM) / 280)
        draw.line([(0, row), (SIZE, row)],
                  (int(30 + 90 * sky), int(46 + 106 * sky), int(58 + 118 * sky), int(125 + 55 * sky)))
    image.save(FOLDER / "hatch.webp", quality=92, method=6, exact=True)


# ---------- The body: cross sections from the back to the front ----------

AXLES = (1.33, -1.37)
WHEEL_R, ARCH = 0.33, 0.40
# y, half width, belt height, top at the middle, half width at the top
SECTIONS = (
    (-2.15, 0.76, 0.90, 0.96, 0.62),
    (-2.08, 0.86, 0.98, 1.08, 0.64),
    (-1.72, 0.91, 0.99, 1.38, 0.60),
    (-1.45, 0.92, 0.98, 1.47, 0.61),
    (-0.90, 0.92, 0.96, 1.52, 0.63),
    (-0.30, 0.92, 0.95, 1.52, 0.64),
    (0.22, 0.92, 0.95, 1.46, 0.63),
    (1.05, 0.92, 0.94, 0.99, 0.62),
    (1.70, 0.90, 0.82, 0.88, 0.56),
    (2.03, 0.84, 0.70, 0.76, 0.48),
    (2.15, 0.72, 0.58, 0.64, 0.40),
)
GLASS_Y = (-2.08, 1.05)  # rear window to the base of the windscreen
SIDE_WINDOWS = ((-1.50, -0.56), (-0.46, 1.05))
ROOF_Y = (-1.72, 0.22)


def at(y, column):
    for a, b in zip(SECTIONS, SECTIONS[1:]):
        if y <= b[0]:
            share = (y - a[0]) / (b[0] - a[0])
            return a[column] + (b[column] - a[column]) * max(0.0, share)
    return SECTIONS[-1][column]


def section(y):
    """The right half of the body at y, from the bottom up to the middle of the top."""
    w, belt, top, upper = (at(y, i) for i in (1, 2, 3, 4))
    sill = 0.24
    for axle in AXLES:
        if abs(y - axle) < ARCH:
            sill = max(sill, WHEEL_R + math.sqrt(ARCH ** 2 - (y - axle) ** 2))
    cabin = GLASS_Y[0] < y < GLASS_Y[1]
    rise = max(0.0, top - belt)
    if cabin and rise > 0.12:
        edge, inner = (upper, top - 0.07), (upper - 0.13, top - 0.012)
    else:
        edge, inner = (w - 0.17, belt + (top - belt) * 0.35 + 0.012), (w - 0.36, belt + (top - belt) * 0.8)
    return [(w - 0.16, min(sill, 0.74) - 0.04), (w - 0.035, max(0.34, sill)), (w, max(0.56, sill + 0.03)),
            (w - 0.012, belt - 0.13), (w - 0.07, belt), edge, inner, (0.0, top)]


def stations(detail):
    ys = {row[0] for row in SECTIONS} | {*GLASS_Y, *ROOF_Y} | {v for pair in SIDE_WINDOWS for v in pair}
    ys |= {-0.51, -1.20, 0.65}
    if detail:
        for axle in AXLES:
            ys |= {axle + ARCH * math.cos(math.pi * i / 12) for i in range(13)}
    return sorted(ys)


def kind(segment, y):
    """What the strip `segment` of the cross section is at y."""
    cabin = GLASS_Y[0] < y < GLASS_Y[1]
    if segment == 0:
        return "dark"
    if cabin and segment == 4 and any(a < y < b for a, b in SIDE_WINDOWS):
        return "glass"
    if cabin and segment == 4 and -0.56 < y < -0.46:
        return "black"
    if cabin and segment in (5, 6) and not ROOF_Y[0] < y < ROOF_Y[1]:
        return "glass"
    return "paint"


def frames(paint, trim):
    """Pillars along the edge of the roof and the rubber seals around the windows."""
    ys = [y for y in stations(False) if GLASS_Y[0] <= y <= GLASS_Y[1]]
    for side in (-1, 1):
        def point(y, row):
            x, z = section(y if GLASS_Y[0] < y < GLASS_Y[1] else y * 0.999)[row]
            return side * x, y, z
        for a, b in zip(ys, ys[1:]):
            paint.tube("white", point(a, 5), point(b, 5), 0.032, 6)
            trim.tube("black", point(a, 4), point(b, 4), 0.016, 5)
        for a, b in SIDE_WINDOWS:
            for y in (a, b):
                if y < GLASS_Y[1]:
                    trim.tube("black", point(y, 4), point(y, 5), 0.02, 5)
    # Upper and lower edge of the windscreen and the rear window
    for y in (*ROOF_Y, GLASS_Y[0] + 0.001, GLASS_Y[1] - 0.001):
        half = section(y)
        across = [(half[5][0], y, half[5][1]), (half[6][0], y, half[6][1]), (0, y, half[7][1])]
        across += [(-x, py, z) for x, py, z in across[-2::-1]]
        for a, b in zip(across, across[1:]):
            paint.tube("white", a, b, 0.022, 6)


def body(meshes, detail):
    ys = stations(detail)
    for back, front in zip(ys, ys[1:]):
        rows = section(back), section(front)
        middle = (back + front) / 2
        for segment in range(7):
            quad = [(rows[0][segment][0], back, rows[0][segment][1]), (rows[1][segment][0], front, rows[1][segment][1]),
                    (rows[1][segment + 1][0], front, rows[1][segment + 1][1]),
                    (rows[0][segment + 1][0], back, rows[0][segment + 1][1])]
            mirrored = [(-x, y, z) for x, y, z in quad][::-1]
            what = kind(segment, middle)
            for corners in (quad, mirrored):
                if what == "glass":
                    meshes["glass" if detail else "trim"].face(
                        corners, [glass_uv(p) for p in corners] if detail else "black")
                else:
                    name = "paint" if what == "paint" else "trim"
                    meshes[name].face(corners, what if what != "paint" else "white")
                if detail and what != "glass" and segment in (1, 2, 3) and GLASS_Y[0] < middle < GLASS_Y[1]:
                    # The inner side of the doors, seen through the windows
                    meshes["trim"].face([(x * 0.95, y, z) for x, y, z in corners][::-1], "dark")
        floor = [(-rows[0][0][0], back, rows[0][0][1]), (-rows[1][0][0], front, rows[1][0][1]),
                 (rows[1][0][0], front, rows[1][0][1]), (rows[0][0][0], back, rows[0][0][1])]
        meshes["trim"].face(floor, "dark")
    for y, reverse in ((ys[0], False), (ys[-1], True)):
        half = section(y)
        ring = [(x, y, z) for x, z in half] + [(-x, y, z) for x, z in half[-2::-1]]
        meshes["paint"].face(ring[::-1] if reverse else ring, "white")


# ---------- Wheels, lights, mirrors, inside ----------

def wheel(mesh, side, y, detail):
    sides = 22 if detail else 8
    outer, inner = side * 0.915, side * 0.70

    def ring(x0, r0, x1, r1, tint):
        for i in range(sides):
            a, b = math.tau * i / sides, math.tau * (i + 1) / sides
            quad = [(x0, y + r0 * math.cos(a), WHEEL_R + r0 * math.sin(a)),
                    (x0, y + r0 * math.cos(b), WHEEL_R + r0 * math.sin(b)),
                    (x1, y + r1 * math.cos(b), WHEEL_R + r1 * math.sin(b)),
                    (x1, y + r1 * math.cos(a), WHEEL_R + r1 * math.sin(a))]
            mesh.face(quad if side > 0 else quad[::-1], tint)

    ring(inner, 0.28, inner + side * 0.04, WHEEL_R, "tyre")
    ring(inner + side * 0.04, WHEEL_R, outer - side * 0.04, WHEEL_R, "tyre")
    ring(outer - side * 0.04, WHEEL_R, outer, 0.28, "tyre")
    ring(outer, 0.28, outer, 0.23, "tyre")
    ring(outer, 0.23, outer, 0.205, "rim")
    ring(outer - side * 0.03, 0.205, outer - side * 0.03, 0.0, "black" if detail else "rim")
    if detail:
        for i in range(5):
            a = math.tau * i / 5
            mesh.tube("rim", (outer - side * 0.012, y, WHEEL_R),
                      (outer - side * 0.012, y + 0.215 * math.cos(a), WHEEL_R + 0.215 * math.sin(a)), 0.026, 5)
        ring(outer + side * 0.006, 0.07, outer + side * 0.006, 0.0, "hub")


def arches(mesh):
    for side in (-1, 1):
        for axle in AXLES:
            steps = [math.pi * i / 12 for i in range(13)]
            rim = [(axle + ARCH * math.cos(a), WHEEL_R + ARCH * math.sin(a)) for a in steps]
            for (y0, z0), (y1, z1) in zip(rim, rim[1:]):
                for quad in ([(side * 0.90, y0, z0), (side * 0.90, y1, z1), (side * 0.62, y1, z1), (side * 0.62, y0, z0)],
                             [(side * 0.62, y0, 0.22), (side * 0.62, y1, 0.22), (side * 0.62, y1, z1),
                              (side * 0.62, y0, z0)]):
                    mesh.face(quad, "black")
                    mesh.face(quad[::-1], "black")


def outside(trim, lamp, detail):
    for side in (-1, 1):
        lamp.soft_box("white", (side * 0.54, 2.085, 0.66), (0.28, 0.12, 0.075), 0.025)
        lamp.soft_box("red", (side * 0.66, -2.115, 0.90), (0.26, 0.09, 0.11), 0.03)
        if not detail:
            continue
        lamp.box("amber", (side * 0.72, 2.06, 0.66), (0.08, 0.10, 0.05))
        lamp.box("amber", (side * 0.72, -2.16, 0.82), (0.10, 0.012, 0.04))
        # Mirror on its stalk
        trim.tube("black", (side * 0.84, 0.86, 0.97), (side * 0.99, 0.84, 1.02), 0.025)
        trim.soft_box("black", (side * 1.03, 0.84, 1.05), (0.16, 0.11, 0.12), 0.04)
        trim.box("mirror", (side * 1.03, 0.782, 1.05), (0.12, 0.006, 0.08))
        # Handles and door gaps
        for y in (-0.38, 0.42):
            trim.soft_box("dark", (side * 0.915, y, 0.83), (0.025, 0.15, 0.035), 0.01)
        for y in (-1.22, -0.51, 0.98):
            trim.box("black", (side * 0.9185, y, 0.62), (0.004, 0.012, 0.56))
    # Grille and bumpers
    trim.soft_box("black", (0, 2.10, 0.48), (0.90, 0.10, 0.22), 0.04)
    trim.soft_box("dark", (0, 2.07, 0.30), (1.44, 0.16, 0.10), 0.04)
    trim.soft_box("dark", (0, -2.07, 0.34), (1.50, 0.18, 0.16), 0.05)
    if detail:
        trim.tube("black", (0.32, 1.02, 1.00), (-0.18, 0.93, 1.06), 0.012, 5)
        trim.tube("black", (-0.22, 1.02, 1.00), (-0.66, 0.90, 1.07), 0.012, 5)


def inside(trim, driver):
    trim.soft_box("floor", (0, -0.35, 0.34), (1.56, 2.6, 0.06), 0.02)
    trim.soft_box("dark", (0, 0.78, 0.84), (1.54, 0.34, 0.20), 0.07)
    for x in (-0.38, 0.38):
        trim.soft_box("seat", (x, -0.16, 0.56), (0.50, 0.50, 0.16), 0.06)
        trim.soft_box("seat", (x, -0.47, 0.91), (0.48, 0.14, 0.66), 0.06)
        trim.soft_box("seat", (x, -0.52, 1.30), (0.26, 0.10, 0.17), 0.04)
    trim.soft_box("seat", (0, -1.14, 0.62), (1.46, 0.52, 0.20), 0.07)
    trim.soft_box("seat", (0, -1.46, 0.96), (1.46, 0.16, 0.60), 0.07)
    trim.soft_box("dark", (0, -1.80, 0.95), (1.50, 0.40, 0.05), 0.02)
    ring = [(-0.38 + 0.18 * math.cos(math.tau * i / 16), 0.47 + 0.06 * math.sin(math.tau * i / 16),
             0.93 + 0.17 * math.sin(math.tau * i / 16)) for i in range(17)]
    for a, b in zip(ring, ring[1:]):
        trim.tube("black", a, b, 0.019, 5)
    trim.tube("black", (-0.38, 0.47, 0.93), (-0.38, 0.72, 0.84), 0.028)
    # The driver sits on the left, hands on the wheel
    driver.soft_box("shirt", (-0.38, -0.26, 0.88), (0.40, 0.24, 0.52), 0.10)
    driver.soft_box("skin", (-0.38, -0.23, 1.26), (0.20, 0.22, 0.24), 0.08)
    driver.soft_box("hair", (-0.38, -0.26, 1.37), (0.22, 0.23, 0.10), 0.045)
    for side in (-1, 1):
        elbow = (-0.38 + side * 0.25, 0.04, 0.86)
        driver.tube("shirt", (-0.38 + side * 0.21, -0.24, 1.03), elbow, 0.052)
        driver.tube("skin", elbow, (-0.38 + side * 0.17, 0.43, 0.95), 0.033)
        driver.tube("dark", (-0.38 + side * 0.1, -0.22, 0.66), (-0.38 + side * 0.12, 0.28, 0.68), 0.08)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    FOLDER.mkdir(parents=True, exist_ok=True)
    Mesh.swatch = staticmethod(swatch)
    near, far = empty("near"), empty("far")
    names = ("paint", "trim", "glass", "lamp", "driver")
    meshes = {name: Mesh() for name in names}
    body(meshes, detail=True)
    frames(meshes["paint"], meshes["trim"])
    arches(meshes["trim"])
    outside(meshes["trim"], meshes["lamp"], detail=True)
    inside(meshes["trim"], meshes["driver"])
    for name in names:
        meshes[name].to_object(name, near, smooth=name == "paint")
    simple = {name: Mesh() for name in ("paint", "trim", "lamp")}
    body(simple, detail=False)
    outside(simple["trim"], simple["lamp"], detail=False)
    for name, mesh in simple.items():
        mesh.to_object(f"far-{name}", far, smooth=name == "paint")
    for place, y in zip(("front", "rear"), AXLES):
        for hand, side in (("left", -1), ("right", 1)):
            for prefix, parent, detail in (("", near, True), ("far-", far, False)):
                mesh = Mesh()
                wheel(mesh, side, y, detail)
                mesh.to_object(f"{prefix}wheel-{place}-{hand}", parent, (side * 0.81, y, WHEEL_R))
    out = FOLDER / "hatch.glb"
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_materials="NONE",
                              export_normals=True)
    picture()
    for root in (near, far):
        total = 0
        for obj in (o for o in root.children_recursive if o.type == "MESH"):
            obj.data.calc_loop_triangles()
            total += len(obj.data.loop_triangles)
        print(root.name, total, "triangles")
    print(out.stat().st_size // 1024, "KB")


main()
