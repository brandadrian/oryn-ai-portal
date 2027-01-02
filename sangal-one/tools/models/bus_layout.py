"""Measures of the MAN bus and the layout of its picture, shared by the shape and the picture.

Metres, Blender axes: x to the right (door side), y to the front, z up.
"""

LENGTH, HALF = 12.0, 1.25
FRONT_RADIUS, REAR_RADIUS = 0.34, 0.16
FLOOR = 0.40
WHEEL_R, WHEEL_Z, ARCH, ARCH_TOP = 0.48, 0.48, 0.58, 1.02
# As busPlan in world/vehicles/bus-body.ts: 2.75 and 8.65, doors 1.55, 5.75, 10.45 behind the front
AXLES = (3.25, -2.65)
DOORS = (4.45, 0.25, -4.45)
DOOR_HALF = 0.66
DOOR_TOP = 2.52

HEIGHTS = (0.30, 0.40, 0.48, 0.62, 0.72, 0.84, 0.94, 1.02, 1.10, 1.17, 1.36, 1.48, 1.90, 2.22, 2.40, 2.52, 2.62, 2.74,
           2.88, 3.00, 3.07)
BELT = 1.36  # lower edge of the side windows
WINDOW_TOP = 2.62
SCREEN_LOW, SCREEN_TOP = 1.17, 2.52

# Side windows from front to back, as stretches of y. The right side has the doors.
WINDOWS = {
    1: ((1.02, 2.36), (2.44, 3.70), (-1.90, -0.50), (-3.70, -1.98), (-5.66, -5.20)),
    -1: ((3.86, 5.20), (2.44, 3.78), (1.02, 2.36), (-0.40, 0.94), (-1.90, -0.48), (-3.36, -1.98), (-4.86, -3.44),
         (-5.66, -4.94)),
}


def side_edges(side):
    edges = list(WINDOWS[side]) + [(-5.74, 5.30)]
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
    front = where in ("front", "front_right", "front_left", "front_corner") and y > 5.3
    if front:
        if SCREEN_LOW < z < SCREEN_TOP:
            return ("glass", 0) if abs(x) < 1.17 else ("black", 0)
        if SCREEN_TOP < z < 2.88 or 1.02 < z < SCREEN_LOW:
            return "black", 0
        return ("paint", 0) if z < 1.02 else ("roof", 0)
    if where.startswith("back") and y < -5.7:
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
        # The pane beside the driver starts lower at the front corner
        if -5.74 < y < 5.30 and not any(a < y < b for a, b in WINDOWS[side]):
            return "black", 0
        if -5.74 < y < 5.30:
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
    "grey": 0x44484d, "white": 0xfaf8e8, "light": 0xfff4d6, "red": 0xd61616, "amber": 0xff9614,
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
    along = {"right": 6.1 - y, "left": y + 6.1, "front": 1.3 - x, "back": x + 1.3}[face]
    return left + along * PX_PER_M, top + (BAND - z) * PX_PER_M


def uv(where, point):
    """The place of a point of the shell. The rounded corners take the side."""
    x, y, _ = point
    if where in ("right", "left"):
        face = where
    elif where.startswith("back") and y < -5.7 and abs(x) < 1.12:
        face = "back"
    elif where.startswith("front") and y > 5.6 and abs(x) < 1.12:
        face = "front"
    else:
        face = "right" if x > 0 else "left"
    px, py = place(face, point)
    return px / SIZE, py / SIZE


def glass_uv(point):
    """Reflections run slantwise over the whole bus, so neighbouring panes belong together."""
    x, y, z = point
    left, top, width, height = GLASS
    along = (y + 6.1) / 12.2 if abs(x) > 1.1 else (x + 1.3) / 2.6
    return (left + clamp(along, 0, 1) * width) / SIZE, (top + clamp((2.75 - z) / 1.75, 0, 1) * height) / SIZE
