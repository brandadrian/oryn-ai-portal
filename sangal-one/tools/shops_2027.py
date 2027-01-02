"""Addresses and shop names per OSM house for the old town (public/data/2027/houses.json). Source: OpenStreetMap via Overpass."""
import json, math, os, urllib.request, urllib.parse
RAW = 'material/2027/osm_shops.json'
T = json.load(open('tools/lv95_to_game.json')); C, M = T['centre'], T['matrix']
if not os.path.exists(RAW):
    box = '(47.4205,9.3725,47.4285,9.3810)'
    q = f'[out:json][timeout:90];(way["building"]{box};nwr["shop"]{box};nwr["amenity"~"restaurant|cafe|bar|pub|fast_food|pharmacy|bank"]{box};);out tags center;'
    r = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': q}).encode(), {'User-Agent': 'sangal-one-data-preparation'})
    open(RAW, 'wb').write(urllib.request.urlopen(r).read())
items = json.load(open(RAW))['elements']

def game(lon, lat):
    a, b = (lat * 3600 - 169028.66) / 10000, (lon * 3600 - 26782.5) / 10000
    e = 2600072.37 + 211455.93 * b - 10938.51 * b * a - .36 * b * a * a - 44.54 * b ** 3
    n = 1200147.07 + 308807.95 * a + 3745.25 * b * b + 76.63 * a * a - 194.56 * b * b * a + 119.79 * a ** 3
    e, n = e - C[0], n - C[1]
    return e * M[0][0] + n * M[0][1] + M[0][2], e * M[1][0] + n * M[1][1] + M[1][2]
polys = {str(b[0]): b[1] for b in json.load(open('public/data/2027/old-town.json'))['buildings_roads'] if b[2]}
def distance(x, z, p):
    inside, best = False, 99
    for (a, b), (u, v) in zip(p, p[1:] + p[:1]):
        if (b > z) != (v > z) and x < (u - a) * (z - b) / (v - b) + a: inside = not inside
        l = (u - a) ** 2 + (v - b) ** 2 or 1; t = max(0, min(1, ((x - a) * (u - a) + (z - b) * (v - b)) / l))
        best = min(best, math.hypot(a + (u - a) * t - x, b + (v - b) * t - z))
    return 0 if inside else best
# what the shop window shows: 0 shelves, 1 clothes, 2 bakery and cafe, 3 restaurant and bar, 4 small fine goods, 5 salon and office
WINDOW = {1: 'clothes tailor second_hand fabric bed sports outdoor sewing department_store', 2: 'bakery pastry cafe confectionery chocolate coffee deli cheese butcher tea', 3: 'restaurant bar pub fast_food',
    4: 'jewelry optician shoes watches cosmetics perfumery gift antiques fashion_accessories knives gold_buyer hearing_aids photo mobile_phone', 5: 'hairdresser beauty bank travel_agency tattoo estate_agent copyshop wigs telecommunication'}
window = {k: n for n, v in WINDOW.items() for k in v.split()}
houses, address, kinds = {}, {}, {}
for e in items:
    t = e['tags']; i = str(e['id'])
    if t.get('building') and i in polys:
        h = houses.setdefault(i, {'n': '', 's': []})
        if t.get('addr:street') and t.get('addr:housenumber'): h['n'] = t['addr:street'] + ' ' + t['addr:housenumber']; address[h['n']] = i
SKIP = {'parking', 'vending_machine', 'place_of_worship', 'police', 'school', 'library', 'townhall', 'community_centre', 'vacant', 'massage', 'atm'}
for e in items:
    t = e['tags']; kind = t.get('shop') or t.get('amenity')
    if not kind or kind in SKIP or not t.get('name') or len(t['name']) > 34 or t.get('layer', '0').startswith('-'): continue
    i = address.get(f"{t.get('addr:street')} {t.get('addr:housenumber')}")
    if not i:
        p = e if 'lat' in e else e['center']; x, z = game(p['lon'], p['lat'])
        d, i = min((distance(x, z, q), k) for k, q in polys.items())
        if d > 4: continue
    s = houses.setdefault(i, {'n': '', 's': []})['s']
    if t['name'] not in s: s.append(t['name'])
    kinds[t['name']] = window.get(kind, 0)
out = {i: [h['n'], *h['s'][:4]] for i, h in houses.items() if h['n'] or h['s']}
used = {n for h in out.values() for n in h[1:]}
out['kinds'] = {n: k for n, k in kinds.items() if n in used}
json.dump(out, open('public/data/2027/houses.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out) - 1, 'houses', len(used), 'shops')
