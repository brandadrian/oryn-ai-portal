"""The cars, vans and small lorry of 2027 (FR-122), without brand, as GLB models with one shared picture.

Run from the folder sangal-one, needs the Blender module:  pip install bpy==5.3.1 numpy pillow
    python3 tools/models/car.py

Blender axes: x to the right, y to the front, z up. Nodes: near (paint, trim, glass, lamp, driver, wheel-*),
far, parked (paint, trim with lamps and wheels, glass) and the two places of the number plates.
The game gives `paint` the colour of the car; every other mesh takes the picture, which holds single
colours and the tint of the glass.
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
    "hair": 0x3a2a1e, "shirt": 0x2f5d8a, "steel": 0x9ca1a5,
}
GLASS_FROM = 128  # top of the glass pane in the picture


def swatch(name, corners):
    row, column = divmod(list(COLOURS).index(name), SIZE // FIELD)
    square = ((24, 24), (40, 24), (40, 40), (24, 40))
    return [((column * FIELD + square[i % 4][0]) / SIZE, (row * FIELD + square[i % 4][1]) / SIZE)
            for i in range(corners)]


def glass_uv(point):
    """Tint by height within the windows of this shape, never in the fields of colour above the pane."""
    _, y, z = point
    down = min(1.0, max(0.0, (GLASS_TOP - z) / (GLASS_TOP - BELT + 0.05)))
    along = min(1.0, max(0.0, (y - BACK) / (FRONT - BACK)))
    return along, (GLASS_FROM + 2 + down * (SIZE - GLASS_FROM - 4)) / SIZE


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
    image.save(FOLDER / "car.webp", quality=92, method=6, exact=True)


# ---------- The shapes ----------

# length, half width, belt, roof height, wheel radius, from the front: front axle, base of the windscreen and
# its run, and from the back: rear axle, end of the roof and base of the rear window
CARS = {
    "small": dict(length=3.6, w=0.84, belt=0.97, roof=1.54, r=0.30, axle=0.66, hood=0.86, screen=0.66,
                  rear=0.58, roof_end=0.40, glass_end=0.09, tail=1.00),
    "hatch": dict(length=4.0, w=0.90, belt=0.95, roof=1.50, r=0.32, axle=0.80, hood=1.10, screen=0.80,
                  rear=0.72, roof_end=0.55, glass_end=0.09, tail=1.02),
    "saloon": dict(length=4.35, w=0.91, belt=0.93, roof=1.45, r=0.32, axle=0.85, hood=1.20, screen=0.85,
                   rear=0.90, roof_end=1.15, glass_end=0.50, tail=1.04, quarter=1.02),
    "estate": dict(length=4.4, w=0.91, belt=0.95, roof=1.50, r=0.32, axle=0.85, hood=1.18, screen=0.82,
                   rear=0.90, roof_end=0.34, glass_end=0.09, tail=1.04),
    "suv": dict(length=4.2, w=0.94, belt=1.08, roof=1.70, r=0.37, axle=0.80, hood=1.08, screen=0.70,
                rear=0.72, roof_end=0.40, glass_end=0.09, tail=1.14),
    "van": dict(length=5.4, w=1.00, belt=1.30, roof=2.42, r=0.35, axle=0.95, hood=0.80, screen=0.80,
                rear=1.25, roof_end=0.12, glass_end=0.05, tail=2.30, cab=2.35),
    "box-van": dict(length=5.6, w=0.98, belt=1.30, roof=2.20, r=0.35, axle=0.95, hood=0.80, screen=0.75,
                    rear=1.35, cab=2.40, box=(1.06, 0.72, 2.75)),
    "lorry": dict(length=6.0, w=1.04, belt=1.52, roof=2.40, r=0.42, axle=1.05, hood=0.24, screen=0.40,
                  rear=1.45, cab=1.90, box=(1.14, 0.90, 3.05)),
}


def configure(name):
    """Sets the cross sections and measures of one shape."""
    c = CARS[name]
    half, w, belt, roof = c["length"] / 2, c["w"], c["belt"], c["roof"]
    front, back = half, -half
    cowl = front - c["hood"]
    roof_front = cowl - c["screen"]
    closed = "cab" in c  # no rear seats and windows only beside the driver
    upper = w - (0.12 if closed else 0.29)
    nose = [
        (cowl, w, belt - 0.01, belt + 0.04, upper - 0.01),
        (front - c["hood"] * 0.42, w - 0.02, belt - 0.13, belt - 0.07, upper - 0.07),
        (front - 0.12, w - 0.08, belt - 0.25, belt - 0.19, upper - 0.15),
        (front, w - 0.20, belt - 0.37, belt - 0.31, upper - 0.23),
    ]
    top = [((roof_front + (back + c.get("roof_end", 0.0))) / 2, w, belt, roof, upper + 0.02),
           (roof_front, w, belt, roof - 0.06, upper + 0.01)]
    if "box" in c:
        start = front - c["cab"]
        sections = [(start, w, belt, roof - 0.04, upper)] + [(roof_front - 0.25, w, belt, roof, upper),
                    (roof_front, w, belt, roof - 0.06, upper)] + nose
        glass = (roof_front - 0.75, cowl)
        windows = ((roof_front - 0.70, cowl),)
        roof_y = (start, roof_front)
    else:
        start = back
        roof_rear = back + c["roof_end"]
        sections = [
            (back, w - 0.16, belt - 0.06, c["tail"] - 0.06, upper),
            (back + c["glass_end"], w - 0.06, belt + 0.02, c["tail"] + 0.04, upper + 0.01),
            (roof_rear, w - 0.01, belt + 0.02, roof - (0.05 if closed else 0.14), upper - 0.01),
            (roof_rear + 0.25, w, belt + 0.01, roof - 0.02, upper),
        ] + top + nose
        if closed:
            glass = (front - c["cab"], cowl)
            windows = ((front - c["cab"] + 0.06, cowl),)
            roof_y = (back, roof_front)
        else:
            glass = (back + c["glass_end"], cowl)
            door = roof_front - 0.80
            quarter = back + c.get("quarter", max(c["roof_end"] + 0.15, c["rear"] - 0.35))
            windows = ((quarter, door - 0.05),
                       (door + 0.05, cowl))
            roof_y = (roof_rear, roof_front)
    values = dict(NAME=name, SECTIONS=tuple(sections), START=start, FRONT=front, BACK=back, W=w, BELT=belt,
                  COWL=cowl, GLASS_Y=glass, SIDE_WINDOWS=windows, ROOF_Y=roof_y, WHEEL_R=c["r"], GLASS_TOP=roof,
                  ARCH=c["r"] + 0.07, AXLES=(front - c["axle"], back + c["rear"]), CLOSED=closed,
                  BOX=c.get("box"), SEAT_UP=max(0.0, belt - 0.95) * 0.9)
    globals().update(values)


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
    rise = max(0.0, top - belt)
    if y < COWL and rise > 0.12:
        edge, inner = (upper, top - 0.07), (upper - 0.13, top - 0.012)
    else:
        edge, inner = (w - 0.17, belt + (top - belt) * 0.35 + 0.012), (w - 0.36, belt + (top - belt) * 0.8)
    low = max(0.34, sill)
    return [(w - 0.16, min(sill, belt - 0.2) - 0.04), (w - 0.035, low), (w, max(0.56, sill + 0.03)),
            (w - 0.012, belt - 0.13), (w - 0.07, belt), edge, inner, (0.0, top)]


def stations(detail):
    ys = {row[0] for row in SECTIONS} | {*GLASS_Y, *ROOF_Y} | {v for pair in SIDE_WINDOWS for v in pair}
    ys |= {ROOF_Y[1] - 0.80 - 0.05, ROOF_Y[1] - 0.80 + 0.05}
    # Without a line on both sides of each arch the body would end above the wheel
    steps = 12 if detail else 6
    for axle in AXLES:
        ys |= {axle + ARCH * math.cos(math.pi * i / steps) for i in range(steps + 1)}
    return sorted(y for y in ys if START <= y <= FRONT)


def kind(segment, y):
    """What the strip `segment` of the cross section is at y."""
    cabin = GLASS_Y[0] < y < GLASS_Y[1]
    if segment == 0:
        return "dark"
    if cabin and segment == 4 and any(a < y < b for a, b in SIDE_WINDOWS):
        return "glass"
    if cabin and segment == 4 and not CLOSED:
        return "black" if abs(y - (ROOF_Y[1] - 0.80)) < 0.06 else "paint"
    if cabin and segment in (5, 6) and (y > ROOF_Y[1] or (not CLOSED and y < ROOF_Y[0])):
        return "glass"
    return "paint"


def frames(paint, trim):
    """Pillars along the edge of the roof and the rubber seals around the windows."""
    ys = [y for y in stations(False) if GLASS_Y[0] <= y <= GLASS_Y[1]]
    for side in (-1, 1):
        def point(y, row):
            x, z = section(min(y, COWL - 0.001))[row]
            return side * x, y, z
        for a, b in zip(ys, ys[1:]):
            paint.tube("white", point(a, 5), point(b, 5), 0.032, 6)
            trim.tube("black", point(a, 4), point(b, 4), 0.016, 5)
        for a, b in SIDE_WINDOWS:
            for y in (a, b):
                if y < COWL:
                    trim.tube("black", point(y, 4), point(y, 5), 0.02, 5)
    # Upper and lower edge of the windscreen and the rear window
    edges = [ROOF_Y[1], COWL - 0.001] + ([] if CLOSED else [ROOF_Y[0], GLASS_Y[0] + 0.001])
    for y in edges:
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
                    if "glass" in meshes:
                        meshes["glass"].face(corners, [glass_uv(p) for p in corners])
                    else:
                        meshes["trim"].face(corners, "black")
                else:
                    meshes["paint" if what == "paint" else "trim"].face(corners, what if what != "paint" else "white")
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
    if BOX:
        cargo(meshes, detail)


def cargo(meshes, detail):
    """The box behind the cab on its frame."""
    half, floor, top = BOX
    rear, front = BACK + 0.04, START - 0.06
    meshes["paint"].soft_box("white", (0, (rear + front) / 2, (floor + top) / 2), (2 * half, front - rear, top - floor),
                             0.05)
    trim = meshes["trim"]
    trim.box("dark", (0, (rear + START + 0.4) / 2, floor - 0.12), (1.2, START + 0.4 - rear, 0.2))
    for side in (-1, 1):
        trim.soft_box("dark", (side * (half - 0.2), AXLES[1], WHEEL_R + ARCH * 0.9), (0.36, 2 * ARCH, 0.08), 0.03)
        if detail:
            trim.box("dark", (side * (half - 0.08), (AXLES[1] + START) / 2, floor - 0.22), (0.05, START - AXLES[1] - 1.1, 0.1))
    if detail:
        # Back doors
        trim.box("black", (0, rear - 0.002, (floor + top) / 2), (0.014, 0.006, top - floor - 0.16))
        for x in (-0.16, 0.16):
            trim.tube("steel", (x, rear - 0.015, floor + 0.3), (x, rear - 0.015, top - 0.35), 0.016, 5)


# ---------- Wheels, lights, mirrors, inside ----------

def wheel(mesh, side, y, detail, centre=True):
    sides = 22 if detail else 12
    r = WHEEL_R
    outer, inner = side * (W - 0.005), side * (W - 0.22)
    rim = r - 0.10

    def ring(x0, r0, x1, r1, tint):
        for i in range(sides):
            a, b = math.tau * i / sides, math.tau * (i + 1) / sides
            quad = [(x0, y + r0 * math.cos(a), r + r0 * math.sin(a)),
                    (x0, y + r0 * math.cos(b), r + r0 * math.sin(b)),
                    (x1, y + r1 * math.cos(b), r + r1 * math.sin(b)),
                    (x1, y + r1 * math.cos(a), r + r1 * math.sin(a))]
            mesh.face(quad if side > 0 else quad[::-1], tint)

    ring(inner, r - 0.05, inner + side * 0.04, r, "tyre")
    ring(inner + side * 0.04, r, outer - side * 0.04, r, "tyre")
    ring(outer - side * 0.04, r, outer, r - 0.05, "tyre")
    ring(outer, r - 0.05, outer, rim, "tyre")
    ring(outer, rim, outer, rim - 0.025, "rim")
    ring(outer - side * 0.03, rim - 0.025, outer - side * 0.03, 0.0, "black" if detail else "rim")
    if detail:
        for i in range(5):
            a = math.tau * i / 5
            mesh.tube("rim", (outer - side * 0.012, y, r),
                      (outer - side * 0.012, y + (rim - 0.015) * math.cos(a), r + (rim - 0.015) * math.sin(a)), 0.026, 5)
        ring(outer + side * 0.006, 0.07, outer + side * 0.006, 0.0, "hub")


def arches(mesh):
    for side in (-1, 1):
        for axle in AXLES:
            if BOX and axle == AXLES[1]:
                continue
            steps = [math.pi * i / 12 for i in range(13)]
            rim = [(axle + ARCH * math.cos(a), WHEEL_R + ARCH * math.sin(a)) for a in steps]
            out, deep = side * (W - 0.02), side * (W - 0.30)
            for (y0, z0), (y1, z1) in zip(rim, rim[1:]):
                for quad in ([(out, y0, z0), (out, y1, z1), (deep, y1, z1), (deep, y0, z0)],
                             [(deep, y0, 0.22), (deep, y1, 0.22), (deep, y1, z1), (deep, y0, z0)]):
                    mesh.face(quad, "black")
                    mesh.face(quad[::-1], "black")


def outside(trim, lamp, detail):
    nose_z = BELT - 0.29
    tail_z = BELT - 0.05
    for side in (-1, 1):
        lamp.soft_box("white", (side * W * 0.59, FRONT - 0.065, nose_z), (0.28, 0.12, 0.075), 0.025)
        lamp.soft_box("red", (side * W * 0.74, BACK + 0.035, tail_z), (0.24, 0.09, 0.11), 0.03)
        if not detail:
            continue
        lamp.box("amber", (side * W * 0.79, FRONT - 0.09, nose_z), (0.08, 0.10, 0.05))
        lamp.box("amber", (side * W * 0.79, BACK - 0.01, tail_z - 0.08), (0.10, 0.012, 0.04))
        # Mirror on its stalk
        y, z = COWL - 0.19, BELT + 0.02
        trim.tube("black", (side * (W - 0.08), y + 0.02, z), (side * (W + 0.07), y, z + 0.05), 0.025)
        trim.soft_box("black", (side * (W + 0.11), y, z + 0.08), (0.16, 0.11, 0.18 if CLOSED else 0.12), 0.04)
        trim.box("mirror", (side * (W + 0.11), y - 0.058, z + 0.08), (0.12, 0.006, 0.08))
        # Handles and door gaps
        doors = (ROOF_Y[1] - 0.80,) if CLOSED else (ROOF_Y[1] - 0.80, ROOF_Y[1] - 1.65)
        for at_y in doors:
            trim.soft_box("dark", (side * (W - 0.005), at_y + 0.13, BELT - 0.12), (0.025, 0.15, 0.035), 0.01)
        for at_y in (*doors, COWL - 0.07):
            if at_y > AXLES[1] + ARCH * 0.6:
                trim.box("black", (side * (W - 0.0015), at_y, (BELT + 0.34) / 2), (0.004, 0.012, BELT - 0.38))
    # Grille and bumpers
    trim.soft_box("black", (0, FRONT - 0.035, nose_z - 0.18), (W, 0.10, 0.22), 0.04)
    trim.soft_box("dark", (0, FRONT - 0.08, 0.30), (2 * W - 0.40, 0.16, 0.10), 0.04)
    if not BOX:
        trim.soft_box("dark", (0, BACK + 0.08, 0.34), (2 * W - 0.34, 0.18, 0.16), 0.05)
    if detail:
        for x in (0.32, -0.22):
            trim.tube("black", (x, COWL - 0.03, BELT + 0.06), (x - 0.47, COWL - 0.13, BELT + 0.12), 0.012, 5)


def seats(trim):
    up, seat_y = SEAT_UP, COWL - 1.21
    for x in (-0.40, 0.40):
        trim.soft_box("seat", (x, seat_y, 0.56 + up), (0.50, 0.50, 0.16), 0.06)
        trim.soft_box("seat", (x, seat_y - 0.31, 0.91 + up), (0.48, 0.14, 0.66), 0.06)
        trim.soft_box("seat", (x, seat_y - 0.36, 1.30 + up), (0.26, 0.10, 0.17), 0.04)
    bench = max(seat_y - 0.98, ROOF_Y[0] + 0.12)
    if not CLOSED and bench - 0.4 > BACK:
        trim.soft_box("seat", (0, bench, 0.62 + up), (2 * W - 0.40, 0.48, 0.20), 0.07)
        trim.soft_box("seat", (0, bench - 0.30, 0.96 + up), (2 * W - 0.40, 0.16, 0.60), 0.07)


def inside(trim, driver):
    up, seat_y = SEAT_UP, COWL - 1.21
    rear = max(GLASS_Y[0], BACK + 0.2)
    trim.soft_box("floor", (0, (rear + COWL - 0.1) / 2, 0.34 + up), (2 * W - 0.26, COWL - 0.1 - rear, 0.06), 0.02)
    trim.soft_box("dark", (0, COWL - 0.27, BELT - 0.11), (2 * W - 0.28, 0.34, 0.20), 0.07)
    seats(trim)
    if CLOSED:
        trim.box("dark", (0, GLASS_Y[0] + 0.03, (0.4 + ROOF_Y[1] * 0 + 1.9 + up) / 2), (2 * W - 0.2, 0.04, 1.3 + up))
    wheel_y = COWL - 0.58
    ring = [(-0.40 + 0.18 * math.cos(math.tau * i / 16), wheel_y + 0.06 * math.sin(math.tau * i / 16),
             0.93 + up + 0.17 * math.sin(math.tau * i / 16)) for i in range(17)]
    for a, b in zip(ring, ring[1:]):
        trim.tube("black", a, b, 0.019, 5)
    trim.tube("black", (-0.40, wheel_y, 0.93 + up), (-0.40, wheel_y + 0.25, 0.84 + up), 0.028)
    # The driver sits on the left, hands on the wheel
    driver.soft_box("shirt", (-0.40, seat_y - 0.10, 0.88 + up), (0.40, 0.24, 0.52), 0.10)
    driver.soft_box("skin", (-0.40, seat_y - 0.07, 1.26 + up), (0.20, 0.22, 0.24), 0.08)
    driver.soft_box("hair", (-0.40, seat_y - 0.10, 1.37 + up), (0.22, 0.23, 0.10), 0.045)
    for side in (-1, 1):
        elbow = (-0.40 + side * 0.25, seat_y + 0.20, 0.86 + up)
        driver.tube("shirt", (-0.40 + side * 0.21, seat_y - 0.08, 1.03 + up), elbow, 0.052)
        driver.tube("skin", elbow, (-0.40 + side * 0.17, wheel_y - 0.04, 0.95 + up), 0.033)
        driver.tube("dark", (-0.40 + side * 0.1, seat_y - 0.06, 0.66 + up), (-0.40 + side * 0.12, seat_y + 0.44, 0.68 + up), 0.08)


# ---------- Export ----------

def meshes_of(*names):
    return {name: Mesh() for name in names}


def build(name):
    configure(name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    near, far, parked = empty("near"), empty("far"), empty("parked")

    full = meshes_of("paint", "trim", "glass", "lamp", "driver")
    body(full, detail=True)
    frames(full["paint"], full["trim"])
    arches(full["trim"])
    outside(full["trim"], full["lamp"], detail=True)
    inside(full["trim"], full["driver"])
    for key, mesh in full.items():
        mesh.to_object(key, near, smooth=key == "paint")

    simple = meshes_of("paint", "trim", "lamp")
    body(simple, detail=False)
    outside(simple["trim"], simple["lamp"], detail=False)
    for key, mesh in simple.items():
        mesh.to_object(f"far-{key}", far, smooth=key == "paint")

    # Parked cars are many: see-through, but without the fine parts
    still = meshes_of("paint", "trim", "glass")
    body(still, detail=False)
    arches(still["trim"])
    outside(still["trim"], still["trim"], detail=False)
    seats(still["trim"])
    for y in AXLES:
        for side in (-1, 1):
            wheel(still["trim"], side, y, detail=False)
    for key, mesh in still.items():
        mesh.to_object(f"parked-{key}", parked, smooth=key == "paint")

    for place, y in zip(("front", "rear"), AXLES):
        for hand, side in (("left", -1), ("right", 1)):
            for prefix, parent, detail in (("", near, True), ("far-", far, False)):
                mesh = Mesh()
                wheel(mesh, side, y, detail)
                mesh.to_object(f"{prefix}wheel-{place}-{hand}", parent, (side * (W - 0.11), y, WHEEL_R))
    empty("plate-front", None, (0, FRONT + 0.015, BELT - 0.49 if not CLOSED else 0.62))
    empty("plate-back", None, (0, BACK - 0.015, 0.62 if BOX else BELT - 0.21))
    out = FOLDER / f"{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_materials="NONE",
                              export_normals=True)
    totals = []
    for root in (near, far, parked):
        total = 0
        for obj in (o for o in root.children_recursive if o.type == "MESH"):
            obj.data.calc_loop_triangles()
            total += len(obj.data.loop_triangles)
        totals.append(total)
    print(name, totals, "triangles", out.stat().st_size // 1024, "KB")


def main():
    FOLDER.mkdir(parents=True, exist_ok=True)
    Mesh.swatch = staticmethod(swatch)
    picture()
    for name in CARS:
        build(name)


main()
