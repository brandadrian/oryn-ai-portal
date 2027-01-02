"""Turns the raw geodata of 2027 into game data (public/data/2027). Run tools/fetch_2027.sh first."""
import json, math, re, zipfile, os
import numpy as np, laspy
from scipy import ndimage
from buildings_2027 import load
from walls import Surroundings, curved

RAW, OUT = 'material/2027/', 'public/data/2027/'
X0, X1, Z0, Z1 = -345, 225, -415, 255        # area in game coordinates (metres)
T = json.load(open('tools/lv95_to_game.json')); C = np.array(T['centre']); M = np.array(T['matrix'])
def game(p): p = np.asarray(p, float); return (p[..., :2] - C) @ M[:, :2].T + M[:, 2]
def lv95(q): return (np.asarray(q, float) - M[:, 2]) @ np.linalg.inv(M[:, :2]).T + C
os.makedirs(OUT, exist_ok=True)
city = json.load(open('public/data/2027/old-town.json'))['buildings_roads']

# ---------- terrain: 2 m grid of swissALTI3D, sampled on a 3 m grid in game coordinates
E0, N0 = 2745000, 1253000; dem = np.full((1000, 1000), np.nan)
for t in ['2745-1253', '2746-1253', '2745-1254', '2746-1254']:
    z = zipfile.ZipFile(f'{RAW}terrain_{t}.zip')
    a = np.loadtxt(z.open(z.namelist()[0]), skiprows=1)
    dem[((a[:, 1] - N0 - 1) / 2).round().astype(int), ((a[:, 0] - E0 - 1) / 2).round().astype(int)] = a[:, 2]
def height(q):
    p = lv95(q); return ndimage.map_coordinates(dem, [(p[..., 1] - N0 - 1) / 2, (p[..., 0] - E0 - 1) / 2], order=1)
BASE = float(height(np.array([[-151., -153.]]))[0])   # start position is height 0
STEP = 3; nx, nz = (X1 - X0) // STEP + 1, (Z1 - Z0) // STEP + 1
gx, gz = np.meshgrid(X0 + STEP * np.arange(nx), Z0 + STEP * np.arange(nz))
ter = height(np.dstack([gx, gz])) - BASE
ter.round(2).astype('<f4').tofile(OUT + 'terrain.bin')
def ground(x, z):
    """Same triangles as the terrain mesh in the game."""
    i, j = (x - X0) / STEP, (z - Z0) / STEP; a = int(min(max(i, 0), nx - 1.001)); b = int(min(max(j, 0), nz - 1.001)); u, v = i - a, j - b
    h00, h10, h01, h11 = ter[b, a], ter[b, a + 1], ter[b + 1, a], ter[b + 1, a + 1]
    return float(h00 + (h10 - h00) * u + (h01 - h00) * v if u + v <= 1 else h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v))
print('terrain', ter.shape, ter.min().round(1), ter.max().round(1))

# ---------- buildings
B = load(RAW + 'buildings.zip', (2745780, 2746600, 1253900, 1254940), RAW + 'buildings.pkl')
G = lambda r: [(*map(float, game(np.array(p[:2]))), p[2] - BASE) for p in r]
houses = []
for b in B:
    roofs, walls = [G(r) for r, _ in b['roofs']], [G(r) for r, _ in b['walls']]
    xs, zs = [p[0] for r in roofs for p in r], [p[1] for r in roofs for p in r]
    if max(xs) < X0 or min(xs) > X1 or max(zs) < Z0 or min(zs) > Z1 or not walls: continue
    houses.append({'roofs': roofs, 'walls': walls, 'grounds': [G(r) for r, _ in b['grounds']], 'kind': b['kind'], 'x': sum(xs) / len(xs), 'z': sum(zs) / len(zs)})
# OSM: streets, and which house belongs to which OSM building
ways = np.array([[*p, *q] for b in city if not b[2] and b[3] and b[3] not in ('platform', 'corridor') for p, q in zip(b[1], b[1][1:])])
def street_distance(x, z):
    d = ways[:, 2:] - ways[:, :2]; t = np.clip(((x - ways[:, 0]) * d[:, 0] + (z - ways[:, 1]) * d[:, 1]) / np.maximum((d ** 2).sum(1), 1e-9), 0, 1)
    return np.hypot(ways[:, 0] + d[:, 0] * t - x, ways[:, 1] + d[:, 1] * t - z).min()
osm = [(str(b[0]), b[1], b[2]) for b in city if b[2] and b[2] != 'roof']
def inside(x, z, p):
    c = False
    for (a, b), (u, v) in zip(p, p[1:]):
        if (b > z) != (v > z) and x < (u - a) * (z - b) / (v - b) + a: c = not c
    return c

around = Surroundings(houses, [(i, p) for i, p, _ in osm], ground, X0, X1, Z0, Z1)
around.foot.save(OUT + 'footprints.png', optimize=True); solid = around.solid; at = around.at

signs = {}
for key in re.findall(r'"(\d+:\d+)":', open('src/content/2027/old-town-shops.json').read()):
    i, j = key.split(':'); p = next((q for o, q, _ in osm if o == i), None)
    if p: a, b = p[int(j) - 1], p[int(j)]; signs[key] = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a, b)
walls, roof_tri, wall_tri = [], [], []
for k, h in enumerate(houses):
    o = next(((i, t) for i, p, t in osm if inside(h['x'], h['z'], p)), ('', ''))
    church = h['kind'].startswith('Sakral') or o[1] in ('cathedral', 'church')
    h['id'] = o[0] or str(1000 + k); h['church'] = church; parts = []
    for p0, p1, n, eave, ridge, base, raised, osm_id in around.facades(h, k):
        mid = (p0 + p1) / 2
        if eave - base < 2.2: continue
        if math.dist(p0, p1) < 1.4 and not curved(p0, p1, n, h): continue
        street = (not raised) and street_distance(*(mid + n * 3)) < 9
        parts.append([*p0, *p1, base, eave, ridge, int(street), int(raised), '', *([osm_id] if osm_id not in ('', h['id']) else [])])
    h['parts'] = parts
for key, (x, z, a, b) in signs.items():
    best = None
    for h in houses:
        for w in h['parts']:
            l = math.dist(w[:2], w[2:4]); mx, mz = (w[0] + w[2]) / 2, (w[1] + w[3]) / 2
            al = abs((w[2] - w[0]) * (b[0] - a[0]) + (w[3] - w[1]) * (b[1] - a[1])) / max(l * math.dist(a, b), 1e-6)
            if l > 3.5 and al > .9 and not w[8]:
                c = math.hypot(mx - x, mz - z)
                if best is None or c < best[0]: best = (c, w)
    if best and best[0] < 9: best[1][9] = key
    print('sign', key, None if not best else round(best[0], 1))
index = []
for h in houses:
    r0, w0 = len(roof_tri), len(wall_tri)
    for src, dst in ((h['roofs'], roof_tri), (h['walls'], wall_tri)):
        for r in src: dst += [(r[0], r[i], r[i + 1]) for i in range(1, len(r) - 1)]
    index.append([h['id'], int(h['church']), round(h['x'], 1), round(h['z'], 1), len(roof_tri) - r0, len(wall_tri) - w0, [[*(round(v, 2) for v in w[:7]), *w[7:]] for w in h['parts']]])
enc = lambda t: np.clip(np.array(t).reshape(-1, 3)[:, [0, 2, 1]] * 50, -32767, 32767).round().astype('<i2')   # 2 cm steps, order x y z
np.vstack([enc(roof_tri), enc(wall_tri)]).tofile(OUT + 'buildings.bin')
print('houses', len(houses), 'roof', len(roof_tri), 'wall', len(wall_tri), 'facades', sum(len(h['parts']) for h in houses))

# ---------- trees from the laser points: highest vegetation above ground
res = .5; W, H = int((X1 - X0) / res), int((Z1 - Z0) / res); crown = np.zeros((H, W))
for t in ['2745-1254', '2746-1254']:
    with laspy.open(f'{RAW}points_{t}.copc.laz') as f:
        for p in f.chunk_iterator(4_000_000):
            m = np.asarray(p.classification) == 3
            q = game(np.c_[np.asarray(p.x)[m], np.asarray(p.y)[m]]); y = np.asarray(p.z)[m] - BASE
            i, j = ((q[:, 0] - X0) / res).astype(int), ((q[:, 1] - Z0) / res).astype(int); ok = (i >= 0) & (i < W) & (j >= 0) & (j < H)
            q, y, i, j = q[ok], y[ok], i[ok], j[ok]; np.maximum.at(crown, (j, i), y - (height(q) - BASE))
crown[solid[1::2, 1::2]] = 0; crown[crown > 38] = 0
sm = ndimage.gaussian_filter(ndimage.median_filter(crown, 3), 1.6); peak = (sm == ndimage.maximum_filter(sm, size=11)) & (sm > 3)
trees = []
for j, i in zip(*np.nonzero(peak)):
    x, z = X0 + (i + .5) * res, Z0 + (j + .5) * res; h = float(crown[max(0, j - 3):j + 4, max(0, i - 3):i + 4].max())
    patch = crown[max(0, j - 14):j + 15, max(0, i - 14):i + 15] > h * .35; r = math.sqrt(patch.sum() * res * res / math.pi)
    if h > 4 and r > 1.1: trees.append([round(x, 1), round(z, 1), round(h, 1), round(min(r, h * .48, 5.5), 1)])
trees.sort(key=lambda t: -t[2]); keep = []
for t in trees:
    if all(math.hypot(t[0] - k[0], t[1] - k[1]) > .75 * max(t[3], k[3]) for k in keep): keep.append(t)
print('trees', len(trees), len(keep))

# ---------- street lights and fountains of the city
def points(name):
    for f in json.load(open(RAW + name))['features']:
        p = f['properties']['geo_point_2d']; yield p['lon'], p['lat'], f['properties']
# WGS84 to LV95, approximation formula of swisstopo (accurate to about 1 m)
def wgs(lon, lat):
    a, b = (lat * 3600 - 169028.66) / 10000, (lon * 3600 - 26782.5) / 10000
    return 2600072.37 + 211455.93 * b - 10938.51 * b * a - .36 * b * a * a - 44.54 * b ** 3, 1200147.07 + 308807.95 * a + 3745.25 * b * b + 76.63 * a * a - 194.56 * b * b * a + 119.79 * a ** 3
def place(name, kinds=None):
    out = []
    for lon, lat, p in points(name):
        x, z = game(np.array(wgs(lon, lat)))
        if X0 < x < X1 and Z0 < z < Z1 and (not kinds or p['typ'] in kinds) and not at(solid, x, z, .25, True): out.append([round(float(x), 1), round(float(z), 1)])
    return out
lights, hanging, fountains = place('lights.geojson', ('Kandelaberleuchte', 'Beleuchtungsmast', 'PLS Mast')), place('lights.geojson', ('Seilleuchte',)), place('fountains.geojson')
print('lights', len(lights), 'hanging', len(hanging), 'fountains', len(fountains))
json.dump({'area': [X0, X1, Z0, Z1], 'step': STEP, 'nx': nx, 'nz': nz, 'roofs': len(roof_tri), 'houses': index, 'trees': keep, 'lights': lights, 'hanging': hanging, 'fountains': fountains}, open(OUT + 'city.json', 'w'), separators=(',', ':'))
os.system('ls -la ' + OUT)
