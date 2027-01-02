"""Finds the facades of a house in measured wall triangles. Shared by build_2027.py (old town) and build_city.py (districts)."""
import numpy as np
from PIL import Image, ImageDraw

R = .5      # grid width in metres for roof heights and OSM houses

class Surroundings:
    """Rasters of an area, used to find out what stands in front of a wall.
    houses: dicts with roofs, walls and grounds as lists of (x, z, height). osm: (way id, polygon). ground: function (x, z) -> height."""
    def __init__(self, houses, osm, ground, X0, X1, Z0, Z1):
        self.ground, self.X0, self.Z0 = ground, X0, Z0
        # height of roofs on a 0.5 m grid, footprints on a 0.25 m grid
        roofmap = self.roofmap = np.full((int((Z1 - Z0) / R), int((X1 - X0) / R)), -99.); owner = self.owner = np.full(roofmap.shape, -1)
        foot = self.foot = Image.new('1', ((X1 - X0) * 4, (Z1 - Z0) * 4)); draw = ImageDraw.Draw(foot)
        for k, h in enumerate(houses):
            for r in h['grounds']: draw.polygon([((x - X0) * 4, (z - Z0) * 4) for x, z, _ in r], fill=1)
            for a, b, c in [(r[0], r[i], r[i + 1]) for r in h['roofs'] for i in range(1, len(r) - 1)]:
                i0, i1 = int((min(a[0], b[0], c[0]) - X0) / R), int((max(a[0], b[0], c[0]) - X0) / R) + 1
                j0, j1 = int((min(a[1], b[1], c[1]) - Z0) / R), int((max(a[1], b[1], c[1]) - Z0) / R) + 1
                i0, j0, i1, j1 = max(i0, 0), max(j0, 0), min(i1, roofmap.shape[1]), min(j1, roofmap.shape[0])
                den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
                if i1 <= i0 or j1 <= j0 or abs(den) < 1e-6: continue
                px, pz = np.meshgrid(X0 + R * (np.arange(i0, i1) + .5), Z0 + R * (np.arange(j0, j1) + .5))
                u = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (pz - c[1])) / den
                v = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (pz - c[1])) / den
                ok = (u >= 0) & (v >= 0) & (u + v <= 1); y = u * a[2] + v * b[2] + (1 - u - v) * c[2]
                cur = roofmap[j0:j1, i0:i1]; better = ok & (y > cur); cur[better] = y[better]; owner[j0:j1, i0:i1][better] = k
        self.solid = np.array(foot)
        # which OSM house covers a place
        osmimg = Image.new('I', (int((X1 - X0) / R), int((Z1 - Z0) / R))); pen = ImageDraw.Draw(osmimg)
        for i, p in osm: pen.polygon([((x - X0) / R, (z - Z0) / R) for x, z in p], fill=int(i) if int(i) < 2**31 else 0)
        self.osmmap = np.array(osmimg)

    def at(self, arr, x, z, res, out):
        i, j = int((x - self.X0) / res), int((z - self.Z0) / res)
        return arr[j, i] if 0 <= j < arr.shape[0] and 0 <= i < arr.shape[1] else out

    def facades(self, h, k):
        """Combines the wall triangles of a house to flat facades with base, eaves and ridge height."""
        planes = []
        for w in h['walls']:
            p = np.array(w); n = np.cross(p[1] - p[0], p[2] - p[0]); l = np.linalg.norm(n)
            if l < 1e-6 or abs(n[2]) / l > .15: continue
            # game z points south, so the handedness of the polygon is mirrored
            n = -n[:2] / np.linalg.norm(n[:2]); o = float(p[:, :2].mean(0) @ n)
            for q in planes:
                if q['n'] @ n > .9985 and abs(q['o'] - o) < .2: q['t'].append(p); q['far'] = max(q['far'], o); break
            else: planes.append({'n': n, 'o': o, 'far': o, 't': [p]})
        for q in planes:
            q['o'] = q['far']       # details must not disappear behind a slightly protruding wall
            n = q['n']; d = np.array([n[1], -n[0]])      # direction along the wall
            S = [(t[:, :2] @ d, t[:, 2]) for t in q['t']]; s0, s1 = min(s.min() for s, _ in S), max(s.max() for s, _ in S)
            small = s1 - s0 < 1.5       # narrow piece, kept only as part of a rounded corner
            if s1 - s0 < .28: continue
            ss = np.arange(s0 + .1, s1, .2); top = np.full(len(ss), -99.); low = np.full(len(ss), 999.)
            for s, y in S:
                for i in range(3):
                    j = (i + 1) % 3; a, b = s[i], s[j]
                    if abs(a - b) < 1e-6: continue
                    m = (ss >= min(a, b)) & (ss <= max(a, b)); v = y[i] + (y[j] - y[i]) * (ss[m] - a) / (b - a)
                    top[m] = np.maximum(top[m], v); low[m] = np.minimum(low[m], v)
            # what stands in front of each column: terrain, a lower wing or a neighbour
            base = np.full(len(ss), 0.); free = np.zeros(len(ss))
            for i, v in enumerate(ss):
                x, z = d * v + n * (q['o'] + .9); g = self.ground(x, z); free[i] = g
                o, y = self.at(self.owner, x, z, R, -1), self.at(self.roofmap, x, z, R, -99)
                if o == -1 or not self.at(self.solid, x, z, .25, False) or o == k and y > top[i] - 2.2: y = -99
                base[i] = max(low[i] if low[i] > g + 1.5 else g, y if y > g + 1.5 else g)
            over = base - free
            ids = [self.at(self.osmmap, *(d * v + n * (q['o'] - 2)), R, 0) for v in ss]
            for i in range(1, len(ids)): ids[i] = ids[i] or ids[i - 1]
            edge = {i for i in range(12, len(ids) - 12) if ids[i] != ids[i - 1] and len(set(ids[i - 12:i])) == 1 and len(set(ids[i:i + 12])) == 1}
            jump = lambda v, i, tall=0: abs(v[i] - v[i - 1]) > max(1.2, tall)
            cut = [0] + [i for i in range(1, len(ss)) if i in edge or jump(top, i, .25 * (min(top[i], top[i - 1]) - base[i])) or jump(over, i)] + [len(ss)]
            for a, b in zip(cut, cut[1:]):
                if top[a] < -90 or not small and (b - a) * .2 < 1.2: continue
                A, E = ss[a] - .1, ss[b - 1] + .1; p0, p1 = d * A + n * q['o'], d * E + n * q['o']
                if small and (np.median(base[a:b]) > free[a] + 1.5 or top[a] - base[a] < 6): continue
                yield p0, p1, n, float(top[a:b].min()), float(top[a:b].max()), float(np.median(base[a:b])), float(np.median(over[a:b])) > 1.5, str(max(set(ids[a:b]), key=ids[a:b].count) or '')

def curved(p0, p1, n, h):
    """True if a narrow wall continues on both sides at a slight angle, as on a rounded corner."""
    found = [False, False]
    for w in h['walls']:
        p = np.array(w); m = np.cross(p[1] - p[0], p[2] - p[0]); l = np.linalg.norm(m)
        if l < 1e-6 or abs(m[2]) / l > .15: continue
        m = -m[:2] / np.linalg.norm(m[:2])
        if not .5 < m @ n < .9985: continue
        for i, q in enumerate((p0, p1)):
            if np.hypot(*(p[:, :2] - q).T).min() < .35: found[i] = True
    return all(found)
