"""The trains of 2027 (FR-088) as GLB models: SBB FV-Dosto, Thurbo GTW and SOB Traverso, which stand in the station,
and the Stadler Tango of the Appenzeller Bahnen, which drives.

Run from the folder sangal-one, needs the Blender module:  pip install bpy==5.3.1 numpy pillow
    python3 tools/models/trains.py

Shapes and colours after photos of the real trains, see docs/assets/sources/vehicles-2027.md. Nothing is copied from
a photo. Blender axes: x to the right, y to the front, z up from the top of the rails.
Nodes of each car: near (body, glass, inside, lamp, people, driver, pantograph) and far (one mesh). All cars share one
picture with single colours, the tint of the glass and the lettering. The Tango also has the nodes yellow (the strip
that tells the halves apart), lamp-front, lamp-tail, pan-up and pan-down, which the game shows as needed. Its measures
are those of world/vehicles/train-model.ts, as the game adds lettering and open doors.
"""
import math
import sys
from pathlib import Path

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
from vehicle_mesh import Mesh, empty  # noqa: E402

FOLDER = Path(__file__).resolve().parents[2] / "public/assets/models/2027/train"

# ---------- The picture ----------

SIZE, FIELD = 1024, 64
COLOURS = {
    "white": 0xf1f2f0, "red": 0xd5261e, "black": 0x15181b, "dark": 0x2a2e31, "grey": 0x8b9094, "roof": 0xa9adb0,
    "copper": 0xc07a50, "copper_dark": 0x9c5f3d, "signal": 0xe0182d, "lilac": 0xa070b8, "yellow": 0xf2b71c,
    "steel": 0xb9bec2, "bogie": 0x3a3633, "wheel": 0x6a655f, "floor": 0x5a5e61, "wall": 0xd2d3cf, "ceiling": 0xe9e8e2,
    "seat": 0x2f4257, "seat_red": 0x8e2f35, "seat_green": 0x49644f, "lamp": 0xfff6dc, "tail": 0xc01818, "blue": 0x2b3f8c,
    "skin": 0xd9a27e, "hair": 0x3a2a1e, "shirt": 0x2f5d8a, "wine": 0x8a3b3b, "ochre": 0x8a6a32, "green": 0x3f6b46,
    "silver": 0xc9cdd0, "display": 0xffa030, "ab_red": 0xdb1f26, "ab_deep": 0xb5161d, "line": 0xf4c316,
}
GLASS_FROM, GLASS_TO = 192, 512
# Lettering: text, colour of the letters and the ground, its row in the picture
SIGNS = {
    "sbb": ((("SBB CFF FFS", "black"),), "white"),
    "thurbo": ((("t", "red"), ("h", "red"), ("u", "green"), ("r", "yellow"), ("b", "blue"), ("o", "lilac")), "white"),
    "traverso": ((("TRAVERSO", "white"),), "black"),
    "sob": ((("SOB", "signal"),), "copper"),
}
SIGN_TOP, SIGN_HIGH = 540, 100
sign_width = {}


def rgb(name):
    value = COLOURS[name]
    return (value >> 16) & 255, (value >> 8) & 255, value & 255


def swatch(name, corners):
    row, column = divmod(list(COLOURS).index(name), SIZE // FIELD)
    square = ((24, 24), (40, 24), (40, 40), (24, 40))
    return [((column * FIELD + square[i % 4][0]) / SIZE, (row * FIELD + square[i % 4][1]) / SIZE)
            for i in range(corners)]


def glass_uv(point):
    """Runs over every pane alike: bright at its upper edge, dark below."""
    _, y, z = point
    share = (z * 0.8) % 1 if STYLE == "dosto" else min(1, max(0, (3.0 - z) / 2))
    return (y / 27 + 0.5) % 1, (GLASS_FROM + 4 + share * (GLASS_TO - GLASS_FROM - 8)) / SIZE


def picture():
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 255))
    draw = ImageDraw.Draw(image)
    for i, name in enumerate(COLOURS):
        row, column = divmod(i, SIZE // FIELD)
        draw.rectangle([column * FIELD, row * FIELD, column * FIELD + FIELD - 1, row * FIELD + FIELD - 1], rgb(name))
    for row in range(GLASS_FROM, GLASS_TO):
        sky = max(0.0, 1 - (row - GLASS_FROM) / 260)
        draw.line([(0, row), (SIZE, row)],
                  (int(28 + 80 * sky), int(40 + 98 * sky), int(50 + 110 * sky), int(120 + 40 * sky)))
    font = ImageFont.truetype("DejaVuSans-Bold.ttf", 76)
    for i, (name, (letters, ground)) in enumerate(SIGNS.items()):
        top = SIGN_TOP + i * SIGN_HIGH
        draw.rectangle([0, top, SIZE, top + SIGN_HIGH - 1], rgb(ground))
        left = 12
        for text, tint in letters:
            draw.text((left, top + SIGN_HIGH / 2), text, rgb(tint), font=font, anchor="lm")
            left += draw.textlength(text, font)
        sign_width[name] = left + 12
    image.save(FOLDER / "train.webp", quality=92, method=6, exact=True)


# ---------- The kinds of cars ----------

def row(low, high, first, last, wide, gap):
    """Windows `wide` metres long from first to last."""
    count = max(1, round((last - first + gap) / (wide + gap)))
    step = (last - first + gap) / count
    return [(first + i * step, first + (i + 1) * step - gap, low, high) for i in range(count)]


STYLES = {
    "dosto": dict(
        height=4.55, bottom=0.34, floors=(0.62, 2.55), seat="seat", body="white",
        width=((0.34, 1.30), (0.60, 1.38), (1.00, 1.40), (3.00, 1.40), (3.70, 1.29), (4.15, 1.05), (4.40, 0.74), (4.55, 0.40)),
        nose=((0.34, 0.45), (0.80, 0.05), (1.20, 0.0), (1.80, 0.08), (2.20, 0.28), (3.60, 1.05), (4.15, 1.55), (4.40, 2.1), (4.55, 3.0)),
        heights=(0.34, 0.60, 0.95, 1.10, 1.20, 1.50, 1.80, 2.15, 2.35, 2.60, 3.00, 3.10, 3.40, 3.70, 3.82, 4.15, 4.40, 4.55),
        door=(0.55, 2.60), screen=(2.15, 3.70)),
    "traverso": dict(
        height=4.05, bottom=0.30, floors=(0.95,), seat="seat_red", body="copper",
        width=((0.30, 1.25), (0.70, 1.38), (1.40, 1.41), (2.60, 1.38), (3.20, 1.25), (3.65, 1.00), (3.90, 0.70), (4.05, 0.35)),
        nose=((0.30, 0.75), (0.70, 0.12), (1.20, 0.0), (1.55, 0.12), (1.90, 0.45), (2.60, 1.15), (3.20, 1.80), (3.65, 2.45), (3.90, 3.1), (4.05, 4.0)),
        heights=(0.30, 0.50, 0.75, 1.20, 1.38, 1.48, 1.60, 1.90, 2.20, 2.45, 2.62, 2.74, 2.84, 3.20, 3.50, 3.65, 3.90, 4.05),
        door=(0.50, 2.74), screen=(1.90, 3.50)),
    "gtw": dict(
        height=3.80, bottom=0.34, floors=(0.66,), seat="seat_green", body="white",
        width=((0.34, 1.36), (0.60, 1.46), (1.10, 1.50), (2.40, 1.48), (2.95, 1.34), (3.35, 1.08), (3.65, 0.72), (3.80, 0.35)),
        nose=((0.34, 0.60), (0.80, 0.10), (1.20, 0.0), (1.65, 0.05), (2.20, 0.35), (2.95, 0.95), (3.35, 1.5), (3.65, 2.3), (3.80, 3.3)),
        heights=(0.34, 0.50, 0.80, 1.10, 1.25, 1.35, 1.65, 2.10, 2.45, 2.55, 2.66, 2.95, 3.15, 3.35, 3.65, 3.80),
        door=(0.50, 2.66), screen=(1.35, 3.15)),
    "tango": dict(
        height=3.50, bottom=0.34, floors=(0.42,), seat="seat", body="ab_red",
        width=((0.34, 1.12), (0.50, 1.19), (1.30, 1.20), (2.62, 1.20), (2.78, 1.19), (3.20, 1.09), (3.42, 0.86), (3.50, 0.30)),
        nose=((0.34, 0.25), (0.55, 0.06), (0.98, 0.0), (1.16, 0.06), (1.60, 0.14), (2.20, 0.28), (2.78, 0.44), (3.20, 0.62), (3.42, 0.95), (3.50, 1.3)),
        heights=(0.34, 0.42, 0.50, 0.62, 0.98, 1.16, 1.30, 1.38, 1.70, 2.20, 2.50, 2.62, 2.78, 3.00, 3.20, 3.34, 3.42, 3.50),
        door=(0.42, 2.62), screen=(1.16, 3.00)),
}


def dosto(length, cab):
    half = length / 2
    last = half - (5.0 if cab else 0.9)
    front = half - 5.9 if cab else half - 6.2
    doors = [(front, "red"), (-half + 6.2, "red")]
    windows = row(3.10, 3.70, -half + 0.9, last, 1.28, 0.24)
    windows += row(1.10, 1.80, -half + 7.3, front - 1.1, 1.28, 0.24)
    # Above the bogies the floor is higher
    windows += row(1.80, 2.35, -half + 1.2, -half + 4.9, 1.6, 0.35)
    if not cab:
        windows += row(1.80, 2.35, half - 4.9, half - 1.2, 1.6, 0.35)
    return doors, windows, (half - 3.1, -half + 3.0)


def traverso(length, cab):
    half = length / 2
    doors = [(1.4 if cab else 0.0, "silver")]
    windows = row(1.60, 2.62, -half + 0.8, doors[0][0] - 0.85, 1.9, 0.10)
    windows += row(1.60, 2.62, doors[0][0] + 0.85, half - (6.0 if cab else 0.8), 1.9, 0.10)
    return doors, windows, ((half - 4.0, -half) if cab else (-half,))


def gtw(length, cab):
    half = length / 2
    if length < 6:
        return [], [], (0.0,)
    doors = [(half - 7.3, "lilac")] if cab else [(0.0, "yellow")]
    windows = row(1.35, 2.55, -half + 0.7, doors[0][0] - 0.85, 1.75, 0.10)
    windows += row(1.35, 2.55, doors[0][0] + 0.85, half - (3.2 if cab else 0.7), 1.75, 0.10)
    return doors, windows, ((half - 3.3,) if cab else (-half,))


# Door and windows of the Tango: distances from the front of each part, and the middle of its bogie
TANGO = {
    11.28: (7.43, ((2.5, 3.5), (3.65, 5.05), (5.15, 6.5), (8.4, 9.75), (9.85, 11.1)), 1.80),
    3.77: (None, ((0.12, 1.85), (1.95, 3.65)), 0.0),
    9.36: (3.05, ((0.15, 2.1), (4, 5.6), (5.7, 7.3), (7.4, 9.2)), -2.44),
}


def tango(length, cab):
    half = length / 2
    door, wins, bogie_at = TANGO[length]
    windows = [(half - b, half - a, 1.38, 2.50) for a, b in wins]
    return [(half - door, "silver")] if door else [], windows, (bogie_at,)


# name: style, length, has a cab at the front
CARS = {
    "dosto-head": ("dosto", 25.10, True), "dosto-mid": ("dosto", 25.06, False),
    "traverso-head": ("traverso", 19.90, True), "traverso-mid": ("traverso", 18.40, False),
    "gtw-head": ("gtw", 17.45, True), "gtw-mid": ("gtw", 15.05, False), "gtw-drive": ("gtw", 4.50, False),
    "tango-head": ("tango", 11.28, True), "tango-short": ("tango", 3.77, False), "tango-mid": ("tango", 9.36, False),
}
GAP = 0.16  # half of the gangway between two cars


def configure(name):
    style, length, cab = CARS[name]
    doors, windows, bogies = {"dosto": dosto, "traverso": traverso, "gtw": gtw, "tango": tango}[style](length, cab)
    gap = 0.0 if style == "tango" else GAP  # the game draws the bellows of the Tango
    globals().update(NAME=name, STYLE=style, CAB=cab, HALF=length / 2, DOORS=doors, WINDOWS=windows, BOGIES=bogies,
                     S=STYLES[style], FRONT_Y=length / 2 - (0 if cab else gap), BACK_Y=-length / 2 + gap)


def curve(points, z):
    if z <= points[0][0]:
        return points[0][1]
    for (a, va), (b, vb) in zip(points, points[1:]):
        if z <= b:
            return va + (vb - va) * (z - a) / (b - a)
    return points[-1][1]


DOOR_HALF = 0.68
# Lines that lean back over the side of the head: distance from the front, its growth per metre of height, and the
# heights between which it leans
LEANS = {
    "dosto": ((1.50, 0.75, 1.0, 3.7), (1.90, 0.75, 1.0, 3.7), (2.90, 0.75, 1.0, 3.7)),
    "traverso": ((4.90, 0.35, 1.4, 2.84), (5.35, 0.35, 1.4, 2.84)),
    "gtw": ((1.55, 0.50, 1.3, 2.66),),
    "tango": ((0.95, 0.20, 1.16, 2.62),),
}


def lean(number, z):
    start, growth, low, high = LEANS[STYLE][number]
    return start + (min(max(z, low), high) - low) * growth


def cell(where, x, y, z):
    """Colour of a cell of the shell, or "glass"."""
    return {"dosto": cell_dosto, "traverso": cell_traverso, "gtw": cell_gtw, "tango": cell_tango}[STYLE](where, x, y, z)


def opening(y, z):
    """Doors and windows of the sides."""
    low, top = S["door"]
    for door, tint in DOORS:
        if abs(y - door) < DOOR_HALF and low < z < top:
            wing = 0.12 < abs(y - door) < DOOR_HALF - 0.14
            return "glass" if wing and 1.5 < z < top - 0.2 else tint
    if any(a < y < b and low < z < high for a, b, low, high in WINDOWS):
        return "glass"
    return None


def cell_dosto(where, x, y, z):
    back = HALF - y  # from the front of the train
    if where == "front":
        low, high = S["screen"]
        if low < z < high and abs(x) < 1.0:
            return "glass"
        if 1.20 < z < 4.0 and abs(x) < 1.12:
            return "black"
        if 0.95 < z < 1.20 and abs(x) < 1.12:
            return "silver"
        return "red" if z > 0.60 else "black"
    found = opening(y, z)
    if found:
        return found
    if CAB:
        # The red of the head leans back over the side, with the black window of the cab in it
        if 2.15 < z < 3.70 and lean(0, z) < back < lean(2, z):
            return "black"
        if back < lean(1, z) and z > 0.60:
            return "red"
    if z > 3.82:
        return "roof" if z > 4.15 else "white"
    return "black" if z < 0.95 else "white"


def cell_traverso(where, x, y, z):
    back = HALF - y
    if where == "front":
        low, high = S["screen"]
        if low < z < high and abs(x) < 0.98:
            return "glass"
        if low - 0.1 < z < 3.65 and abs(x) < 1.12:
            return "black"
        return "black" if 0.50 < z < 1.20 and abs(x) < 0.70 else "copper"
    found = opening(y, z)
    if found:
        return found
    wedge = lean(0, z) if CAB else 0
    if back > wedge:
        if 1.48 < z < 2.74:
            return "black" if not CAB or back > lean(1, z) else "signal"
        if 1.38 < z < 1.48 or 2.74 < z < 2.84:
            return "signal"
    elif 1.90 < z < 2.62 and 2.4 < back < 3.6:
        return "black"
    if z > 3.20:
        return "copper_dark" if z > 3.65 else "copper"
    return "dark" if z < 0.50 else "copper"


def cell_gtw(where, x, y, z):
    back = HALF - y
    if where == "front":
        low, high = S["screen"]
        if 1.65 < z < 2.95 and abs(x) < 1.0:
            return "glass"
        if 1.25 < z < 3.35 and abs(x) < 1.10:
            return "black"
        return "white" if z > 0.80 else "dark"
    found = opening(y, z)
    if found:
        return found
    if HALF < 3:
        # The drive unit has louvres instead of windows
        return "dark" if 1.25 < z < 2.66 and abs(y) < 1.7 and int((z - 1.25) / 0.2) % 2 == 0 else ("grey" if z < 0.8 else "white")
    if CAB and back < 3.1:
        if 1.35 < z < 2.66 and lean(0, z) < back:
            return "glass" if back < 2.7 else "black"
        return "white" if z > 0.50 else "dark"
    if 2.55 < z < 2.66 and CAB and back < 7:
        return "yellow"  # first class
    if 1.25 < z < 2.66:
        return "black"
    return "dark" if z < 0.50 else "white"


def cell_tango(where, x, y, z):
    back = HALF - y
    if where == "front":
        low, high = S["screen"]
        if z < 0.98:
            return "ab_red" if z > 0.50 else "ab_deep"
        if low < z < high and abs(x) < 0.90:
            return "glass"
        return "black" if z < 3.42 else "ab_red"
    found = opening(y, z)
    if found:
        return found
    if CAB and back < 2.35 and 0.98 < z < 2.78:
        return "glass" if back > lean(0, z) and back < 2.1 and 1.38 < z < 2.50 else "black"
    if 1.30 < z < 2.62:
        return "black"
    if 2.62 < z < 2.78:
        return "white"
    if CAB and 1.75 < back < 2.6 and 3.00 < z < 3.20:
        return "black"  # vents
    return "ab_deep" if z < 0.50 or z > 3.42 else "ab_red"


# ---------- The shell ----------

def outline(z, columns):
    w, back = curve(S["width"], z), BACK_Y
    front = FRONT_Y - (curve(S["nose"], z) if CAB else 0)
    radius = min(0.5 if STYLE == "tango" else 1.0, w * 0.8) if CAB else 0.02
    points = []
    for kind, value in columns:
        if kind in ("right", "left"):
            # The places keep their distance to the front where the head leans back
            y = HALF - lean(value[1], z) if isinstance(value, tuple) else value
            y = min(max(y, back), front - radius * 1.25)
            points.append((w if kind == "right" else -w, y))
        elif kind == "arc":
            side = 1 if value < math.pi / 2 else -1
            points.append((side * (w - radius) + radius * math.cos(value), front - radius * 1.25 * (1 - math.sin(value))))
        else:
            points.append((value * (w - radius), front))
    return points


def columns_of(detail):
    ys = {BACK_Y, FRONT_Y}
    if detail:
        for a, b, *_ in WINDOWS:
            ys |= {a, b}
        for door, _ in DOORS:
            ys |= {door + s * v for s in (-1, 1) for v in (0.12, DOOR_HALF - 0.14, DOOR_HALF)}
    else:
        for door, _ in DOORS:
            ys |= {door - DOOR_HALF, door + DOOR_HALF}
    if CAB:
        ys |= {HALF - v for v in {"dosto": (), "traverso": (2.4, 3.6), "gtw": (2.7, 3.1), "tango": (1.75, 2.1, 2.35, 2.6)}[STYLE]}
    if HALF < 3:
        ys |= {-1.7, 1.7}
    places = [(y, y) for y in ys]
    if CAB:
        places += [(HALF - LEANS[STYLE][i][0], ("lean", i)) for i in range(len(LEANS[STYLE]))]
    ys = [value for _, value in sorted(places, key=lambda place: place[0])]
    turns = 5 if detail else 2
    columns = [("right", y) for y in ys]
    if CAB:
        columns += [("arc", math.pi / 2 * i / turns) for i in range(1, turns)]
        columns += [("front", v) for v in (1, 0.0, -1)]
        columns += [("arc", math.pi / 2 + math.pi / 2 * i / turns) for i in range(1, turns)]
    columns += [("left", y) for y in reversed(ys)]
    return columns


def is_plain(columns, first, last):
    """All columns from first to last stand upright on one side, behind the head."""
    limit = HALF - (2.7 if STYLE == "tango" else 6.0) if CAB else HALF
    return all(columns[n][0] == columns[first][0] in ("right", "left") and not isinstance(columns[n][1], tuple)
               and columns[n][1] <= limit for n in range(first, min(last + 2, len(columns)))) and last + 1 < len(columns)


def what_is(columns, rings, i, j, z):
    """Colour of the cell between column i and the next one."""
    k = (i + 1) % len(columns)
    # The wall at the back, mostly behind the gangway
    if k == 0 or (not CAB and columns[i][0] != columns[k][0]):
        return "dark"
    x, y = ((rings[j][i][n] + rings[j][k][n] + rings[j + 1][i][n] + rings[j + 1][k][n]) / 4 for n in (0, 1))
    is_front = {columns[i][0], columns[k][0]} & {"front", "arc"}
    return cell("front" if is_front else "side", x, y, z)


def shell(meshes, detail):
    columns = columns_of(detail)
    heights = S["heights"]
    rings = [outline(z, columns) for z in heights]
    count = len(columns)
    for j in range(len(heights) - 1):
        low, high = heights[j], heights[j + 1]
        kinds = [what_is(columns, rings, i, j, (low + high) / 2) for i in range(count)]
        i = 0
        while i < count:
            k = i + 1
            # Neighbours of one colour on a straight side become one face
            while k < count and kinds[k] == kinds[i] != "glass" and is_plain(columns, i, k):
                k += 1
            what, last = kinds[i], k % count
            quad = [(*rings[j][i], low), (*rings[j][last], low), (*rings[j + 1][last], high), (*rings[j + 1][i], high)]
            i = k
            if what == "glass" and detail:
                meshes["glass"].face(quad, [glass_uv(p) for p in quad])
                continue
            meshes["body"].face(quad, "black" if what == "glass" else what)
            if detail and low >= S["floors"][0] - 0.1 and high < S["height"] - 0.3:
                meshes["inside"].face([(x * 0.975, y * 0.998, z) for x, y, z in quad][::-1],
                                      "ceiling" if low > 3.0 and STYLE != "dosto" or low > 3.8 else "wall")
    meshes["body"].face([(*p, heights[-1]) for p in rings[-1]], "copper_dark" if STYLE == "traverso" else "roof")
    meshes["body"].face([(*p, heights[0]) for p in rings[0]][::-1], "dark")


# ---------- Around the shell ----------

def small_bogie(mesh, y, detail):
    """Metre gauge, mostly behind the skirts."""
    sides = 14 if detail else 8
    mesh.box("bogie", (0, y, 0.40), (1.7, 2.3, 0.22))
    for side in (-1, 1):
        mesh.box("bogie", (side * 1.02, y, 0.40), (0.24, 2.4, 0.24))
        for axle in (-0.95, 0.95):
            mesh.tube("wheel", (side * 0.52, y + axle, 0.33), (side * 0.66, y + axle, 0.33), 0.33, sides)
            ring = [(side * 0.66, y + axle + 0.33 * math.cos(math.tau * i / sides), 0.33 + 0.33 * math.sin(math.tau * i / sides))
                    for i in range(sides)]
            mesh.face(ring if side > 0 else ring[::-1], "wheel")


def bogie(mesh, y, detail):
    if STYLE == "tango":
        small_bogie(mesh, y, detail)
        return
    for side in (-1, 1):
        mesh.box("bogie", (side * 1.02, y, 0.52), (0.14, 3.0, 0.24))
        mesh.box("bogie", (side * 1.02, y, 0.72), (0.20, 0.9, 0.22))
        for axle in (-1.15, 1.15):
            sides = 16 if detail else 8
            ring = [(y + axle + 0.43 * math.cos(math.tau * i / sides), 0.43 + 0.43 * math.sin(math.tau * i / sides))
                    for i in range(sides)]
            out, inner = side * 0.80, side * 0.68
            face = [(out, a, b) for a, b in ring]
            mesh.face(face if side > 0 else face[::-1], "wheel")
            for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
                quad = [(inner, a, b), (inner, c, d), (out, c, d), (out, a, b)]
                mesh.face(quad if side > 0 else quad[::-1], "bogie")
            if detail:
                mesh.soft_box("grey", (side * 1.10, y + axle, 0.46), (0.12, 0.34, 0.30), 0.06)
    if detail:
        for axle in (-1.15, 1.15):
            mesh.tube("bogie", (-0.7, y + axle, 0.43), (0.7, y + axle, 0.43), 0.08, 6)


def sign(mesh, name, side, y, z, high):
    """Lettering on the side: reads from left to right, seen from outside."""
    long = high * sign_width[name] / SIGN_HIGH
    x = side * (curve(S["width"], z) + 0.012)
    top = SIGN_TOP + list(SIGNS).index(name) * SIGN_HIGH
    left, right = 0.0, sign_width[name] / SIZE
    a, b = (y - side * long / 2), (y + side * long / 2)
    mesh.face([(x, a, z - high / 2), (x, b, z - high / 2), (x, b, z + high / 2), (x, a, z + high / 2)],
              [(left, (top + SIGN_HIGH - 2) / SIZE), (right, (top + SIGN_HIGH - 2) / SIZE), (right, (top + 2) / SIZE), (left, (top + 2) / SIZE)])


def around(body, lamp, detail):
    roof = S["height"]
    # The gangway to the next car
    for end in () if STYLE == "tango" else (-1,) if CAB else (-1, 1):
        body.box("dark", (0, end * (HALF - GAP / 2), (roof + 0.5) / 2), (2.0, GAP + 0.02, roof - 1.1))
    for y in BOGIES:
        bogie(body, y, detail)
    # Equipment on the roof and under the floor
    tint = "copper_dark" if STYLE == "traverso" else "roof"
    low = {"dosto": 0.14, "traverso": 0.24, "gtw": 0.30, "tango": 0.26}[STYLE]
    spots = (0.0,) if HALF < 3 else (-HALF * 0.55, -HALF * 0.05, HALF * 0.42)
    if STYLE == "tango":
        tint, spots = "silver", spots if HALF < 3 else (-HALF * 0.5, 0.0) if CAB else (-HALF * 0.3, HALF * 0.5)
    for y in spots:
        body.soft_box(tint, (0, y, roof + low / 2 - 0.02), (1.3, min(3.2, HALF * (0.45 if STYLE == "tango" else 1.2)), low), 0.06)
    if HALF > 3 and STYLE != "tango":
        body.box("dark", (0, 0 if STYLE != "gtw" else -1, 0.33), (2.2, HALF * 0.9, 0.24))
    if not detail:
        return
    if STYLE == "dosto":
        for side in (-1, 1):
            sign(body, "sbb", side, DOORS[0][0] - 2.9, 2.58, 0.28)
            for door, _ in DOORS:
                body.box("blue", (side * 1.408, door, 2.50), (0.012, 1.2, 0.18))
    elif STYLE == "gtw" and CAB:
        for side in (-1, 1):
            sign(body, "thurbo", side, HALF - 5.0, 0.95, 0.42)
    elif STYLE == "traverso" and CAB:
        for side in (-1, 1):
            sign(body, "traverso", side, HALF - 6.6, 1.545, 0.11)
    if CAB and STYLE != "tango":
        head(body, lamp)


def front(z, x=0.0):
    """How far the painted front reaches at a place, between the lines of the shell."""
    columns = [("front", 0.0)] + [("arc", math.pi / 2 * i / 5) for i in range(5, -1, -1)]
    low = max(h for h in S["heights"] if h <= z)
    high = min(h for h in S["heights"] if h > z)
    ends = []
    for height in (low, high):
        ring = outline(height, columns)
        pairs = [pair for pair in zip(ring, ring[1:]) if pair[0][0] <= abs(x) <= pair[1][0]] or [ring[-2:]]
        (x0, y0), (x1, y1) = pairs[0]
        ends.append(y0 + (y1 - y0) * (abs(x) - x0) / max(0.001, x1 - x0))
    return ends[0] + (ends[1] - ends[0]) * (z - low) / (high - low)


def tango_head(full):
    """What changes with the direction: lamps, and the current collector up in front and folded at the back."""
    body, white, red = full["body"], full["lamp-front"], full["lamp-tail"]
    for side in (-1, 1):
        for x, size in ((0.86, 0.13), (0.68, 0.10)):
            at = (side * x, front(1.07, x) + 0.015, 1.07)
            white.soft_box("lamp", at, (size, 0.05, size), 0.04)
            red.soft_box("tail", at, (size, 0.05, size), 0.04)
        red.soft_box("tail", (side * 0.30, front(3.12, 0.3) + 0.02, 3.12), (0.10, 0.05, 0.06), 0.02)
        # Camera arm in place of a mirror
        body.soft_box("black", (side * 1.26, HALF - 1.3, 2.60), (0.14, 0.16, 0.20), 0.04)
    white.box("lamp", (0, front(3.16) + 0.02, 3.16), (0.14, 0.05, 0.06))
    body.tube("black", (-0.15, front(1.2) + 0.03, 1.20), (0.35, front(2.0, 0.35) + 0.03, 2.0), 0.018, 5)
    body.soft_box("dark", (0, HALF - 0.55, 0.28), (1.9, 0.5, 0.16), 0.04)
    y, roof = HALF - 3.3, S["height"]
    for key, tip in (("pan-up", (y + 0.1, 5.44)), ("pan-down", (y - 0.3, roof + 0.40))):
        mesh = full[key]
        mesh.box("dark", (0, y, roof + 0.10), (1.2, 1.1, 0.10))
        knee = (y - 1.0, roof + (1.05 if key == "pan-up" else 0.34))
        for x in (-0.26, 0.26):
            mesh.tube("dark", (x, y + 0.45, roof + 0.16), (x * 0.5, *knee), 0.035, 5)
            mesh.tube("dark", (x * 0.5, *knee), (x * 1.5, *tip), 0.028, 5)
        for k in (-0.13, 0.13):
            mesh.tube("dark", (-0.75, tip[0] + k, tip[1]), (0.75, tip[0] + k, tip[1]), 0.03, 5)


def tango_strip(mesh):
    start = HALF - 2.35 if CAB else HALF
    for side in (-1, 1):
        quad = [(side * 1.206, -HALF, 2.63), (side * 1.206, start, 2.63), (side * 1.198, start, 2.77), (side * 1.198, -HALF, 2.77)]
        mesh.face(quad if side > 0 else quad[::-1], "line")


def head(body, lamp):
    """Lamps, coupling and wipers."""
    z = {"dosto": 1.75, "traverso": 1.55, "gtw": 1.45}[STYLE]
    for side in (-1, 1):
        x = side * 0.86
        body.soft_box("black", (x, front(z, x) - 0.06, z), (0.44, 0.24, 0.26), 0.05)
        lamp.soft_box("lamp", (x - side * 0.08, front(z, x - side * 0.08) + 0.01, z), (0.19, 0.12, 0.16), 0.05)
        lamp.soft_box("tail", (x + side * 0.12, front(z, x + side * 0.12) + 0.01, z), (0.09, 0.12, 0.10), 0.03)
        if STYLE == "gtw":
            body.tube("dark", (side * 0.87, front(1.0, 0.87) - 0.1, 1.04), (side * 0.87, front(1.0, 0.87) + 0.42, 1.04), 0.10, 8)
            body.soft_box("dark", (side * 0.87, front(1.0, 0.87) + 0.44, 1.04), (0.46, 0.08, 0.32), 0.05)
    lamp.box("lamp", (0, front(S["screen"][1] + 0.12) + 0.03, S["screen"][1] + 0.12), (0.16, 0.06, 0.06))
    body.soft_box("dark", (0, front(0.95) + 0.05, 0.92), (0.44, 0.5, 0.30), 0.08)
    # Destination above the windscreen
    at = S["screen"][1] - 0.14
    lamp.box("display", (0, front(at) + 0.03, at), (0.9, 0.05, 0.10))
    low = S["screen"][0] + 0.06
    body.tube("black", (0.1, front(low) + 0.03, low), (0.55, front(low + 0.75, 0.5) + 0.05, low + 0.75), 0.018, 5)
    if STYLE == "traverso":
        top = SIGN_TOP + list(SIGNS).index("sob") * SIGN_HIGH
        right = sign_width["sob"] / SIZE
        body.face([(x, front(z, x) + 0.03, z) for x, z in ((0.28, 1.30), (-0.28, 1.30), (-0.28, 1.47), (0.28, 1.47))],
                  [(0, (top + 98) / SIZE), (right, (top + 98) / SIZE), (right, (top + 2) / SIZE), (0, (top + 2) / SIZE)])


def person(mesh, x, y, z, shirt):
    mesh.soft_box(shirt, (x, y, z + 0.72), (0.40, 0.24, 0.52), 0.09)
    mesh.soft_box("skin", (x, y + 0.02, z + 1.12), (0.19, 0.21, 0.24), 0.07)
    mesh.soft_box("hair", (x, y - 0.01, z + 1.22), (0.21, 0.22, 0.10), 0.04)


CAB_FLOOR = {"dosto": 1.60, "traverso": 1.20, "gtw": 1.10, "tango": 0.75}
DRIVER = {"dosto": 3.1, "traverso": 3.1, "gtw": 3.1, "tango": 1.9}  # behind the front


def inside(mesh, people):
    last = HALF - ((2.9 if STYLE == "tango" else 4.2) if CAB else 0.5)
    for deck, floor in enumerate(S["floors"]):
        wide = curve(S["width"], floor + 0.5) - 0.06
        front_y, back = last, -HALF + (0.1 if STYLE == "tango" else 0.5)
        if STYLE == "dosto" and deck == 0:
            back, front_y = -HALF + 5.2, DOORS[0][0] + 1.0
        mesh.box("floor", (0, (front_y + back) / 2, floor), (2 * wide, front_y - back, 0.05))
        if STYLE == "dosto" and deck == 0:
            continue_floor(mesh, wide)
        if HALF < 3 and STYLE != "tango":
            continue
        y, number = back + 0.7, 0
        seat_wide = 0.78 if STYLE == "tango" else 0.94
        while y < front_y - 0.3:
            near_door = deck == 0 and any(abs(y - door) < 1.25 for door, _ in DOORS)
            if not near_door:
                facing = 1 if number % 2 == 0 else -1
                for side in (-1, 1):
                    x = side * (wide - seat_wide / 2 - 0.05)
                    mesh.box(S["seat"], (x, y + facing * 0.10, floor + 0.42), (seat_wide, 0.46, 0.14))
                    mesh.box(S["seat"], (x, y - facing * 0.16, floor + 0.80), (seat_wide, 0.11, 0.72))
                    if (number * 3 + deck + (side > 0)) % 7 == 0:
                        shirts = ("shirt", "wine", "ochre", "green")
                        person(people, x + 0.22 * side, y + facing * 0.05, floor, shirts[number % 4])
            number += 1
            y += 1.0
    if CAB:
        floor, room = CAB_FLOOR[STYLE], 1.1 if STYLE == "tango" else 0.0
        y = HALF - DRIVER[STYLE]
        mesh.box("dark", (0, HALF - 2.3 + room / 2, floor), (2.0, 2.6 - room, 0.06))
        mesh.soft_box("dark", (0, HALF - 2.0 + room, floor + 0.55), (1.6, 0.5, 0.26), 0.08)
        mesh.box("wall", (0, HALF - 4.15 + room * 1.3, 2.0 - room * 0.3), (2.0, 0.05, 1.9))
        mesh.box("seat", (0, y, floor + 0.45), (0.52, 0.5, 0.14))
        mesh.box("seat", (0, y - 0.26, floor + 0.86), (0.50, 0.12, 0.78))


def continue_floor(mesh, wide):
    """The floor above the bogies of the double-decker."""
    spots = [(-HALF + 2.85, 4.7)] + ([] if CAB else [(HALF - 2.85, 4.7)])
    for y, long in spots:
        mesh.box("floor", (0, y, 1.25), (2 * wide, long, 0.05))
        for side in (-1, 1):
            for k in (-1.1, 0.1, 1.3):
                mesh.box(S["seat"], (side * (wide - 0.52), y + k, 1.62), (0.94, 0.46, 0.14))
                mesh.box(S["seat"], (side * (wide - 0.52), y + k - 0.26, 1.95), (0.94, 0.11, 0.62))


WIRE = 5.45


def pantograph(mesh):
    """Half of a pair of scissors, raised to the wire."""
    roof = S["height"]
    y = 0.0 if HALF < 3 else HALF * 0.72
    mesh.box("dark", (0, y, roof + 0.05), (1.3, 1.5, 0.08))
    knee, top = (0, y - 0.95, roof + (WIRE - roof) * 0.55), (0, y + 0.10, WIRE - 0.10)
    for x in (-0.28, 0.28):
        mesh.tube("dark", (x, y + 0.45, roof + 0.10), (x * 0.5, *knee[1:]), 0.035, 5)
        mesh.tube("dark", (x * 0.5, *knee[1:]), (x * 1.6, *top[1:]), 0.028, 5)
    for k in (-0.14, 0.14):
        mesh.tube("dark", (-0.62, top[1] + k, WIRE - 0.06), (0.62, top[1] + k, WIRE - 0.06), 0.03, 5)
        for side in (-1, 1):
            mesh.tube("dark", (side * 0.62, top[1] + k, WIRE - 0.06), (side * 0.85, top[1] + k, WIRE - 0.24), 0.02, 5)


# ---------- Export ----------

def build(name):
    configure(name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    near, far = empty("near"), empty("far")
    full = {key: Mesh() for key in ("body", "glass", "inside", "lamp", "people", "driver", "pantograph", "yellow",
                                "lamp-front", "lamp-tail", "pan-up", "pan-down")}
    shell(full, True)
    around(full["body"], full["lamp"], True)
    inside(full["inside"], full["people"])
    if STYLE == "tango":
        tango_strip(full["yellow"])
        if CAB:
            tango_head(full)
    elif not CAB:
        pantograph(full["pantograph"])
    if CAB:
        person(full["driver"], 0, HALF - DRIVER[STYLE], CAB_FLOOR[STYLE], "shirt")
    for key, mesh in full.items():
        if mesh.faces:
            mesh.to_object(key, near, smooth=key == "body")
    simple = {"body": Mesh()}
    shell(simple, False)
    around(simple["body"], None, False)
    simple["body"].to_object("far-body", far, smooth=True)
    out = FOLDER / f"{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_materials="NONE",
                              export_normals=True)
    totals = []
    for root in (near, far):
        total = 0
        for obj in root.children_recursive:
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
