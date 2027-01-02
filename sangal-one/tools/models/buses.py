"""The buses of 2027 as GLB models (FR-087): MAN Lion's City, PostAuto and the parts of the Hess lighTram.

Run from the folder sangal-one, needs the Blender module:  pip install bpy==5.3.1 numpy pillow
    python3 tools/models/buses.py

Blender axes: x to the right, y to the front, z up. The export turns this into
glTF: y up and the front towards -z, which is how vehicles stand in the game.
Nodes: near (body, glass, lamp, driver, extras = passengers and handrails, door-N-a/b, wheel-*), far and,
on the part that carries them, poles.
No materials: every mesh takes the picture of its look, see tools/models/README.md. The pictures are painted
by bus_pictures.py after the layout in bus_layout.py.
"""
import math
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).parent))
import bus_layout as L  # noqa: E402

FOLDER = Path(__file__).resolve().parents[2] / "public/assets/models/2027/bus"


CLOTHES = ("blue", "wine", "green", "violet", "ochre", "grey")


class Mesh:
    """Collects the faces of one object. One list per material."""

    def __init__(self):
        self.faces = []

    def face(self, corners, uvs):
        """A face with its places in the picture, or with the name of a colour."""
        self.faces.append((corners, L.swatch(uvs, len(corners)) if isinstance(uvs, str) else uvs))

    def box(self, tint, centre, size):
        x, y, z = centre
        a, b, c = size[0] / 2, size[1] / 2, size[2] / 2
        p = [(x + i * a, y + j * b, z + k * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
        for quad in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.face([p[i] for i in quad], tint)

    def soft_box(self, tint, centre, size, chamfer):
        """A box whose edges are cut off, for covers and bumpers."""
        x, y, z = centre
        a, b, c = size[0] / 2, size[1] / 2, size[2] / 2
        k = min(chamfer, a * 0.9, b * 0.9, c * 0.9)
        rings = []
        for height, cut in ((-c, k), (-c + k, 0), (c - k, 0), (c, k)):
            u, v = a - cut, b - cut
            ring = [(u, v - k), (u - k, v), (-u + k, v), (-u, v - k),
                    (-u, -v + k), (-u + k, -v), (u - k, -v), (u, -v + k)]
            rings.append([(x + px, y + py, z + height) for px, py in ring])
        for low, high in zip(rings, rings[1:]):
            for i in range(8):
                self.face([low[i], low[(i + 1) % 8], high[(i + 1) % 8], high[i]], tint)
        self.face(rings[0][::-1], tint)
        self.face(rings[-1], tint)

    def tube(self, tint, start, end, radius, sides=6):
        """A round bar between two points."""
        ax = [e - s for s, e in zip(start, end)]
        n = math.sqrt(sum(v * v for v in ax)) or 1
        ax = [v / n for v in ax]
        ref = (0, 0, 1) if abs(ax[2]) < 0.9 else (1, 0, 0)
        u = (ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0])
        m = math.sqrt(sum(v * v for v in u))
        u = [v / m for v in u]
        w = (ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0])
        rings = [[tuple(p[k] + radius * (math.cos(t) * u[k] + math.sin(t) * w[k]) for k in range(3))
                  for t in (math.tau * i / sides for i in range(sides))] for p in (start, end)]
        for i in range(sides):
            j = (i + 1) % sides
            self.face([rings[0][i], rings[0][j], rings[1][j], rings[1][i]], tint)

    def disc(self, tint, x, y, z, radius_out, radius_in, sides, facing):
        """A ring in a side plane, facing right (1) or left (-1)."""
        for i in range(sides):
            a, b = math.tau * i / sides, math.tau * (i + 1) / sides
            quad = [(x, y + r * math.cos(t), z + r * math.sin(t))
                    for r, t in ((radius_out, a), (radius_out, b), (radius_in, b), (radius_in, a))]
            self.face(quad if facing > 0 else quad[::-1], tint)

    def to_object(self, name, parent, origin=(0, 0, 0)):
        data = bpy.data.meshes.new(name)
        verts, faces, uvs, index = [], [], [], {}
        for corners, uv in self.faces:
            loop = []
            for i, corner in enumerate(corners):
                key = tuple(round(c - o, 4) for c, o in zip(corner, origin))
                if key not in index:
                    index[key] = len(verts)
                    verts.append(key)
                if index[key] not in loop:
                    loop.append(index[key])
                    uvs.append(uv[i])
            if len(loop) < 3:
                del uvs[len(uvs) - len(loop):]
                continue
            faces.append(loop)
        data.from_pydata(verts, [], faces)
        layer = data.uv_layers.new(name="UVMap")
        for i, uv in enumerate(uvs):
            layer.data[i].uv = (uv[0], 1 - uv[1])
        obj = bpy.data.objects.new(name, data)
        obj.location = origin
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = parent
        return obj


# ---------- The shell: a grid around the bus, every cell gets a material or stays open ----------

def nose(z):
    """How far the front reaches at a height: a rounded, slightly leaning windscreen."""
    if L.FRONT == "joint":
        return L.HALF_LENGTH
    insets = {
        "man": ((0.30, 0.07), (0.50, 0.01), (1.20, 0.0), (1.90, 0.045), (2.56, 0.115),
                (2.88, 0.145), (3.00, 0.26), (3.07, 0.60)),
        # Flatter face, rounded at the top
        "post": ((0.30, 0.06), (0.50, 0.0), (1.20, 0.0), (1.90, 0.06), (2.56, 0.125),
                 (2.88, 0.17), (3.00, 0.28), (3.07, 0.55)),
        # One large curved windscreen that leans back
        "hess": ((0.30, 0.10), (0.50, 0.02), (1.20, 0.0), (1.90, 0.075), (2.42, 0.155),
                 (2.88, 0.24), (3.00, 0.42), (3.07, 0.80)),
    }
    return L.HALF_LENGTH - L.curve(insets[L.STYLE], z)


def tail(z):
    if L.BACK == "joint":
        return -L.HALF_LENGTH
    return -L.HALF_LENGTH + L.curve(((0.30, 0.06), (0.50, 0.0), (2.55, 0.0), (2.88, 0.07), (3.00, 0.18), (3.07, 0.4)), z)


def half_width(z):
    return L.curve(((0.30, 1.21), (0.48, 1.25), (2.70, 1.25), (2.90, 1.225), (3.00, 1.14), (3.07, 0.92)), z)


def outline(z, columns):
    """The plan of the bus at a height, clockwise seen from above, from the right rear corner."""
    w, front, back = half_width(z), nose(z), tail(z)
    rf, rb = L.FRONT_RADIUS, L.REAR_RADIUS
    points = []
    for kind, value in columns:
        if kind == "right":
            points.append((w, L.clamp(value, back + rb, front - rf)))
        elif kind == "front_right":
            points.append((w - rf + rf * math.cos(value), front - rf + rf * math.sin(value)))
        elif kind == "front":
            share = value / (1.25 - rf)
            points.append((value * (w - rf) / (1.25 - rf), front + 0.04 * (1 - share * share) - 0.04))
        elif kind == "front_left":
            points.append((-(w - rf) + rf * math.cos(value), front - rf + rf * math.sin(value)))
        elif kind == "left":
            points.append((-w, L.clamp(value, back + rb, front - rf)))
        elif kind == "back_left":
            points.append((-(w - rb) + rb * math.cos(value), back + rb + rb * math.sin(value)))
        elif kind == "back":
            points.append((value * (w - rb) / (1.25 - rb), back))
        else:
            points.append((w - rb + rb * math.cos(value), back + rb + rb * math.sin(value)))
    return points


def columns_of(detail):
    rf, rb = L.FRONT_RADIUS, L.REAR_RADIUS
    turns = 6 if detail else 2
    sides = {side: {-L.HALF_LENGTH + rb, L.HALF_LENGTH - rf} for side in (1, -1)}
    for side in sides:
        for a, b in L.side_edges(side):
            sides[side] |= {a, b}
        if detail:
            for axle in L.AXLES:
                sides[side] |= {axle + L.ARCH * math.cos(math.pi * i / 10) for i in range(11)}
    angle = [math.pi / 2 * i / turns for i in range(turns + 1)]
    cols = [("right", y) for y in sorted(sides[1])]
    cols += [("front_right", a) for a in angle[1:]]
    cols += [("front", x) for x in (0.72, 0.36, 0.0, -0.36, -0.72)] + [("front", -(1.25 - rf))]
    cols += [("front_left", math.pi / 2 + a) for a in angle[1:]]
    cols += [("left", y) for y in sorted(sides[-1], reverse=True)]
    cols += [("back_left", math.pi + a) for a in angle[1:]]
    cols += [("back", x) for x in (-0.4, 0.4, 1.25 - rb)]
    cols += [("back_right", 1.5 * math.pi + a) for a in angle[1:]]
    return cols


def arch_floor(x, y, z):
    """Lifts the lower edge over the wheels into round arches."""
    if abs(x) < 1.0:
        return z
    for axle in L.AXLES:
        if abs(y - axle) < L.ARCH:
            top = L.WHEEL_Z + math.sqrt(L.ARCH ** 2 - (y - axle) ** 2)
            return max(z, min(top, L.ARCH_TOP))
    return z


def shell(meshes, detail):
    columns = columns_of(detail)
    heights = L.HEIGHTS
    rings = [outline(z, columns) for z in heights]
    count = len(columns)
    for j in range(len(heights) - 1):
        low, high = heights[j], heights[j + 1]
        for i in range(count):
            k = (i + 1) % count
            corners = [(*rings[j][i], low), (*rings[j][k], low), (*rings[j + 1][k], high), (*rings[j + 1][i], high)]
            if detail:
                corners = [(x, y, arch_floor(x, y, z)) for x, y, z in corners]
                if max(c[2] for c in corners) - min(c[2] for c in corners) < 0.004:
                    continue
            cx = sum(c[0] for c in corners) / 4
            cy = sum(c[1] for c in corners) / 4
            where = L.face_of(columns[i][0], columns[k][0])
            kind, door = L.cell(where, cx, cy, (low + high) / 2)
            if not detail:
                paint(meshes["far"], where, corners)
                continue
            name = "glass" if kind == "glass" else "body"
            if door:
                wing = "a" if cy > L.DOORS[door - 1] else "b"
                name = f"door-{'glass-' if kind == 'glass' else ''}{door}-{wing}"
            target = meshes[name]
            if kind != "glass" and not door and low >= L.FLOOR:
                # The inner side of the wall, seen through the windows
                lining = [(x * 0.985, y * 0.997, z) for x, y, z in corners]
                meshes["body"].face(lining[::-1], "wall" if low < L.BELT else "dark")
            if kind == "paint":
                paint(target, where, corners)
            elif kind == "glass":
                target.face(corners, [L.glass_uv(p) for p in corners])
            else:
                target.face(corners, kind)
    mesh = meshes["body" if detail else "far"]
    top = [(*p, heights[-1]) for p in rings[-1]]
    mesh.face(top, "roof")
    bottom = [(x * 0.97, y * 0.99, heights[0]) for x, y in rings[0]]
    mesh.face(bottom[::-1], "dark")


def paint(mesh, where, corners):
    mesh.face(corners, [L.uv(where, p) for p in corners])


# ---------- Everything around the shell ----------

def wheel(mesh, side, y, detail):
    sides = 24 if detail else 8
    r, z = L.WHEEL_R, L.WHEEL_Z
    outer, inner = side * 1.235, side * 0.93
    shoulder = 0.05
    profile = ((inner, r - shoulder), (inner + side * shoulder, r), (outer - side * shoulder, r), (outer, r - shoulder))
    for (x0, r0), (x1, r1) in zip(profile, profile[1:]):
        for i in range(sides):
            a, b = math.tau * i / sides, math.tau * (i + 1) / sides
            quad = [(x0, y + r0 * math.cos(a), z + r0 * math.sin(a)), (x0, y + r0 * math.cos(b), z + r0 * math.sin(b)),
                    (x1, y + r1 * math.cos(b), z + r1 * math.sin(b)), (x1, y + r1 * math.cos(a), z + r1 * math.sin(a))]
            mesh.face(quad if side > 0 else quad[::-1], "tyre")
    mesh.disc("tyre", outer, y, z, r - shoulder, 0.30, sides, side)
    mesh.disc("rim", outer + side * 0.004, y, z, 0.31, 0.22, sides, side)
    mesh.disc("hub", outer - side * 0.03, y, z, 0.23, 0.10, sides, side)
    mesh.disc("rim", outer + side * 0.012, y, z, 0.11, 0.0, sides, side)
    if detail:
        for i in range(8):
            a = math.tau * i / 8
            mesh.box("steel", (outer + side * 0.012, y + 0.165 * math.cos(a), z + 0.165 * math.sin(a)), (0.02, 0.04, 0.04))


def arches(mesh):
    """Dark wheel houses, so nobody looks into the bus below the floor."""
    for side in (-1, 1):
        for axle in L.AXLES:
            steps = [math.pi * i / 10 for i in range(11)]
            ring = [(axle + L.ARCH * math.cos(a), min(L.WHEEL_Z + L.ARCH * math.sin(a), L.ARCH_TOP)) for a in steps]
            for (y0, z0), (y1, z1) in zip(ring, ring[1:]):
                mesh.face([(side * 1.24, y0, z0), (side * 1.24, y1, z1), (side * 0.82, y1, z1), (side * 0.82, y0, z0)], "dark")
                mesh.face([(side * 0.82, y0, 0.3), (side * 0.82, y1, 0.3), (side * 0.82, y1, z1), (side * 0.82, y0, z0)], "dark")
                # Black rim of the arch
                edge = side * 1.256
                big = L.ARCH + 0.06
                out = [(axle + (y - axle) * big / L.ARCH, L.WHEEL_Z + (z - L.WHEEL_Z) * big / L.ARCH) for y, z in ((y0, z0), (y1, z1))]
                mesh.face([(edge, y0, z0), (edge, y1, z1), (edge, *out[1]), (edge, *out[0])], "dark")


def both_sides(mesh):
    mesh.faces += [(corners[::-1], uvs[::-1]) for corners, uvs in mesh.faces]


ROOF = {
    "man": ((1.6, 4.6, 0.20), (-3.0, 3.2, 0.24)), "post": ((1.6, 4.6, 0.20), (-3.0, 3.2, 0.24)),
    "hess-front": ((2.4, 1.8, 0.18), (-0.9, 2.6, 0.22)), "hess-mid": ((0.2, 2.2, 0.20),),
    "hess-tail": ((0.4, 2.4, 0.20),), "hess-end": ((0.2, 2.4, 0.20),),
}


def outside(mesh, lights, detail):
    # Roof covers: air conditioning and the equipment of the drive
    for y, length, high in ROOF[L.NAME]:
        mesh.soft_box("roof", (0, y, 3.06 + high / 2), (2.0, length, high), 0.09)
    if not detail:
        return
    y, length, high = ROOF[L.NAME][-1]
    for i in range(int(length / 0.6) - 1):
        mesh.box("roof_dark", (0, y - length / 2 + 0.6 + i * 0.6, 3.065 + high), (1.4, 0.3, 0.012))
    h = L.HALF_LENGTH
    if L.FRONT == "cab":
        cab_front(mesh, lights, h)
    if L.BACK == "end":
        back_end(mesh, lights, h)
    # Small markers along the sides
    for y in (h * 0.2, -h * 0.27, -h * 0.67):
        for side in (-1, 1):
            lights.box("amber", (side * 1.256, y, 0.52), (0.01, 0.09, 0.035))


def cab_front(mesh, lights, h):
    # Mirrors on arms that reach forward from the roof corners
    for side in (-1, 1):
        arm = [(side * 1.16, h - 0.28, 2.86), (side * 1.36, h + 0.06, 2.90), (side * 1.42, h + 0.14, 2.62)]
        mesh.tube("black", arm[0], arm[1], 0.045, 8)
        mesh.tube("black", arm[1], arm[2], 0.045, 8)
        mesh.soft_box("black", (side * 1.43, h + 0.13, 2.34), (0.2, 0.14, 0.5), 0.06)
        mesh.box("steel", (side * 1.43, h + 0.055, 2.37), (0.15, 0.006, 0.38))
    # Wipers
    low = L.SCREEN[0] + 0.05
    for x in (-0.55, 0.5):
        mesh.tube("black", (x, nose(low) + 0.02, low), (x + 0.35, nose(low + 0.5) + 0.02, low + 0.5), 0.012, 5)
    mesh.soft_box("dark", (0, h - 0.1, 0.37), (2.06, 0.16, 0.14), 0.05)
    for side in (-1, 1):
        if L.STYLE == "hess":
            # Slim strips of light that run into the corners
            mesh.soft_box("black", (side * 0.82, h - 0.02, 0.60), (0.56, 0.06, 0.12), 0.025)
            lights.box("white", (side * 0.80, h + 0.012, 0.615), (0.42, 0.012, 0.035))
            lights.box("amber", (side * 1.05, h - 0.005, 0.575), (0.08, 0.04, 0.03))
        elif L.STYLE == "post":
            # Two round lamps in a black mask
            mesh.soft_box("black", (side * 0.86, h - 0.035, 0.68), (0.52, 0.08, 0.26), 0.08)
            for x in (0.74, 0.94):
                lights.soft_box("white", (side * x, h + 0.005, 0.69), (0.13, 0.015, 0.13), 0.045)
            lights.box("amber", (side * 1.09, h - 0.035, 0.69), (0.05, 0.05, 0.11))
        else:
            # One dark housing with two lights and the indicator
            mesh.soft_box("dark", (side * 0.88, h - 0.035, 0.66), (0.48, 0.08, 0.2), 0.035)
            lights.box("white", (side * 0.79, h + 0.007, 0.665), (0.16, 0.012, 0.11))
            lights.box("white", (side * 0.97, h - 0.005, 0.665), (0.11, 0.02, 0.09))
            lights.box("amber", (side * 1.09, h - 0.035, 0.665), (0.05, 0.05, 0.11))


def back_end(mesh, lights, h):
    mesh.soft_box("dark", (0, -h + 0.06, 0.37), (2.2, 0.14, 0.14), 0.05)
    # Engine flap at the back
    for i in range(5):
        mesh.box("black", (0, -h - 0.002, 0.62 + i * 0.075), (1.3, 0.008, 0.03))
    for side in (-1, 1):
        if L.STYLE == "hess":
            mesh.soft_box("black", (side * 1.06, -h + 0.02, 1.15), (0.12, 0.06, 0.82), 0.02)
            for name, z in (("red", 1.32), ("amber", 1.06), ("red", 0.88)):
                lights.box(name, (side * 1.06, -h - 0.012, z), (0.05, 0.012, 0.2))
        else:
            # Tail light, indicator, reversing light above each other
            mesh.soft_box("dark", (side * 1.04, -h + 0.025, 1.08), (0.2, 0.06, 0.66), 0.02)
            for name, z in (("red", 1.27), ("amber", 1.07), ("white", 0.88)):
                lights.box(name, (side * 1.04, -h - 0.012, z), (0.13, 0.012, 0.15))
        lights.box("red", (side * 0.85, -h + 0.05, 2.86), (0.14, 0.04, 0.06))


def poles(mesh):
    """The two current collectors, raised to the wire at 5.7 m, striped red and white."""
    at = -L.POLES if L.NAME == "hess-front" else -0.5
    for x in (-0.3, 0.3):
        mesh.soft_box("roof_dark", (x, at, 3.32), (0.22, 0.6, 0.16), 0.05)
        start, end = (x, at, 3.38), (x, at - 3.6, 5.68)
        point = lambda t: tuple(a + (b - a) * t for a, b in zip(start, end))
        for i in range(8):
            mesh.tube("signal" if i % 2 else "bone", point(i / 8), point((i + 1) / 8), 0.03, 6)
        mesh.box("black", (x, end[1], 5.69), (0.09, 0.22, 0.06))


def seat(mesh, x, y, floor):
    mesh.box("dark", (x, y, floor + 0.2), (0.08, 0.08, 0.4))
    mesh.soft_box("seat", (x, y, floor + 0.45), (0.42, 0.42, 0.1), 0.03)
    mesh.soft_box("seat", (x, y - 0.19, floor + 0.82), (0.42, 0.09, 0.68), 0.035)
    mesh.box("head", (x, y - 0.19, floor + 1.19), (0.3, 0.1, 0.06))


def person(mesh, x, y, floor, clothes, sitting=True):
    hip = floor + (0.55 if sitting else 0.9)
    mesh.soft_box(clothes, (x, y - 0.04, hip + 0.28), (0.4, 0.24, 0.56), 0.09)
    mesh.soft_box("skin", (x, y - 0.02, hip + 0.72), (0.21, 0.23, 0.26), 0.08)
    mesh.soft_box("hair", (x, y - 0.05, hip + 0.83), (0.23, 0.24, 0.12), 0.05)
    for side in (-1, 1):
        elbow = (x + side * 0.24, y + 0.02, hip + 0.22)
        mesh.tube(clothes, (x + side * 0.2, y - 0.04, hip + 0.48), elbow, 0.055)
        mesh.tube("skin", elbow, (x + side * 0.14, y + 0.24, hip + 0.16), 0.035)
        if sitting:
            mesh.tube("dark", (x + side * 0.1, y, hip), (x + side * 0.11, y + 0.34, hip), 0.075)
            mesh.tube("dark", (x + side * 0.11, y + 0.34, hip), (x + side * 0.11, y + 0.38, floor), 0.06)
        else:
            mesh.tube("dark", (x + side * 0.1, y, hip), (x + side * 0.11, y, floor), 0.075)


MAN_ROWS = (2.2, 1.4, -0.75, -1.55, -2.35, -3.15, -3.8, -4.85)


def rows():
    """Where the seat rows stand."""
    if L.NAME in ("man", "post"):
        return MAN_ROWS
    front = L.HALF_LENGTH - (2.4 if L.FRONT == "cab" else 0.6)
    back = -L.HALF_LENGTH + (1.1 if L.BACK == "end" else 0.5)
    return tuple(front - i * 0.82 for i in range(int((front - back) / 0.82) + 1))


def interior(room, ceiling, people, driver):
    """`people` is what a phone leaves out: passengers and handrails."""
    h = L.HALF_LENGTH
    front, back = h - 0.25, -h + 0.15
    room.face([(-1.2, back, L.FLOOR), (1.2, back, L.FLOOR), (1.2, front, L.FLOOR), (-1.2, front, L.FLOOR)], "floor")
    top = h - 0.6 if L.FRONT == "cab" else front
    room.face([(-1.15, back, 2.74), (-1.15, top, 2.74), (1.15, top, 2.74), (1.15, back, 2.74)], "ceiling")
    for x in (-0.62, 0.62):
        ceiling.box("light", (x, -0.4 if L.FRONT == "cab" else 0, 2.72), (0.14, 2 * h - 2.4, 0.03))
        people.tube("steel", (x * 0.75, -h + 0.8, 2.5), (x * 0.75, h - 2.0, 2.5), 0.018)
    # Boxes over the wheels inside and the engine tower at the back
    for axle in L.AXLES:
        for x in (-0.99, 0.99):
            room.soft_box("wall", (x, axle, 0.78), (0.42, 1.2, 0.8), 0.08)
    if L.BACK == "end":
        room.soft_box("wall", (0, -h + 0.5, 0.85), (2.3, 0.7, 0.95), 0.08)
    seats = []
    for y in rows():
        raised = any(abs(y - axle) < 0.75 for axle in L.AXLES[-1:]) or (L.NAME in ("man", "post") and y < -4.4)
        floor = L.FLOOR + (0.34 if raised else 0)
        for side in (-1, 1):
            if side > 0 and any(abs(y - door) < 0.95 for door in L.DOORS):
                continue
            seat(room, side * 0.98, y, floor)
            seat(room, side * 0.55, y, floor)
            seats += [(side * 0.98, y, floor), (side * 0.55, y, floor)]
    for i, (x, y, floor) in enumerate(seats[1::5][:6]):
        person(people, x, y, floor, CLOTHES[i % len(CLOTHES)])
    if L.DOORS:
        person(people, 0.25, L.DOORS[-1 if len(L.DOORS) < 2 else 1] - 0.35, L.FLOOR, "wine", sitting=False)
    # Yellow poles at the doors
    for door in L.DOORS:
        for y in (door - 0.75, door + 0.75):
            if abs(y) > h - 0.3:
                continue
            for x in (0.8, -0.32):
                if x < 0 and y > h - 2.3:
                    continue
                people.tube("pole", (x, y, L.FLOOR), (x, y, 2.74), 0.022, 8)
    if L.FRONT == "cab":
        cab_inside(room, driver, h)


def cab_inside(room, driver, h):
    # Driver's place on the left, dashboard and wheel
    room.soft_box("dark", (-0.55, h - 0.65, 1.0), (1.2, 0.55, 0.42), 0.1)
    room.soft_box("dark", (-0.65, h - 1.58, 0.72), (0.5, 0.5, 0.14), 0.05)
    room.soft_box("dark", (-0.65, h - 1.82, 1.15), (0.5, 0.12, 0.85), 0.05)
    room.box("dark", (-0.65, h - 1.6, 0.5), (0.2, 0.2, 0.32))
    ring = [(-0.65 + 0.23 * math.cos(math.tau * i / 14), h - 1.08 + 0.11 * math.sin(math.tau * i / 14),
             1.28 + 0.12 * math.sin(math.tau * i / 14)) for i in range(15)]
    for a, b in zip(ring, ring[1:]):
        room.tube("black", a, b, 0.022, 5)
    person(driver, -0.65, h - 1.52, 0.62, "shirt")
    # Wall behind the driver and the box of the destination display
    room.box("wall", (-0.72, h - 2.05, 1.0), (0.9, 0.06, 1.25))
    room.box("black", (0, h - 0.38, 2.72), (2.0, 0.12, 0.38))


def wing_details(mesh, door, wing):
    """Rubber edge in the middle of a door and its handrail."""
    y = L.DOORS[door - 1]
    side = 1 if wing == "a" else -1
    mesh.box("black", (1.258, y + side * 0.018, 1.52), (0.012, 0.03, 2.3))
    mesh.tube("steel", (1.2, y + side * 0.12, 0.9), (1.2, y + side * 0.12, 1.85), 0.014, 5)


# ---------- Export ----------

def empty(name, parent=None, origin=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    obj.location = origin
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def build(name):
    L.configure(name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    near, far = empty("near"), empty("far")
    names = ("body", "glass", "lamp", *(("driver",) if L.FRONT == "cab" else ()), "extras")
    numbers = range(1, len(L.DOORS) + 1)
    wings = [(number, wing) for number in numbers for wing in ("a", "b")]
    doors = [f"{part}-{number}-{wing}" for number, wing in wings for part in ("door", "door-glass")]
    meshes = {key: Mesh() for key in ("driver", *names, *doors, "far", "far-lamp")}
    shell(meshes, detail=True)
    shell(meshes, detail=False)
    houses = Mesh()
    arches(houses)
    both_sides(houses)
    meshes["body"].faces += houses.faces
    outside(meshes["body"], meshes["lamp"], detail=True)
    outside(meshes["far"], meshes["far-lamp"], detail=False)
    interior(meshes["body"], meshes["lamp"], meshes["extras"], meshes["driver"])
    for key in names:
        meshes[key].to_object(key, near)
    for number, wing in wings:
        wing_details(meshes[f"door-{number}-{wing}"], number, wing)
        origin = (1.25, L.DOORS[number - 1], 0)
        door = empty(f"door-{number}-{wing}", near, origin)
        # A mesh whose name starts with "glass" is see-through in the game
        for part, prefix in (("door", "door-frame"), ("door-glass", "glass-door")):
            obj = meshes[f"{part}-{number}-{wing}"].to_object(f"{prefix}-{number}-{wing}", door, origin)
            obj.location = (0, 0, 0)
    meshes["far"].to_object("far-body", far)
    places = ("front", "rear") if len(L.AXLES) == 2 else ("rear",)
    for place, y in zip(places, L.AXLES):
        for hand, side in (("left", -1), ("right", 1)):
            for prefix, parent, detail in (("", near, True), ("far-", far, False)):
                mesh = Mesh()
                wheel(mesh, side, y, detail)
                mesh.to_object(f"{prefix}wheel-{place}-{hand}", parent, (side * 1.08, y, L.WHEEL_Z))
    roots = [near, far]
    if L.POLES:
        mesh = Mesh()
        poles(mesh)
        # Outside near and far, so they show at any distance
        roots.append(mesh.to_object("poles", None))
    out = FOLDER / f"{name}.glb"
    out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_materials="NONE",
                              export_normals=True)
    for root in roots[:2]:
        total = 0
        for obj in (o for o in root.children_recursive if o.type == "MESH"):
            obj.data.calc_loop_triangles()
            total += len(obj.data.loop_triangles)
        print(name, root.name, total, "triangles")
    print(out.name, out.stat().st_size // 1024, "KB")


for one in L.PARTS:
    build(one)
