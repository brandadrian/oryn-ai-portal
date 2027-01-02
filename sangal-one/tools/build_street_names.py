#!/usr/bin/env python3
"""Writes the name plates of the old town into content/2027/signs.json.

One plate where two streets of different names meet, a few steps into each. Source: the ways of
public/data/2027/old-town.json (OpenStreetMap). Entries with "auto" are written anew, the others are kept.
The districts need no entries: the game works their plates out from the tiles (domain/city/street-plates.ts).
"""
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SIGNS = ROOT / 'src/content/2027/signs.json'
TOWN = ROOT / 'public/data/2027/old-town.json'
# domain/city/old-town-area.ts
WEST, EAST, NORTH, SOUTH = -345, 225, -415, 254
INTO_STREET, APART = 7.0, 40.0
WITHOUT = {'corridor', 'elevator'}


def walk(way, start, step):
    left, at, i = INTO_STREET, None, start
    while 0 <= i + step < len(way) and left > 0:
        (x, z), (to_x, to_z) = way[i], way[i + step]
        length = math.hypot(to_x - x, to_z - z)
        i += step
        if not length:
            continue
        part = min(left, length)
        at = (x + (to_x - x) / length * part, z + (to_z - z) / length * part)
        left -= part
    return at


def main():
    entries = json.loads(TOWN.read_text())['buildings_roads']
    ways = [(e[4], [tuple(p) for p in e[1]]) for e in entries if isinstance(e[3], str) and e[4] and e[3] not in WITHOUT]
    names = {}
    for name, way in ways:
        for point in way:
            names.setdefault(point, set()).add(name)
    content = json.loads(SIGNS.read_text())
    plates = [p for p in content['plates'] if not p.get('auto')]
    for name, way in sorted(ways):
        for i, point in enumerate(way):
            if len(names[point]) < 2:
                continue
            at = walk(way, i, 1) or walk(way, i, -1)
            if not at or not (WEST <= at[0] <= EAST and NORTH <= at[1] <= SOUTH):
                continue
            if any(p['text'] == name and math.dist(p['at'], at) < APART for p in plates):
                continue
            plates.append({'at': [round(at[0], 1), round(at[1], 1)], 'text': name, 'auto': True})
    content['plates'] = plates
    SIGNS.write_text(json.dumps(content, ensure_ascii=False, indent=2) + '\n')
    print(len(plates), 'plates,', len({p['text'] for p in plates}), 'names')


if __name__ == '__main__':
    main()
