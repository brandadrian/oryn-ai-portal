"""Builds public/data/2027/search.json: named places, shops and streets for the search in the hotspot list.

Source: OpenStreetMap (Overpass API), ODbL. Format: [[name, kind, x, z], ...] in game coordinates. Usage: tools/build_search.py
"""
import json, os, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
AREA = '47.395,9.285,47.447,9.405'
KINDS = {
    'shop': {'': 'Laden', 'bakery': 'Bäckerei', 'butcher': 'Metzgerei', 'hairdresser': 'Coiffeur', 'supermarket': 'Supermarkt', 'clothes': 'Kleider',
             'kiosk': 'Kiosk', 'newsagent': 'Kiosk', 'books': 'Buchhandlung', 'mall': 'Einkaufszentrum', 'department_store': 'Warenhaus', 'chemist': 'Drogerie',
             'shoes': 'Schuhe', 'jewelry': 'Schmuck', 'optician': 'Optiker', 'bicycle': 'Velos', 'florist': 'Blumen', 'confectionery': 'Confiserie',
             'chocolate': 'Schokolade', 'furniture': 'Möbel', 'sports': 'Sport', 'toys': 'Spielwaren', 'convenience': 'Laden', 'beauty': 'Kosmetik'},
    'amenity': {'restaurant': 'Restaurant', 'cafe': 'Café', 'bar': 'Bar', 'pub': 'Pub', 'fast_food': 'Imbiss', 'nightclub': 'Club', 'cinema': 'Kino',
                'theatre': 'Theater', 'library': 'Bibliothek', 'hospital': 'Spital', 'school': 'Schule', 'university': 'Hochschule', 'college': 'Schule',
                'place_of_worship': 'Kirche', 'pharmacy': 'Apotheke', 'bank': 'Bank', 'post_office': 'Post', 'arts_centre': 'Kultur', 'events_venue': 'Kultur',
                'fountain': 'Brunnen', 'townhall': 'Amtshaus', 'police': 'Polizei', 'ice_cream': 'Glace', 'food_court': 'Imbiss', 'parking': 'Parkplatz'},
    'tourism': {'hotel': 'Hotel', 'hostel': 'Hostel', 'museum': 'Museum', 'attraction': 'Sehenswert', 'viewpoint': 'Aussicht', 'artwork': 'Kunst', 'gallery': 'Galerie'},
    'leisure': {'park': 'Park', 'sports_centre': 'Sport', 'stadium': 'Stadion', 'swimming_pool': 'Bad', 'fitness_centre': 'Fitness', 'garden': 'Garten', 'pitch': 'Sportplatz'},
    'railway': {'station': 'Bahnhof', 'halt': 'Haltestelle'},
    'highway': {'bus_stop': 'Bushaltestelle', '': 'Strasse'},
}
QUERY = f'''[out:json][timeout:120];(
nwr[name][shop]({AREA});nwr[name][amenity]({AREA});nwr[name][tourism]({AREA});nwr[name][leisure]({AREA});
nwr[name][railway~"^(station|halt)$"]({AREA});node[name][highway=bus_stop]({AREA});
way[name][highway][highway!~"bus_stop|platform|proposed|construction"]({AREA}););out center tags;'''


def fetch():
    request = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': QUERY}).encode(),
                                     {'User-Agent': 'sangal-research/0.1 (educational game research)'})
    return json.load(urllib.request.urlopen(request, timeout=180))['elements']


def main():
    t = json.load(open(HERE + '/lv95_to_game.json'))
    c, m = t['centre'], t['matrix']

    def game(lat, lon):
        p, q = (lat * 3600 - 169028.66) / 1e4, (lon * 3600 - 26782.5) / 1e4
        e = 2600072.37 + 211455.93 * q - 10938.51 * q * p - .36 * q * p * p - 44.54 * q ** 3 - c[0]
        n = 1200147.07 + 308807.95 * p + 3745.25 * q * q + 76.63 * p * p - 194.56 * q * q * p + 119.79 * p ** 3 - c[1]
        return [round(r[0] * e + r[1] * n + r[2]) for r in m]

    groups = {}
    for e in fetch():
        tags, at = e['tags'], e.get('center', e)
        key = next((k for k in KINDS if k in tags), None)
        kind = key and KINDS[key].get(tags[key], KINDS[key].get(''))
        if not kind:
            continue
        x, z = game(at['lat'], at['lon'])
        groups.setdefault((tags['name'].strip(), kind), []).append((x, z))
    rows = []
    for (name, kind), points in groups.items():
        # Streets and stops appear once, at the piece closest to their middle. Branches of a shop stay apart
        if kind in ('Strasse', 'Bushaltestelle', 'Park', 'Parkplatz'):
            cx, cz = (sum(p[i] for p in points) / len(points) for i in (0, 1))
            points = [min(points, key=lambda p: (p[0] - cx) ** 2 + (p[1] - cz) ** 2)]
        for p in points:
            if not any(r[0] == name and r[1] == kind and abs(r[2] - p[0]) + abs(r[3] - p[1]) < 60 for r in rows):
                rows.append([name, kind, *p])
    rows.sort(key=lambda r: (r[0].lower(), r[1]))
    with open(HERE + '/../public/data/2027/search.json', 'w') as f:
        json.dump(rows, f, ensure_ascii=False, separators=(',', ':'))
    print(len(rows), 'places')


main()
