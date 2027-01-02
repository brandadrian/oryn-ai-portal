"""Fills in `via` of every board in src/content/2027/signs.json: the point about 30 m along the shortest way
from the post to the destination. The arrow in the game points there.
Source: roads and paths of OpenStreetMap (ODbL) as published by Overture Maps, theme transportation.
Needs pyarrow, fsspec and aiohttp.  Usage: python3 tools/build_signs.py [RELEASE]"""
import concurrent.futures as cf, heapq, json, math, os, re, struct, sys, urllib.request
import fsspec, pyarrow.parquet as pq

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src/content/2027/signs.json')
RELEASE = sys.argv[1] if len(sys.argv) > 1 else '2026-12-16.0'
BASE = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
BOX = (9.29, 47.40, 9.40, 47.44)  # west, south, east, north: all destinations and the ways to them
AHEAD_M = 30
NOT_WALKABLE = ('motorway', 'motorway_link', 'trunk')

T = json.load(open(os.path.join(ROOT, 'tools/lv95_to_game.json')))
def game(lon, lat):
    a, b = (lat * 3600 - 169028.66) / 10000, (lon * 3600 - 26782.5) / 10000
    p = (2600072.37 + 211455.93 * b - 10938.51 * b * a - .36 * b * a * a - 44.54 * b ** 3 - T['centre'][0],
         1200147.07 + 308807.95 * a + 3745.25 * b * b + 76.63 * a * a - 194.56 * b * b * a + 119.79 * a ** 3 - T['centre'][1])
    return (round(row[0] * p[0] + row[1] * p[1] + row[2], 1) for row in T['matrix'])

def points(wkb):
    order = '<' if wkb[0] == 1 else '>'
    count = struct.unpack(order + 'I', wkb[5:9])[0]
    return [tuple(game(*struct.unpack(order + 'dd', wkb[9 + 16 * i:25 + 16 * i]))) for i in range(count)]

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
            for row in file.read_row_group(g, columns=['geometry', 'bbox', 'subtype', 'class']).to_pylist():
                b = row['bbox']
                if row['subtype'] == 'road' and row['class'] not in NOT_WALKABLE and b['xmin'] <= BOX[2] and b['xmax'] >= BOX[0] and b['ymin'] <= BOX[3] and b['ymax'] >= BOX[1]:
                    found.append(points(row['geometry']))
    return found

def graph():
    listing = urllib.request.urlopen(f'{BASE}?list-type=2&prefix=release/{RELEASE}/theme=transportation/type=segment/').read().decode()
    with cf.ThreadPoolExecutor(8) as pool:
        lines = sum(pool.map(scan, re.findall(r'<Key>([^<]+)</Key>', listing)), [])
    edges = {}
    for line in lines:
        for a, b in zip(line, line[1:]):
            edges.setdefault(a, []).append((b, math.dist(a, b)))
            edges.setdefault(b, []).append((a, math.dist(a, b)))
    return edges

def main_net(edges):
    """The largest connected part, so that a post never starts on a way that leads nowhere"""
    seen, best = set(), []
    for start in edges:
        if start in seen:
            continue
        part, queue = [start], [start]
        seen.add(start)
        while queue:
            for node, _ in edges[queue.pop()]:
                if node not in seen:
                    seen.add(node)
                    part.append(node)
                    queue.append(node)
        best = max(best, part, key=len)
    return best

def way(edges, start, goal):
    done, queue, back = {start: 0}, [(0, start)], {}
    while queue:
        cost, node = heapq.heappop(queue)
        if node == goal:
            path = [node]
            while node != start:
                node = back[node]
                path.append(node)
            return path[::-1]
        for other, length in edges[node]:
            if cost + length < done.get(other, 1e12):
                done[other], back[other] = cost + length, node
                heapq.heappush(queue, (cost + length, other))
    raise SystemExit(f'no way from {start} to {goal}')

def main():
    content = json.load(open(OUT))
    edges = graph()
    nodes = main_net(edges)
    nearest = lambda spot: min(nodes, key=lambda n: math.dist(n, spot))
    for post in content['posts']:
        for board in post['boards']:
            path = way(edges, nearest(post['at']), nearest(content['destinations'][board['to']]))
            # a point AHEAD_M along the way, measured from the post itself
            board['via'] = list(next((p for p in path if math.dist(p, post['at']) >= AHEAD_M), path[-1]))
    with open(OUT, 'w') as f:
        json.dump(content, f, ensure_ascii=False, indent=2)
    for post in content['posts']:
        print(post['at'], [(b['to'], round(math.degrees(math.atan2(b['via'][0] - post['at'][0], post['at'][1] - b['via'][1]))) % 360) for b in post['boards']])

main()
