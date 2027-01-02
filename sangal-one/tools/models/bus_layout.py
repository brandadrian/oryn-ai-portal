"""Measures of the buses and the layout of their pictures, shared by the shapes and the pictures.

Metres, Blender axes: x to the right (door side), y to the front, z up. `configure(name)` sets the measures
of one part; axles and doors are those of busPlan in world/vehicles/bus-body.ts and the lengths of
content/2027/road-vehicles.json.
"""

FRONT_RADIUS, REAR_RADIUS = 0.34, 0.16
FLOOR = 0.40
WHEEL_R, WHEEL_Z, ARCH, ARCH_TOP = 0.48, 0.48, 0.58, 1.02
DOOR_HALF = 0.66
DOOR_TOP = 2.52
HEIGHTS = (0.30, 0.40, 0.48, 0.62, 0.72, 0.84, 0.94, 1.02, 1.10, 1.17, 1.36, 1.48, 1.90, 2.22, 2.40, 2.52, 2.62, 2.74,
           2.88, 3.00, 3.07)
WINDOW_TOP = 2.62

# The standard bus has its panes where the MAN has them. The right side has the doors.
MAN_WINDOWS = {
    1: ((1.02, 2.36), (2.44, 3.70), (-1.90, -0.50), (-3.70, -1.98), (-5.66, -5.20)),
    -1: ((3.86, 5.20), (2.44, 3.78), (1.02, 2.36), (-0.40, 0.94), (-1.90, -0.48), (-3.36, -1.98), (-4.86, -3.44),
         (-5.66, -4.94)),
}

# length, axles and doors from the front of the part, what is at its two ends, look
STANDARD = {"length": 12.0, "axles": (2.75, 8.65), "doors": (1.55, 5.75, 10.45), "front": "cab", "back": "end"}
PARTS = {
    "man": {**STANDARD, "style": "man"},
    "post": {**STANDARD, "style": "post"},
    "hess-front": {"length": 9.9, "axles": (2.75, 8.75), "doors": (1.55, 5.6), "front": "cab", "back": "joint",
                   "style": "hess", "poles": 2.6},
    "hess-mid": {"length": 5.4, "axles": (4.4,), "doors": (2.15,), "front": "joint", "back": "joint",
                 "style": "hess", "poles": 0.5},
    "hess-tail": {"length": 7.5, "axles": (4.8,), "doors": (2.5,), "front": "joint", "back": "end", "style": "hess"},
    "hess-end": {"length": 6.8, "axles": (4.4,), "doors": (2.15,), "front": "joint", "back": "end", "style": "hess"},
}
# belt = lower edge of the side windows, screen = lower and upper edge of the windscreen
STYLES = {
    "man": {"belt": 1.36, "screen": (1.17, 2.52), "stripe": (1.00, 1.34)},
    "post": {"belt": 1.36, "screen": (1.17, 2.52), "stripe": (1.17, 1.34)},
    "hess": {"belt": 1.17, "screen": (0.72, 2.40), "stripe": (0.84, 1.17)},
}


def panes(low, high, doors):
    """Panes of about 1.4 m between the ends, leaving out the doors."""
    stretches, at = [], low
    for door in sorted(doors):
        stretches.append((at, door - DOOR_HALF - 0.08))
        at = door + DOOR_HALF + 0.08
    stretches.append((at, high))
    result = []
    for a, b in stretches:
        if b - a < 0.25:
            continue
        count = max(1, round((b - a) / 1.4))
        step = (b - a + 0.08) / count
        result += [(round(a + i * step, 3), round(a + (i + 1) * step - 0.08, 3)) for i in range(count)]
    return tuple(result)


def configure(name):
    """Sets the measures of one part."""
    part = PARTS[name]
    style = STYLES[part["style"]]
    half = part["length"] / 2
    front, back = part["front"], part["back"]
    values = {
        "NAME": name, "STYLE": part["style"], "HALF_LENGTH": half, "FRONT": front, "BACK": back,
        "AXLES": tuple(round(half - a, 3) for a in part["axles"]),
        "DOORS": tuple(round(half - d, 3) for d in part["doors"]),
        "FRONT_RADIUS": 0.34 if front == "cab" else 0.03,
        "REAR_RADIUS": 0.16 if back == "end" else 0.03,
        "BELT": style["belt"], "SCREEN": style["screen"], "STRIPE": style["stripe"],
        "POLES": part.get("poles"),
        # First and last place of the side windows
        "SIDE_FROM": -half + (0.26 if back == "end" else 0.14),
        "SIDE_TO": half - (0.70 if front == "cab" else 0.14),
    }
    globals().update(values)
    if name in ("man", "post"):
        globals()["WINDOWS"] = MAN_WINDOWS
    else:
        globals()["WINDOWS"] = {1: panes(SIDE_FROM, SIDE_TO, DOORS), -1: panes(SIDE_FROM, SIDE_TO, ())}


def side_edges(side):
    """The places along a side where the shell needs a line."""
    edges = list(WINDOWS[side]) + [(SIDE_FROM, SIDE_TO)]
    if side > 0:
        for door in DOORS:
            a, b = door - DOOR_HALF, door + DOOR_HALF
            edges += [(a, b), (a + 0.09, door - 0.06), (door + 0.06, b - 0.09)]
    return edges


def clamp(v, low, high):
    return max(low, min(high, v))


def curve(points, z):
    """Straight pieces between (height, value) pairs."""
    if z <= points[0][0]:
        return points[0][1]
    for (a, va), (b, vb) in zip(points, points[1:]):
        if z <= b:
            return va + (vb - va) * (z - a) / (b - a)
    return points[-1][1]


def face_of(first, second):
    """Which face of the bus the stretch between two columns belongs to."""
    if first == second:
        return {"right": "right", "left": "left", "front": "front", "back": "back"}.get(first, first)
    if "front" in first or "front" in second:
        return "front_corner" if first != "front" or second != "front" else "front"
    return "back_corner"


def cell(where, x, y, z):
    """What a cell of the shell is: (kind, number of the door or 0)."""
    front = where in ("front", "front_right", "front_left", "front_corner") and y > HALF_LENGTH - 0.7
    back = where.startswith("back") and y < -HALF_LENGTH + 0.3
    # Where two parts meet, a dark gangway
    if (front and FRONT == "joint") or (back and BACK == "joint"):
        if z > 2.88:
            return "roof", 0
        return ("dark", 0) if abs(x) < 1.1 and 0.48 < z < 2.74 else ("paint", 0)
    if front:
        low, top = SCREEN
        if low < z < top:
            return ("glass", 0) if abs(x) < 1.17 else ("black", 0)
        if top < z < 2.88 or low - 0.15 < z < low:
            return "black", 0
        return ("paint", 0) if z < low else ("roof", 0)
    if back:
        if 1.48 < z < 2.52 and abs(x) < 0.92:
            return "glass", 0
        return ("roof", 0) if z > 2.88 else ("paint", 0)
    if z > 2.88:
        return "roof", 0
    side = 1 if x > 0 else -1
    if side > 0:
        for number, door in enumerate(DOORS, 1):
            if abs(y - door) < DOOR_HALF and z < DOOR_TOP:
                if z < 0.40:
                    return "black", 0
                wing = 0.06 < abs(y - door) < DOOR_HALF - 0.09
                return ("glass" if wing and 0.48 < z < 2.40 else "black"), number
    if BELT < z < WINDOW_TOP:
        if SIDE_FROM < y < SIDE_TO and any(a < y < b for a, b in WINDOWS[side]):
            return "glass", 0
        return "black", 0
    if WINDOW_TOP <= z < 2.88:
        return "black", 0
    return "paint", 0


# ---------- Layout of the picture: 2048 x 2048, v counts from the top ----------

SIZE = 2048
PX_PER_M = 2048 / 12.2
BAND = 3.1  # metres of height in a row of the picture
ROW = BAND * PX_PER_M
ORIGIN = {"right": (0, 0), "left": (0, ROW), "front": (0, 2 * ROW), "back": (2.7 * PX_PER_M, 2 * ROW)}
# Every surface takes its colour from the picture, single colours from these fields
COLOURS = {
    "black": 0x14181b, "dark": 0x2a2e31, "frame": 0xd8dbdc, "tyre": 0x111213, "rim": 0xb9bec3, "hub": 0x585c60,
    "roof": 0xe4e6e5, "roof_dark": 0x8e9396, "floor": 0x55585b, "ceiling": 0xe9e7df, "wall": 0xc9cac6,
    "seat": 0x34465c, "head": 0xb5232a, "pole": 0xf2c200, "steel": 0x9ca1a5, "skin": 0xd9a27e, "hair": 0x3a2a1e,
    "shirt": 0xdfe4ea, "blue": 0x2f5d8a, "wine": 0x8a3b3b, "green": 0x3f6b46, "violet": 0x6b5a8a, "ochre": 0x8a6a32,
    "grey": 0x44484d, "signal": 0xc62a2a, "bone": 0xe8e8e4, "white": 0xfaf8e8, "light": 0xfff4d6, "red": 0xd61616, "amber": 0xff9614,
}
FIELD, FIELDS_PER_ROW, FIELDS_AT = 64, 7, (8, 1600)
GLASS = (512, 1648, 1536, 400)  # left, top, width, height


def field(name):
    """Left and top of the field of a colour."""
    row, column = divmod(list(COLOURS).index(name), FIELDS_PER_ROW)
    return FIELDS_AT[0] + column * FIELD, FIELDS_AT[1] + row * FIELD


def swatch(name, corners):
    """Places in the picture for a face of one colour: a small patch in the middle of its field."""
    left, top = field(name)
    square = ((24, 24), (40, 24), (40, 40), (24, 40))
    return [((left + square[i % 4][0]) / SIZE, (top + square[i % 4][1]) / SIZE) for i in range(corners)]


def place(face, point):
    """A point in the row of the picture for one face, in pixels."""
    x, y, z = point
    left, top = ORIGIN[face]
    # Seen from outside, so that lettering painted here reads the right way round
    along = {"right": HALF_LENGTH + 0.1 - y, "left": y + HALF_LENGTH + 0.1, "front": 1.3 - x, "back": x + 1.3}[face]
    return left + along * PX_PER_M, top + (BAND - z) * PX_PER_M


def uv(where, point):
    """The place of a point of the shell. The rounded corners take the side."""
    x, y, _ = point
    if where in ("right", "left"):
        face = where
    elif where.startswith("back") and y < -HALF_LENGTH + 0.3 and abs(x) < 1.12:
        face = "back"
    elif where.startswith("front") and y > HALF_LENGTH - 0.4 and abs(x) < 1.12:
        face = "front"
    else:
        face = "right" if x > 0 else "left"
    px, py = place(face, point)
    return px / SIZE, py / SIZE


def glass_uv(point):
    """Reflections run slantwise over the whole bus, so neighbouring panes belong together."""
    x, y, z = point
    left, top, width, height = GLASS
    along = (y + HALF_LENGTH + 0.1) / (2 * HALF_LENGTH + 0.2) if abs(x) > 1.1 else (x + 1.3) / 2.6
    return (left + clamp(along, 0, 1) * width) / SIZE, (top + clamp((2.75 - z) / 1.75, 0, 1) * height) / SIZE


configure("man")
