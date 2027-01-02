"""Bridges of the districts: joins the ways flagged as bridge, gives them heights and writes src/content/2027/bridges.json.
Run after tools/build_city.py, from the root of the project. Options: --osm FILE --tiles DIR --frame FILE --out FILE.
Format: src/content/schemas/bridges.ts (one entry per piece between two junctions, metres)."""
import argparse, collections, glob, json, math, re, struct
import numpy as np
A = argparse.ArgumentParser(); A.add_argument('--osm', default='material/2027/osm_city.json'); A.add_argument('--tiles', default='public/data/2027/tiles/'); A.add_argument('--frame', default='tools/lv95_to_game.json'); A.add_argument('--out', default='src/content/2027/bridges.json'); A = A.parse_args()
T = json.load(open(A.frame)); C = np.array(T['centre']); M = np.array(T['matrix'])
def game(lon, lat):     # same formulas as in build_city.py
    a, b = (np.asarray(lat) * 3600 - 169028.66) / 10000, (np.asarray(lon) * 3600 - 26782.5) / 10000
    p = np.stack([2600072.37 + 211455.93 * b - 10938.51 * b * a - .36 * b * a * a - 44.54 * b ** 3, 1200147.07 + 308807.95 * a + 3745.25 * b * b + 76.63 * a * a - 194.56 * b * b * a + 119.79 * a ** 3], -1)
    return ((p - C) @ M[:, :2].T + M[:, 2]).round(2)
X0, Z0, TILE, N = -345, -415, 200, 41
terrain = {}
for f in glob.glob(A.tiles + 't*.tile'):
    i, j = map(int, re.search(r't(-?\d+)_(-?\d+)\.tile$', f).groups()); b = open(f, 'rb').read(); n = struct.unpack('<I', b[:4])[0]
    terrain[i, j] = np.frombuffer(b, '<i2', N * N, 4 + n).reshape(N, N).astype(float) / 100
def ground(x, z):
    i, j = math.floor((x - X0) / TILE), math.floor((z - Z0) / TILE); t = terrain.get((i, j))
    if t is None: return None
    u, v = (x - X0 - TILE * i) / 5, (z - Z0 - TILE * j) / 5; a, b = min(int(u), N - 2), min(int(v), N - 2); u -= a; v -= b
    return t[b, a] + (t[b, a + 1] - t[b, a]) * u + (t[b + 1, a] - t[b, a]) * v if u + v <= 1 else t[b + 1, a + 1] + (t[b + 1, a] - t[b + 1, a + 1]) * (1 - u) + (t[b, a + 1] - t[b + 1, a + 1]) * (1 - v)

WIDTH = dict(motorway=11, trunk=9, primary=8.4, secondary=7.6, tertiary=6.6, residential=5.4, unclassified=5, living_street=4.8, service=3.4, pedestrian=5, footway=1.9, path=1.3, track=2.6, cycleway=2.2, rail=3.4, steps=2)
KINDS = list(WIDTH); WALKS = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified'}
SMALL = {'footway', 'path', 'cycleway', 'steps', 'track', 'service', 'pedestrian'}
# Footbridges built by hand, by their first point: src/world/places/stadium/footbridge-plan.ts
BY_HAND = [(-5506.7, 1696.9), (-5342.7, 1715.3), (-5366.4, 1866.3), (-5438.4, 1870.2)]
by_hand = lambda q: any(math.hypot(x - a, z - b) < .5 for x, z in (q[0], q[-1]) for a, b in BY_HAND)
bridges, others = [], []
for e in json.load(open(A.osm))['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'geometry' not in e or 'building' in t or t.get('area') == 'yes': continue
    k = t.get('highway', '').replace('_link', ''); rail = t.get('railway') in ('rail', 'narrow_gauge', 'tram')
    if rail: k = 'rail'
    if k not in WIDTH and t.get('waterway') not in ('river', 'stream') or t.get('tunnel') not in (None, 'no'): continue
    q = game([p['lon'] for p in e['geometry']], [p['lat'] for p in e['geometry']])
    way = {'k': k, 'q': [tuple(map(float, p)) for p in q], 'n': t.get('name', ''), 'one': t.get('oneway') == 'yes', 'link': '_link' in t.get('highway', ''), 'cover': t.get('bridge') == 'covered' or 'edeckte' in t.get('name', ''), 'w': 6 if t.get('waterway') == 'river' else 1.5}
    if t.get('bridge') not in (None, 'no') and k in WIDTH:
        # The old town keeps its own ground; nothing outside the tiles
        if k == 'steps' or all(-345 < x < 225 and -415 < z < 254 for x, z in way['q']) or any(ground(*p) is None for p in way['q']) or k == 'footway' and by_hand(way['q']): continue
        bridges.append(way)
    else: others.append(way)
others = [w for w in others if any(ground(*p) is not None for p in w['q'])]
print(len(bridges), 'bridge ways')

# Graph of all bridge points, edges at most 6 m long
pos, edges, near = [], [], collections.defaultdict(list); index = {}
def node(p, key=None):
    if key is None: pos.append(p); return len(pos) - 1
    if key not in index: pos.append(p); index[key] = len(pos) - 1
    return index[key]
for w in bridges:
    ids = [node(w['q'][0], (w['k'] == 'rail', w['q'][0]))]; w['own'] = [0]
    for p, q in zip(w['q'], w['q'][1:]):
        m = max(1, math.ceil(math.dist(p, q) / 6))
        for s in range(1, m): ids.append(node((p[0] + (q[0] - p[0]) * s / m, p[1] + (q[1] - p[1]) * s / m)))
        ids.append(node(q, (w['k'] == 'rail', q)))
    w['ids'] = ids
    for a, b in zip(ids, ids[1:]):
        if a != b: edges.append((a, b)); near[a].append((b, w)); near[b].append((a, w))
foot = collections.defaultdict(set)
for w in others:
    if w['k'] in WIDTH:
        for p in w['q']: foot[w['k'] == 'rail', p].add(w['k'])
# Ends: follow the slope up to the top of the abutment
fixed, extra = {}, []
for key, n in list(index.items()):
    big = any(w['k'] not in SMALL for _, w in near[n]); kinds = foot[key] - {'steps'}
    if len({a for a, _ in near[n]}) > 1 and not (kinds - SMALL if big else kinds): continue
    x, z = pos[n]; h = ground(x, z); last = near[n]
    if len(last) == 1:
        o, w = last[0]; a, b = pos[o]; l = math.dist((a, b), (x, z)) or 1; ux, uz = (x - a) / l, (z - b) / l; s = 0
        while s < 14 and (ground(x + ux * (s + 1), z + uz * (s + 1)) or -999) - ground(x + ux * s, z + uz * s) > .11: s += 1
        if s:
            m = node((round(x + ux * s, 2), round(z + uz * s, 2)), ('end', n)); near[n].append((m, w)); near[m].append((n, w)); edges.append((n, m)); (w['ids'].insert(0, m) if w['ids'][0] == n else w['ids'].append(m)); fixed[m] = ground(*pos[m]); continue
    fixed[n] = h
P = np.array(pos); G = np.array([ground(*p) for p in pos]); dist = lambda a, b: max(.3, math.dist(pos[a], pos[b]))
# Neighbouring decks (carriageways, paths beside the road) share their height
def project(p, ids):
    best = (1e9, 0, 0, None, None)
    for a, b in zip(ids, ids[1:]):
        d = P[b] - P[a]; L = float(d @ d) or 1; t = float(np.clip((p - P[a]) @ d / L, 0, 1)); l = math.dist(p, P[a] + d * t)
        if l < best[0]: best = (l, a, b, t, d / math.sqrt(L))
    return best
for w in bridges: w['len'] = sum(dist(a, b) for a, b in zip(w['ids'], w['ids'][1:])); w['wide'] = WIDTH[w['k']] + (1 if w['k'] in WALKS or w['k'] == 'motorway' else .6)
rank = sorted(bridges, key=lambda w: (KINDS.index(w['k']) if w['k'] != 'rail' else 0, w['link'], -w['len'])); ties = []; beside = collections.defaultdict(list)
for i, w in enumerate(rank):
    for v in rank[:i]:
        if (w['k'] == 'rail') != (v['k'] == 'rail') and 'motorway' in (w['k'], v['k']): continue
        lo = lambda u, s: [f(c) for c in zip(*u['q']) for f in (min, max)]; a, b = lo(w, 0), lo(v, 0)
        if a[0] > b[1] + 20 or a[1] < b[0] - 20 or a[2] > b[3] + 20 or a[3] < b[2] - 20: continue
        for m, n in enumerate(w['ids']):
            l, p, q, t, d = project(P[n], v['ids'])
            if d is None or l < .2: continue
            o = P[w['ids'][min(m + 1, len(w['ids']) - 1)]] - P[w['ids'][max(m - 1, 0)]]; o = o / (np.hypot(*o) or 1); gap = l - (w['wide'] + v['wide']) / 2
            if abs(float(o @ d)) > .93 and gap < 3.4: ties.append((n, p, q, t, 30 * min(1, (3.4 - gap) / 1.5))); beside[id(w)].append(gap); w.setdefault('main', v); v['hasSide'] = True
n = len(pos); free = n
Q = np.zeros((n, n)); R = np.zeros(n)
def term(coef, k, r=0):
    for a, u in coef:
        R[a] += k * u * r
        for b, v in coef: Q[a, b] += k * u * v
for a, b in edges: term([(a, 1), (b, -1)], 1 / dist(a, b))
for a, p, q, t, k in ties: term([(a, 1), (p, t - 1), (q, -t)], k)
for a, h in fixed.items(): term([(a, 1)], 300, h)
Q += np.eye(n) * 1e-9; H = np.linalg.solve(Q, R); base = H.copy()
# Not through the ground, with room above roads and tracks; gentle slopes up to that
need = G + .06
def cross(a, b, c, d):
    r, s = (b[0] - a[0], b[1] - a[1]), (d[0] - c[0], d[1] - c[1]); k = r[0] * s[1] - r[1] * s[0]
    if abs(k) < 1e-9: return None
    t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k; u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k
    return (t, u) if 0 < t < 1 and 0 < u < 1 else None
below = [w for w in others if w['k'] in ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'rail')]; cell = collections.defaultdict(list)
for w in others:
    for p, q in zip(w['q'], w['q'][1:]):
        for i in range(math.floor(min(p[0], q[0]) / 50), math.floor(max(p[0], q[0]) / 50) + 1):
            for j in range(math.floor(min(p[1], q[1]) / 50), math.floor(max(p[1], q[1]) / 50) + 1): cell[i, j].append((p, q, w))
low = []
for a, b in edges:
    m = (P[a] + P[b]) / 2
    for p, q, w in cell[math.floor(m[0] / 50), math.floor(m[1] / 50)]:
        if w['k'] in SMALL: continue
        c = cross(pos[a], pos[b], p, q)
        if c:
            x, z = p[0] + (q[0] - p[0]) * c[1], p[1] + (q[1] - p[1]) * c[1]; want = ground(x, z) + (6 if w['k'] == 'rail' else 5.1 if w['k'] in WIDTH else .9)
            for o in (a, b):
                if want > need[o] and w['k'] != 'steps': need[o] = want
            if want > H[a] + .5: low.append((round(want - H[a], 1), w['k'], w['n'], tuple(m.round(0))))
print('low clearance before lifting', len(low), sorted(low, key=lambda l: -l[0])[:12])
def spread(val, slope, sign):
    import heapq
    best = val.copy(); heap = [(-sign * h, i) for i, h in enumerate(val)]; heapq.heapify(heap)
    while heap:
        h, i = heapq.heappop(heap); h = -sign * h
        if sign * (h - best[i]) < 0: continue
        for j, _ in near[i]:
            g = h - sign * slope * dist(i, j)
            if sign * (g - best[j]) > 1e-6: best[j] = g; heapq.heappush(heap, (-sign * g, j))
    return best
H = np.maximum(H, spread(need, .07, 1))
cap = np.full(n, 1e6)
for a, h in fixed.items(): cap[a] = h + .02
H = np.minimum(H, np.maximum(spread(cap, .13, -1), G + .04))

# Pieces between junctions
def split(w):
    out, part = [], [w['ids'][0]]
    for i in w['ids'][1:]:
        part.append(i)
        if len({a for a, _ in near[i]}) > 2: out.append(part); part = [i]
    if len(part) > 1: out.append(part)
    return out
pieces = [{'w': w, 'ids': s} for w in rank for s in split(w)]
again = True
while again:        # join ways that continue each other
    again = False; ends = collections.defaultdict(list)
    for p in pieces: ends[p['ids'][0]].append(p); ends[p['ids'][-1]].append(p)
    for i, ps in ends.items():
        if len(ps) == 2 and ps[0] is not ps[1] and ps[0]['w']['k'] == ps[1]['w']['k'] and len({a for a, _ in near[i]}) == 2:
            a, b = ps; a['ids'] = (a['ids'] if a['ids'][-1] == i else a['ids'][::-1]) + (b['ids'] if b['ids'][0] == i else b['ids'][::-1])[1:]; a['w'] = {**a['w'], 'n': a['w']['n'] or b['w']['n']}; pieces.remove(b); again = True; break
for p in pieces:
    w = p['w']; side = [g for g in beside[id(w)]]; p['half'] = w['wide'] / 2
    if w['k'] in WALKS and not w.get('hasSide'): p['half'] += 1.3
    if side: p['half'] += max(0, min(3, float(np.median(side)))) * (1 if 'main' in w else 0)
    p['deep'] = 0; ids = p['ids']; s = [0]
    for a, b in zip(ids, ids[1:]): s.append(s[-1] + math.dist(pos[a], pos[b]))
    p['s'] = s; p['tall'] = float(max(H[i] - G[i] for i in ids)); p['main'] = 'main' not in w
    L = s[-1]; p['thick'] = 2.2 if w['k'] == 'motorway' and L > 60 else 1.4 if L > 45 else .9 if L > 18 else .55
    if w['k'] in ('footway', 'path', 'cycleway') and p['main']: p['thick'] = min(p['thick'], .5)
# Sides: which edges need a railing
def at(p, x, z):
    b = project(np.array((x, z)), p['ids']); return b[0], None if b[3] is None else H[b[1]] + (H[b[2]] - H[b[1]]) * b[3]
boxes = [(min(P[i][0] for i in p['ids']) - 9, max(P[i][0] for i in p['ids']) + 9, min(P[i][1] for i in p['ids']) - 9, max(P[i][1] for i in p['ids']) + 9) for p in pieces]
def rails(p, m):
    a, b = p['ids'][m], p['ids'][m + 1]; d = P[b] - P[a]; d = d / (np.hypot(*d) or 1); out = 0
    for bit, s in ((1, -1), (2, 1)):
        x, z = (P[a] + P[b]) / 2 + np.array((-d[1], d[0])) * s * (p['half'] + .35); h = (H[a] + H[b]) / 2; g = ground(x, z)
        if g is not None and h - g < .55: continue
        if any(o is not p and B[0] < x < B[1] and B[2] < z < B[3] and (lambda r: r[0] < o['half'] + .1 and abs(r[1] - h) < 1.2)(at(o, x, z)) for o, B in zip(pieces, boxes)): continue
        out |= bit
    return out
def place(p, s):
    k = max(0, min(len(p['s']) - 2, int(np.searchsorted(p['s'], s)) - 1)); a, b = p['ids'][k], p['ids'][k + 1]; t = (s - p['s'][k]) / (p['s'][k + 1] - p['s'][k] or 1); q = P[a] + (P[b] - P[a]) * t; d = P[b] - P[a]
    return float(q[0]), float(q[1]), float(H[a] + (H[b] - H[a]) * t), math.atan2(d[0], -d[1])
def clear(x, z, r, rivers=True):
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for p, q, w in cell[math.floor(x / 50) + i, math.floor(z / 50) + j]:
                if w['k'] not in WIDTH and not rivers: continue
                W = (WIDTH[w['k']] if w['k'] in WIDTH else w['w']) / 2; d = (q[0] - p[0], q[1] - p[1]); L = d[0] ** 2 + d[1] ** 2 or 1; t = max(0, min(1, ((x - p[0]) * d[0] + (z - p[1]) * d[1]) / L))
                if math.hypot(p[0] + d[0] * t - x, p[1] + d[1] * t - z) < W + r: return False
    for p, B in zip(pieces, boxes):     # not through a lower bridge
        if B[0] < x < B[1] and B[2] < z < B[3]:
            l, h = at(p, x, z)
            if l < p['half'] + r and p is not clear.me and h < clear.top - 2.5: return False
    return True
def special(p):
    w = p['w']; x, z = P[p['ids']].mean(0); L = p['s'][-1]
    if w['k'] == 'primary' and L > 300 and -4400 < x < -3800: return 'arch'
    if w['k'] == 'tertiary' and 'zern' in w['n'] and L > 60: return 'stone'
    if w['k'] == 'rail' and L > 120 and -4300 < x < -4000 and 2200 < z < 2500: return 'viaduct'
    if w['k'] == 'rail' and L > 250 and -4100 < x < -3800: return 'truss'
    return ''
def extent(p):           # how far the decks beside it reach to the left and right
    lo, hi = -p['half'], p['half']
    for o in pieces:
        if o['w'].get('main') is None or o['w']['main']['ids'] is not p['w']['ids']: continue
        v = []
        for i in o['ids'][1:-1:2]:
            l, a, b, t, d = project(P[i], p['ids'])
            if d is not None and l < 16: q = P[i] - P[a] - (P[b] - P[a]) * t; v.append(float(d[0] * q[1] - d[1] * q[0]))
        if v: m = float(np.median(v)); lo, hi = min(lo, m - o['half']), max(hi, m + o['half'])
    return lo, hi
out, total, posts = [], 0, 0
for p in pieces:
    ids, s, w = p['ids'], p['s'], p['w']; L = s[-1]
    if L < 1: continue
    flags = [rails(p, m) for m in range(len(ids) - 1)]; keep = [0]
    for m in range(1, len(ids) - 1):       # leave out points on a straight line
        a = keep[-1]; t = lambda j: (s[j] - s[a]) / (s[m + 1] - s[a] or 1)
        ok = flags[m] == flags[m - 1] and s[m + 1] - s[a] < 30 and all(math.hypot(*(P[ids[a]] + (P[ids[m + 1]] - P[ids[a]]) * t(j) - P[ids[j]])) < .08 and abs(H[ids[a]] + (H[ids[m + 1]] - H[ids[a]]) * t(j) - H[ids[j]]) < .05 for j in range(a + 1, m + 1))
        if not ok: keep.append(m)
    flag = [flags[k] for k in keep]; keep.append(len(ids) - 1); style = special(p); piers = []
    if p['main'] and L > 24 and p['tall'] > 3.2:
        step = {'arch': 21, 'stone': 27, 'viaduct': 25}.get(style) or (48 if p['tall'] > 30 else 28 if p['tall'] > 10 else 17); m = max(1, round(L / step))
        for k in range(1, m):
            if style == 'truss': break
            for o in (0, 3, -3, 6, -6, 9, -9):
                x, z, h, a = place(p, max(1, min(L - 1, L * k / m + o))); g = ground(x, z); clear.me, clear.top = p, h
                if g is None or h - g < p['thick'] + 1.6: break
                if style in ('stone', 'viaduct', 'arch') or clear(x, z, 1.3): piers.append([x, z, g, h, a]); break
        if style == 'truss':
            for k in (.1, .2, .315, .655, .76, .87): x, z, h, a = place(p, L * k); piers.append([x, z, ground(x, z), h, a])
    posts += len(piers); total += L
    d = lambda v: round(float(v) * 10)
    out.append([KINDS.index(w['k']), d(p['half']), d(p['thick']), (1 if w['cover'] else 0) | (2 if w['one'] or w['k'] not in ('trunk', 'primary', 'secondary', 'tertiary') else 0) | (0 if p['main'] else 4), style, w['n'], [v for k in keep for v in (d(P[ids[k]][0]), d(P[ids[k]][1]), round(float(H[ids[k]]) * 100))], flag, [[d(x), d(z), d(g), d(h), round(a, 2)] for x, z, g, h, a in piers], [d(v) for v in (extent(p) if piers else (0, 0))]])
    if style: print(style, w['n'], round(L), 'height', round(p['tall']), 'ends', round(H[ids[0]], 1), round(H[ids[-1]], 1), 'from', P[ids[0]], 'to', P[ids[-1]])
def bridge(deck):     # one list of decimetres as readable JSON, schema: src/content/schemas/bridges.ts
    kind, half, thick, flags, style, name, line, railings, piers, reach = deck
    b = {'kind': KINDS[kind], 'name': name}
    if style: b['style'] = style
    b.update(halfWidth=half / 10, thickness=thick / 10)
    if flags & 1: b['hasRoof'] = True
    if not flags & 2: b['hasCentreLine'] = True
    if flags & 4: b['isBeside'] = True
    b.update(line=[[line[i] / 10, line[i + 1] / 10, line[i + 2] / 100] for i in range(0, len(line), 3)], railings=railings, piers=[[x / 10, z / 10, g / 10, h / 10, a] for x, z, g, h, a in piers], reach=[v / 10 for v in reach])
    return json.dumps(b, ensure_ascii=False, separators=(',', ':'))
def write(decks, path):
    open(path, 'w').write('{"source":"OpenStreetMap contributors, swisstopo, written by tools/build_decks.py",\n"bridges":[\n' + ',\n'.join(map(bridge, decks)) + '\n]}\n')
write(out, A.out)
print(len(out), 'decks', round(total), 'm', posts, 'piers')
