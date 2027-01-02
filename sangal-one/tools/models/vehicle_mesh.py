"""Collects the faces of a vehicle and turns them into Blender objects.

Metres, Blender axes: x to the right, y to the front, z up. A face carries its places in the picture
or the name of a colour field; `Mesh.swatch` turns such a name into places.
"""
import math

import bpy


class Mesh:
    swatch = None

    def __init__(self):
        self.faces = []

    def face(self, corners, uvs):
        self.faces.append((corners, Mesh.swatch(uvs, len(corners)) if isinstance(uvs, str) else uvs))

    def box(self, tint, centre, size):
        x, y, z = centre
        a, b, c = size[0] / 2, size[1] / 2, size[2] / 2
        p = [(x + i * a, y + j * b, z + k * c) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
        for quad in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.face([p[i] for i in quad], tint)

    def soft_box(self, tint, centre, size, chamfer):
        """A box whose edges are cut off."""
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

    def to_object(self, name, parent, origin=(0, 0, 0), smooth=False):
        data = bpy.data.meshes.new(name)
        verts, faces, uvs, index = [], [], [], {}
        for corners, uv in self.faces:
            loop, places = [], []
            for i, corner in enumerate(corners):
                key = tuple(round(c - o, 4) for c, o in zip(corner, origin))
                if key not in index:
                    index[key] = len(verts)
                    verts.append(key)
                if index[key] not in loop:
                    loop.append(index[key])
                    places.append(uv[i])
            if len(loop) >= 3:
                faces.append(loop)
                uvs += places
        data.from_pydata(verts, [], faces)
        layer = data.uv_layers.new(name="UVMap")
        for i, uv in enumerate(uvs):
            layer.data[i].uv = (uv[0], 1 - uv[1])
        if smooth:
            for polygon in data.polygons:
                polygon.use_smooth = True
            data.set_sharp_from_angle(angle=math.radians(38))
        obj = bpy.data.objects.new(name, data)
        obj.location = origin
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = parent
        return obj


def empty(name, parent=None, origin=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    obj.location = origin
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def seats(places, parent):
    """Where people sit, for seated_people.py: the top of the cushion below the hips, looking ahead or back."""
    for i, (x, y, z, ahead) in enumerate(places):
        empty(f"seat-{i}", parent, (x, y, z)).rotation_euler.z = 0 if ahead else math.pi
