"""Turns the raw geodata around the old town into tiles (src/data/2027/tiles). Run tools/fetch_2027.sh and tools/fetch_city.sh first.
Format of the files: docs/architecture/districts.md. Options: --only I,J (one tile, repeatable), --no-trees."""
import gc, json, math, multiprocessing, os, pickle, sys, struct, zipfile, glob, collections
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from buildings_2027 import load
from walls import Surroundings, curved

RAW, OUT = 'material/2027/', 'src/data/2027/tiles/'
CORE = (-345, 225, -415, 255)           # old town, built by build_2027.py
TILE, I0, I1, J0, J1 = 200, -31, 12, -11, 16    # first and last column and row, tile 0,0 starts at the corner of the old town
STEP, N = 5, 41                         # terrain grid of a tile
T = json.load(open('tools/lv95_to_game.json')); C = np.array(T['centre']); M = np.array(T['matrix'])
def game(p): p = np.asarray(p, float); return (p[..., :2] - C) @ M[:, :2].T + M[:, 2]
def lv95(q): return (np.asarray(q, float) - M[:, 2]) @ np.linalg.inv(M[:, :2]).T + C
def wgs(lon, lat):      # WGS84 to LV95, approximation formula of swisstopo (accurate to about 1 m)
    a, b = (np.asarray(lat) * 3600 - 169028.66) / 10000, (np.asarray(lon) * 3600 - 26782.5) / 10000
    return np.stack([2600072.37 + 211455.93 * b - 10938.51 * b * a - .36 * b * a * a - 44.54 * b ** 3, 1200147.07 + 308807.95 * a + 3745.25 * b * b + 76.63 * a * a - 194.56 * b * b * a + 119.79 * a ** 3], -1)
def corner(i, j): return CORE[0] + i * TILE, CORE[2] + j * TILE
def tile_of(x, z): return math.floor((x - CORE[0]) / TILE), math.floor((z - CORE[2]) / TILE)
X0, Z0 = corner(I0, J0); X1, Z1 = corner(I1 + 1, J1 + 1)

# ---------- terrain: 2 m grid of swissALTI3D
E0, N0, E1, N1 = 2739000, 1251000, 2749000, 1258000
def read_terrain():
    cache = RAW + 'terrain_city.npy'
    if os.path.exists(cache): return np.load(cache)
    dem = np.full(((N1 - N0) // 2, (E1 - E0) // 2), np.nan, 'f4')
    for f in glob.glob(RAW + 'terrain_*.zip'):
        z = zipfile.ZipFile(f); a = np.loadtxt(z.open(z.namelist()[0]), skiprows=1)
        dem[((a[:, 1] - N0 - 1) / 2).round().astype(int), ((a[:, 0] - E0 - 1) / 2).round().astype(int)] = a[:, 2]
    gap = np.isnan(dem); print('terrain without data', round(gap.mean() * 100, 1), '%')
    dem = dem[tuple(ndimage.distance_transform_edt(gap, return_distances=False, return_indices=True))]
    np.save(cache, dem); return dem
dem = read_terrain()
def height(q):
    p = lv95(q); return ndimage.map_coordinates(dem, [(p[..., 1] - N0 - 1) / 2, (p[..., 0] - E0 - 1) / 2], order=1, mode='nearest')
BASE = float(height(np.array([[-151., -153.]]))[0])
gx, gz = np.meshgrid(np.arange(X0, X1 + 1, STEP), np.arange(Z0, Z1 + 1, STEP))
TER = np.round(height(np.dstack([gx, gz])) - BASE, 2)
def ground(x, z):
    """Same triangles as the terrain mesh in the game."""
    i, j = (x - X0) / STEP, (z - Z0) / STEP; a = int(min(max(i, 0), TER.shape[1] - 1.001)); b = int(min(max(j, 0), TER.shape[0] - 1.001)); u, v = i - a, j - b
    h00, h10, h01, h11 = TER[b, a], TER[b, a + 1], TER[b + 1, a], TER[b + 1, a + 1]
    return float(h00 + (h10 - h00) * u + (h01 - h00) * v if u + v <= 1 else h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v))

# ---------- OpenStreetMap
ROADS = {'motorway', 'motorway_link', 'trunk', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street', 'service', 'pedestrian', 'track', 'footway', 'path', 'cycleway', 'steps'}
AREAS = {'forest': 'wood', 'wood': 'wood', 'scrub': 'wood', 'grass': 'grass', 'meadow': 'grass', 'farmland': 'grass', 'orchard': 'grass', 'grassland': 'grass', 'village_green': 'grass', 'allotments': 'garden', 'garden': 'garden', 'cemetery': 'garden', 'park': 'grass', 'playground': 'sand', 'pitch': 'pitch', 'water': 'water', 'basin': 'water', 'swimming_pool': 'water', 'parking': 'paved', 'industrial': 'paved', 'railway': 'gravel', 'track': 'track'}
def line(g): return game(wgs([p['lon'] for p in g], [p['lat'] for p in g])).round(2)
def rings(members):
    """Joins the ways of a relation to closed rings."""
    left = [[(p['lon'], p['lat']) for p in m['geometry'] if p] for m in members if m.get('geometry') and m['type'] == 'way']; out = []
    while left:
        r = left.pop()
        while r[0] != r[-1]:
            k = next((k for k, w in enumerate(left) if r[-1] in (w[0], w[-1])), None)
            if k is None: break
            w = left.pop(k); r += w[1:] if w[0] == r[-1] else w[-2::-1]
        if r[0] == r[-1] and len(r) > 3: out.append(game(wgs(*zip(*r))).round(2))
    return out
def read_osm():
    o = {'buildings': [], 'roads': [], 'rails': [], 'streams': [], 'areas': [], 'places': [], 'points': [], 'trees': []}
    for e in json.load(open(RAW + 'osm_city.json'))['elements']:
        t = e.get('tags', {})
        if e['type'] == 'node':
            p = [round(float(v), 1) for v in game(wgs(e['lon'], e['lat']))]
            if 'place' in t and 'name' in t: o['places'].append([t['name'], t['place'], *p])
            elif t.get('natural') == 'tree': o['trees'].append(p)
            elif 'name' in t: o['points'].append([t['name'], t.get('shop') or t.get('amenity') or t.get('tourism'), *p])
            continue
        R = [line(e['geometry'])] if e['type'] == 'way' else rings(e.get('members', []))
        if not R: continue
        if 'building' in t: o['buildings'] += [(str(e['id']), r, t) for r in (R if e['type'] == 'way' else R[:1])]; continue
        kind = next((AREAS[t[k]] for k in ('leisure', 'natural', 'amenity', 'landuse') if t.get(k) in AREAS), None)
        if t.get('highway') in ROADS and t.get('area') != 'yes':
            if t.get('tunnel') in ('yes', 'building_passage') and t['highway'] != 'pedestrian': continue
            o['roads'].append([t.get('name', ''), t['highway'], int(t.get('bridge') not in (None, 'no')), int(t.get('oneway') == 'yes'), R[0]])
        elif t.get('railway') in ('rail', 'narrow_gauge', 'tram') and t.get('tunnel') is None: o['rails'].append([int(t.get('bridge') not in (None, 'no')), R[0]])
        elif t.get('waterway') in ('river', 'stream') and t.get('tunnel') is None: o['streams'].append([6. if t['waterway'] == 'river' else 1.5, R[0]])
        elif kind: o['areas'].append([kind, R])
    order = ['paved', 'gravel', 'grass', 'garden', 'sand', 'wood', 'track', 'pitch', 'water']; o['areas'].sort(key=lambda a: order.index(a[0])); return o
osm = read_osm()
CARS = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street'}
ways = np.array([[*p, *q] for _, k, _, _, r in osm['roads'] if k not in ('motorway', 'motorway_link', 'track') for p, q in zip(r, r[1:])])

def clip_line(r, x0, x1, z0, z1):
    """Parts of a line inside a rectangle. Whole segments are kept, so lines continue seamlessly in the next tile."""
    out, part = [], []
    for p, q in zip(r, r[1:]):
        if max(p[0], q[0]) < x0 or min(p[0], q[0]) > x1 or max(p[1], q[1]) < z0 or min(p[1], q[1]) > z1:
            if part: out.append(part); part = []
        else: part = part or [p]; part.append(q)
    return out + ([part] if part else [])
def clip_ring(r, x0, x1, z0, z1):
    r = [tuple(p) for p in r]
    for axis, limit, sign in ((0, x0, 1), (0, x1, -1), (1, z0, 1), (1, z1, -1)):
        out = []
        for p, q in zip(r, r[1:] + r[:1]):
            a, b = (p[axis] - limit) * sign, (q[axis] - limit) * sign
            if a >= 0: out.append(p)
            if (a >= 0) != (b >= 0): t = a / (a - b); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        r = out
        if not r: return []
    return r
def area_of(r): r = np.asarray(r); x, z = r[:, 0], r[:, 1]; return abs(float((x * np.roll(z, -1) - z * np.roll(x, -1)).sum())) / 2
def inside(x, z, p):
    c = False
    for (a, b), (u, v) in zip(p, [*p[1:], p[0]]):
        if (b > z) != (v > z) and x < (u - a) * (z - b) / (v - b) + a: c = not c
    return c

# ---------- buildings
def read_houses():
    cache = RAW + 'houses_city.pkl'
    if os.path.exists(cache): return pickle.load(open(cache, 'rb'))
    everything, seen, out = (2739000, 2749000, 1251000, 1258000), set(), []
    for f in sorted(glob.glob(RAW + 'buildings*.zip')):
        for b in load(f, everything, f[:-4] + '_all.pkl'):
            key = b['id'] or (round(b['x'], 1), round(b['y'], 1))
            if key in seen or not b['walls']: continue
            seen.add(key); G = lambda r: [(*map(float, game(np.array(p[:2]))), p[2] - BASE) for p in r]
            h = {'roofs': [G(r) for r, _ in b['roofs']], 'walls': [G(r) for r, _ in b['walls']], 'grounds': [G(r) for r, _ in b['grounds']], 'kind': b['kind']}
            xs, zs = [p[0] for r in h['roofs'] for p in r], [p[1] for r in h['roofs'] for p in r]
            h['box'] = (min(xs), max(xs), min(zs), max(zs)); h['x'], h['z'] = sum(xs) / len(xs), sum(zs) / len(zs)
            out.append(h)
    pickle.dump(out, open(cache, 'wb')); return out
houses = read_houses()
gc.collect(); gc.freeze()      # keeps the memory shared with the workers
# The same rule as in build_2027.py decides which houses belong to the old town
edge = [h for h in houses if (h['box'][0] < CORE[0] or h['box'][1] > CORE[1] or h['box'][2] < CORE[2] or h['box'][3] > CORE[3]) and h['box'][1] >= CORE[0] and h['box'][0] <= CORE[1] and h['box'][3] >= CORE[2] and h['box'][2] <= CORE[3]]
houses = [h for h in houses if h['box'][1] < CORE[0] or h['box'][0] > CORE[1] or h['box'][3] < CORE[2] or h['box'][2] > CORE[3]]
by_tile = collections.defaultdict(list)
for h in houses: by_tile[tile_of(h['x'], h['z'])].append(h)
osm_by_tile = collections.defaultdict(list)
for b in osm['buildings']: osm_by_tile[tile_of(*b[1].mean(0))].append(b)
points_by_tile = collections.defaultdict(list)
for p in osm['points']: points_by_tile[tile_of(p[2], p[3])].append(p)
def near(table, i, j): return [b for a in (-1, 0, 1) for c in (-1, 0, 1) for b in table[i + a, j + c]]

HALL = {'industrial', 'warehouse', 'retail', 'supermarket', 'commercial', 'hangar', 'sports_hall', 'stadium', 'train_station', 'factory', 'grandstand'}
SMALL = {'garage', 'garages', 'shed', 'roof', 'carport', 'hut', 'greenhouse', 'service'}
def style(h, tags, size, tall, flat):
    """Which facade a house gets in the game: see the table in the plan."""
    k = tags.get('building', '')
    if h['kind'].startswith('Sakral') or k in ('church', 'chapel', 'cathedral'): return 'church'
    if k in SMALL or size < 45 or tall < 3.6: return 'small'
    if k in HALL or size > 1100 and tall < 16: return 'hall'
    if k in ('farm', 'barn', 'farm_auxiliary', 'stable', 'cowshed'): return 'farm'
    if flat: return 'block' if tall > 8 else 'modern'
    return 'town' if tall > 11.5 else 'villa'

# ---------- trees: highest vegetation above ground in the laser points, read at 1 m resolution directly from swisstopo
def crowns(e, n):
    """Trees of one square kilometre as [x, z, height, radius], cached."""
    cache = f'{RAW}trees_{e}-{n}.json'
    if os.path.exists(cache): return json.load(open(cache))
    from laspy import CopcReader; from laspy.copc import Bounds
    url = f'https://data.geo.admin.ch/ch.swisstopo.swisssurface3d/swisssurface3d_2024_{e}-{n}/swisssurface3d_2024_{e}-{n}_2056_5728.copc.laz'
    crown = np.zeros((1000, 1000))
    try:
        with CopcReader.open(url) as r:
            for a in (0, 500):
                for b in (0, 500):      # in quarters, otherwise one square needs about 3 GB of memory
                    p = r.query(bounds=Bounds(np.array([e * 1000 + a, n * 1000 + b]), np.array([e * 1000 + a + 500, n * 1000 + b + 500])), resolution=1)
                    m = np.asarray(p.classification) == 3; E, L, y = np.asarray(p.x)[m], np.asarray(p.y)[m], np.asarray(p.z)[m]; del p
                    g = ndimage.map_coordinates(dem, [(L - N0 - 1) / 2, (E - E0 - 1) / 2], order=1, mode='nearest')
                    np.maximum.at(crown, (np.clip(L - n * 1000, 0, 999).astype(int), np.clip(E - e * 1000, 0, 999).astype(int)), y - g)
    except Exception as error: print('no laser points', e, n, error); return []
    crown[crown > 45] = 0; sm = ndimage.gaussian_filter(ndimage.median_filter(crown, 3), .9); peak = (sm == ndimage.maximum_filter(sm, size=5)) & (sm > 3); out = []
    for b, a in zip(*np.nonzero(peak)):
        h = float(crown[max(0, b - 1):b + 2, max(0, a - 1):a + 2].max()); patch = crown[max(0, b - 7):b + 8, max(0, a - 7):a + 8] > h * .35; r = math.sqrt(patch.sum() / math.pi)
        if h > 4 and r > 1.1: x, z = game((e * 1000 + a + .5, n * 1000 + b + .5)); out.append([round(float(x), 1), round(float(z), 1), round(h, 1), round(min(r, h * .48, 5.5), 1)])
    json.dump(out, open(cache, 'w')); return out

MAX_TREES, GAP = 140, 6.5
WORKERS = 4         # each worker needs a few hundred MB
def thin(trees, wood):
    """Street and garden trees first, forest trees fill up to the limit, spread evenly."""
    keep, cells = [], collections.defaultdict(list)
    rank = lambda t: (wood(t[0], t[1]), (int(t[0] * 10) * 7919 + int(t[1] * 10) * 104729) % 9973)
    for t in sorted(trees, key=rank):
        c = int(t[0] // GAP), int(t[1] // GAP); deep = wood(t[0], t[1])
        if any(math.hypot(t[0] - o[0], t[1] - o[1]) < (GAP if deep else .75 * max(t[3], o[3])) for a in (-1, 0, 1) for b in (-1, 0, 1) for o in cells[c[0] + a, c[1] + b]): continue
        cells[c].append(t); keep.append([*t[:3], max(t[3], 3.6) if deep else t[3]])
        if len(keep) == MAX_TREES: break
    return keep

def build(job):
    i, j, trees = job; x0, z0 = corner(i, j); x1, z1 = x0 + TILE, z0 + TILE; cx, cz = x0 + TILE / 2, z0 + TILE / 2
    cm = lambda p: [round((p[0] - cx) * 100), round((p[1] - cz) * 100)]
    flat = lambda r: [v for p in r for v in cm(p)]
    own = by_tile[i, j]; roof, wall, out = [], [], []
    if own:
        pad = 60; box = (x0 - pad, x1 + pad, z0 - pad, z1 + pad)
        others = [h for h in near(by_tile, i, j) if h not in own and h['box'][1] > box[0] and h['box'][0] < box[1] and h['box'][3] > box[2] and h['box'][2] < box[3]]
        local, known = own + others, near(osm_by_tile, i, j); around = Surroundings(local, [(b[0], b[1].tolist()) for b in known], ground, *box)
        seg = ways[(ways[:, [0, 2]].min(1) < box[1]) & (ways[:, [0, 2]].max(1) > box[0]) & (ways[:, [1, 3]].min(1) < box[3]) & (ways[:, [1, 3]].max(1) > box[2])]
        def street_distance(x, z):
            if not len(seg): return 99
            d = seg[:, 2:] - seg[:, :2]; t = np.clip(((x - seg[:, 0]) * d[:, 0] + (z - seg[:, 1]) * d[:, 1]) / np.maximum((d ** 2).sum(1), 1e-9), 0, 1)
            return np.hypot(seg[:, 0] + d[:, 0] * t - x, seg[:, 1] + d[:, 1] * t - z).min()
        shops = near(points_by_tile, i, j)
        for k, h in enumerate(own):
            o = next((b for b in known if inside(h['x'], h['z'], b[1])), None); tags = o[2] if o else {}
            low = min(ground(p[0], p[1]) for r in h['grounds'] or h['walls'] for p in r); tops = [p[2] for r in h['roofs'] for p in r]; tall = float(np.median(tops)) - low
            size = sum(area_of(r) for r in h['grounds']); level = total = 0
            for r in h['roofs']:
                n = np.cross(np.subtract(r[1], r[0]), np.subtract(r[2], r[0])); l = np.linalg.norm(n); total += l; level += l * (l > 0 and abs(n[2]) / l > .98)
            kind = style(h, tags, size, tall, level > total * .6); parts = []
            if kind != 'small':
                for p0, p1, n, eave, ridge, base, raised, _ in around.facades(h, k):
                    l = math.dist(p0, p1)
                    if eave - base < 2.2 or l < 1.4 and not curved(p0, p1, n, h): continue
                    street = not raised and street_distance(*((p0 + p1) / 2 + n * 3)) < 12
                    parts.append([*cm(p0), *cm(p1), round(base * 100), round(eave * 100), round(ridge * 100), int(street) + 2 * int(raised)])
            a, b = len(roof), len(wall)
            for src, dst in ((h['roofs'], roof), (h['walls'], wall)):
                for r in src: dst += [(r[0], r[m], r[m + 1]) for m in range(1, len(r) - 1)]
            e = {'id': o[0] if o else str(900000000 + (i + 50) * 1000000 + (j + 50) * 1000 + k), 's': kind, 'r': len(roof) - a, 'w': len(wall) - b, 'p': parts, 'f': [flat(r) for r in h['grounds'] if len(r) > 2]}
            if 'name' in tags: e['n'] = tags['name']
            inner = [p[0] for p in shops if o is not None and inside(p[2], p[3], o[1])][:3]
            if inner: e['shops'] = inner
            out.append(e)
    pad = 12; box = (x0 - pad, x1 + pad, z0 - pad, z1 + pad)
    lines = lambda src: [[*s[:-1], flat(part)] for s in src for part in clip_line(s[-1].tolist(), *box)]
    woods = [[clip_ring(r, *box) for r in R] for k, R in osm['areas'] if k == 'wood']; woods = [[r for r in R if r] for R in woods if any(R)]
    wood = lambda x, z: any(sum(inside(x, z, r) for r in R) % 2 for R in woods)
    areas = []
    for k, R in osm['areas']:
        c = [flat(q) for q in (clip_ring(r, *box) for r in R) if len(q) > 2]
        if c: areas.append([k, c])
    over = [flat(r) for h in edge if h['box'][1] > x0 and h['box'][0] < x1 and h['box'][3] > z0 and h['box'][2] < z1 for r in h['grounds'] if len(r) > 2]
    solid = around.solid if own else None
    free = lambda t: not (CORE[0] < t[0] < CORE[1] and CORE[2] < t[1] < CORE[3]) and (solid is None or not around.at(solid, t[0], t[1], .25, False))
    head = {'houses': out, 'over': over, 'roads': lines(osm['roads']), 'rails': lines(osm['rails']), 'streams': lines(osm['streams']), 'areas': areas, 'trees': [[*cm(t), round(t[2] * 100), round(t[3] * 100)] for t in thin([t for t in trees if free(t)], wood)]}
    a, b = (x0 - X0) // STEP, (z0 - Z0) // STEP; ter = np.round(TER[b:b + N, a:a + N] * 100).astype('<i2')
    shapes = np.array(roof + wall, float).reshape(-1, 3)
    if len(shapes): shapes = (shapes[:, [0, 2, 1]] - [cx, 0, cz]) * 50; assert np.abs(shapes).max() < 32767, (i, j)
    text = json.dumps(head, separators=(',', ':'), ensure_ascii=False).encode(); text += b' ' * (-len(text) % 4)
    data = struct.pack('<I', len(text)) + text + ter.tobytes() + shapes.round().astype('<i2').tobytes()
    open(f'{OUT}t{i}_{j}.tile', 'wb').write(data)
    return [i, j, len(out), len(roof), len(wall), len(data)]

COLORS = {'': '#35474a', 'paved': '#40494b', 'gravel': '#4a4d4c', 'grass': '#4d6a48', 'garden': '#4a6345', 'sand': '#6e6a55', 'wood': '#33543c', 'track': '#7d5a4c', 'pitch': '#5b7f50', 'water': '#3c6f8c'}
WIDTH = {'motorway': 11, 'trunk': 9, 'primary': 8, 'secondary': 7, 'tertiary': 6, 'residential': 4.5, 'unclassified': 4.5, 'living_street': 4, 'service': 2.5, 'track': 1.5, 'footway': 1, 'path': 1, 'steps': 1, 'cycleway': 1.5, 'pedestrian': 4}
def overview():
    """Map pictures: map_all.webp (whole area, 2 m per pixel) and map_I_J.webp (1000 x 1000 m, 1 m per pixel)."""
    k = 2; im = Image.new('RGB', ((X1 - X0) * k, (Z1 - Z0) * k), COLORS['']); d = ImageDraw.Draw(im); P = lambda r: [((x - X0) * k, (z - Z0) * k) for x, z in r]
    for kind, R in osm['areas']:
        for r in R: d.polygon(P(r), fill=COLORS[kind])
    for w, r in osm['streams']: d.line(P(r), fill=COLORS['water'], width=int(w * k))
    for _, r in osm['rails']: d.line(P(r), fill='#9a8f86', width=3)
    for _, kind, _, _, r in sorted(osm['roads'], key=lambda r: WIDTH.get(r[1].replace('_link', ''), 3)): d.line(P(r), fill='#829193' if WIDTH.get(kind.replace('_link', ''), 3) > 2 else '#6d7d7c', width=int(WIDTH.get(kind.replace('_link', ''), 3) * k), joint='curve')
    for _, r, _ in osm['buildings']: d.polygon(P(r), fill='#1a292e')
    im = im.resize((X1 - X0, Z1 - Z0), Image.LANCZOS); im.resize(((X1 - X0) // 2, (Z1 - Z0) // 2), Image.LANCZOS).save(OUT + 'map_all.webp', quality=80)
    for a in range(0, X1 - X0, 1000):
        for b in range(0, Z1 - Z0, 1000): im.crop((a, b, a + 1000, b + 1000)).save(f'{OUT}map_{a // 1000}_{b // 1000}.webp', quality=78)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); only = [tuple(map(int, sys.argv[k + 1].split(','))) for k, v in enumerate(sys.argv) if v == '--only']
    jobs = only or [(i, j) for i in range(I0, I1 + 1) for j in range(J0, J1 + 1) if not (CORE[0] <= corner(i, j)[0] and corner(i, j)[0] + TILE <= CORE[1] and CORE[2] <= corner(i, j)[1] and corner(i, j)[1] + TILE <= CORE[3])]
    trees = collections.defaultdict(list)
    if '--no-trees' not in sys.argv:
        q = lv95([(corner(i + a, j + b)) for i, j in jobs for a in (0, 1) for b in (0, 1)]); km = sorted({(int(e // 1000), int(n // 1000)) for e, n in q})
        with multiprocessing.get_context('fork').Pool(1, maxtasksperchild=3) as pool:     # needs about 1 GB
            for ts in pool.starmap(crowns, km, chunksize=1):
                for t in ts: trees[tile_of(t[0], t[1])].append(t)
        for t in osm['trees']: trees[tile_of(*t)].append([*t, 8., 2.6])
    with ProcessPoolExecutor(WORKERS, mp_context=multiprocessing.get_context('fork')) as pool: done = list(pool.map(build, [(i, j, trees[i, j]) for i, j in jobs], chunksize=4))
    print('tiles', len(done), 'houses', sum(t[2] for t in done), 'triangles', sum(t[3] + t[4] for t in done), 'MB', round(sum(t[5] for t in done) / 1e6, 1), 'largest kB', max(t[5] for t in done) // 1000)
    if not only:
        overview(); k = 40 // STEP; (TER[::k, ::k] * 10).round().astype('<i2').tofile(OUT + 'far.bin'); places = sorted(p for p in osm['places'] if p[1] in ('suburb', 'quarter', 'neighbourhood', 'village') and X0 < p[2] < X1 and Z0 < p[3] < Z1)
        json.dump({'origin': [CORE[0], CORE[2]], 'tile': TILE, 'cols': [I0, I1], 'rows': [J0, J1], 'area': [X0, X1, Z0, Z1], 'core': CORE, 'step': STEP, 'n': N, 'far': [40, TER[::8, ::8].shape[1], TER[::8, ::8].shape[0]], 'places': places, 'tiles': [t[:3] for t in done]}, open(OUT + 'index.json', 'w'), separators=(',', ':'), ensure_ascii=False)
