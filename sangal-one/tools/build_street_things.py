"""Writes the benches, litter bins, bollards, post boxes and stop signs of the whole city into
src/content/2027/street-things.json. Entries marked "game" were placed by hand and stay as they are.
Source: OpenStreetMap (ODbL) as published by Overture Maps, theme base/infrastructure.
Needs pyarrow, fsspec and aiohttp.  Usage: python3 tools/build_street_things.py [RELEASE]"""
import concurrent.futures as cf, json, math, os, re, struct, sys, urllib.request
import fsspec, pyarrow.parquet as pq

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src/content/2027/street-things.json')
RELEASE = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
BASE = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
BOX = (9.27, 47.38, 9.44, 47.46)  # west, south, east, north, wider than the game
KINDS = {'bench': 'bench', 'waste_basket': 'litter-bin', 'bollard': 'bollard', 'post_box': 'post-box', 'bus_stop': 'stop-sign'}
COMPASS = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split()

def read(path):
    with open(os.path.join(ROOT, path)) as f:
        return json.load(f)

T = read('tools/lv95_to_game.json')
def game(lon, lat):
    a, b = (lat * 3600 - 169028.66) / 10000, (lon * 3600 - 26782.5) / 10000
    p = (2600072.37 + 211455.93 * b - 10938.51 * b * a - .36 * b * a * a - 44.54 * b ** 3 - T['centre'][0],
         1200147.07 + 308807.95 * a + 3745.25 * b * b + 76.63 * a * a - 194.56 * b * b * a + 119.79 * a ** 3 - T['centre'][1])
    return [round(row[0] * p[0] + row[1] * p[1] + row[2], 1) for row in T['matrix']]

def scan(key):
    found = []
    with fsspec.filesystem('https', client_kwargs={'trust_env': True}).open(BASE + key, block_size=1 << 20) as f:
        file = pq.ParquetFile(f)
        md = file.metadata
        names = [md.row_group(0).column(i).path_in_schema for i in range(md.num_columns)]
        for g in range(md.num_row_groups):
            low = lambda n: md.row_group(g).column(names.index('bbox.' + n)).statistics
            if low('xmin').min > BOX[2] or low('xmax').max < BOX[0] or low('ymin').min > BOX[3] or low('ymax').max < BOX[1]:
                continue
            for row in file.read_row_group(g, columns=['bbox', 'class', 'names', 'source_tags']).to_pylist():
                b = row['bbox']
                if row['class'] in KINDS and b['xmin'] <= BOX[2] and b['xmax'] >= BOX[0] and b['ymin'] <= BOX[3] and b['ymax'] >= BOX[1]:
                    found.append(row)
    return found

def fetch():
    listing = urllib.request.urlopen(f'{BASE}?list-type=2&prefix=release/{RELEASE}/theme=base/type=infrastructure/').read().decode()
    keys = re.findall(r'<Key>([^<]+)</Key>', listing)
    with cf.ThreadPoolExecutor(8) as pool:
        return sum(pool.map(scan, keys), [])

def near(a, b, reach):
    return math.hypot(a[0] - b[0], a[1] - b[1]) < reach

def facing(bearing):
    """Turn of the game (0 is south, a quarter turn east) from a compass direction"""
    if bearing is None:
        return None
    degrees = COMPASS.index(bearing) * 22.5 if bearing in COMPASS else float(bearing) if re.fullmatch(r'-?\d+(\.\d+)?', bearing) else None
    return None if degrees is None else round(math.pi - math.radians(degrees), 2)

def taken():
    """Places and areas where the game already draws its own furniture"""
    spots, boxes = [], [(-549, -371, 212, 369), (-345, -231, 190, 348), (-868, -392, -20, 336),
                        (-199, -34, -40, 92), (-345, -167, -345, -146), (-345, -163, -168, 20)]
    for name in ('old-town-furniture', 'university', 'graben'):
        spots += [((b[0], b[1]), 3) for b in read(f'src/content/2027/{name}.json')['benches']]
    spots += [((b['x'], b['z']), 3) for b in read('src/content/2027/landmarks.json')['benches']]
    compass = read('src/content/2027/old-town-landmarks.json')['bearSquare']
    spots.append(((compass['compassRose']['x'], compass['compassRose']['z']), 12))
    spots.append(((404, 936), 30))  # church square in the south
    return spots, boxes

def road_turn(at, buses):
    """Direction of the bus road beside a stop, so that the board stands across the pavement"""
    best = (1e9, 0.0)
    for line in buses['lines']:
        path = line['path']
        x, z = path[0], path[1]
        for i in range(2, len(path), 2):
            dx, dz = path[i], path[i + 1]
            share = max(0, min(1, ((at[0] - x) * dx + (at[1] - z) * dz) / (dx * dx + dz * dz or 1)))
            gap = math.hypot(at[0] - x - dx * share, at[1] - z - dz * share)
            if gap < best[0]:
                best = (gap, round(math.atan2(dx, dz), 2))
            x, z = x + dx, z + dz
    return best[1]

def main():
    old = read('src/content/2027/street-things.json')['things']
    kept = [t for t in old if t['from'] == 'game']
    buses = read('src/content/2027/buses.json')
    area = read('public/data/2027/tiles/index.json')['area']
    spots, boxes = taken()
    things = list(kept)
    for row in sorted(fetch(), key=lambda r: (r['class'], r['bbox']['xmin'], r['bbox']['ymin'])):
        kind, b, tags = KINDS[row['class']], row['bbox'], dict(row['source_tags'] or [])
        at = game((b['xmin'] + b['xmax']) / 2, (b['ymin'] + b['ymax']) / 2)
        if not (area[0] < at[0] < area[1] and area[2] < at[1] < area[3]):
            continue
        if any(near(at, spot, reach) for spot, reach in spots) or any(w < at[0] < e and n < at[1] < s for w, e, n, s in boxes):
            continue
        thing = {'kind': kind, 'at': at, 'from': 'osm'}
        if kind == 'stop-sign':
            name = re.sub(r'^St\. ?Gallen, ?', '', (row['names'] or {}).get('primary') or '')
            stops = [i for i, s in enumerate(buses['stops']) if s['name'] == name and near(at, (s['x'], s['z']), 40)]
            lines = [l['ref'] for l in buses['lines'] if any(i in l['stops'] for i in stops)]
            if not lines or any(t['kind'] == kind and near(at, t['at'], 15 if t['from'] == 'game' else 4) for t in things):
                continue
            thing.update(turn=road_turn(at, buses), stop=name, lines=sorted(set(lines), key=lambda r: (len(r), r)))
        else:
            if any(near(at, t['at'], 3 if t['from'] == 'game' else .8) for t in things):
                continue
            turn = facing(tags.get('direction'))
            if turn is not None:
                thing['turn'] = turn
            if kind == 'bench':
                material = tags.get('material')
                thing['material'] = 'steel' if material in ('metal', 'steel') else 'wood'
                thing['backrest'] = tags.get('backrest') != 'no'
        things.append(thing)
    lines = ',\n'.join('    ' + json.dumps(t, ensure_ascii=False) for t in things)
    source = 'Places from OpenStreetMap (ODbL, through Overture Maps) by tools/build_street_things.py, entries marked game by hand'
    with open(OUT, 'w') as f:
        f.write('{\n  "source": %s,\n  "things": [\n%s\n  ]\n}\n' % (json.dumps(source), lines))
    count = {}
    for t in things:
        count[t['kind']] = count.get(t['kind'], 0) + 1
    print(count, os.path.getsize(OUT))

main()
