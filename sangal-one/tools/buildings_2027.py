"""Reads the swissBUILDINGS3D CityGML tile and returns the buildings of an area as roof and wall polygons (LV95)."""
import zipfile, re, pickle, os
import xml.etree.ElementTree as ET

def tag(e): return e.tag.split('}')[-1]

def rings(surface):
    """Outer and inner rings of every polygon below a surface."""
    for poly in surface.iter():
        if tag(poly) != 'Polygon': continue
        out, holes = None, []
        for part in poly:
            for p in part.iter():
                if tag(p) == 'posList':
                    v = list(map(float, p.text.split()))
                    r = [tuple(v[i:i+3]) for i in range(0, len(v) - 3, 3)]  # last point repeats the first
                    if tag(part) == 'exterior': out = r
                    else: holes.append(r)
        if out: yield out, holes

def load(path, area, cache):
    if os.path.exists(cache): return pickle.load(open(cache, 'rb'))
    e0, e1, n0, n1 = area
    z = zipfile.ZipFile(path); name = next(n for n in z.namelist() if n.endswith('.gml'))
    found = []
    for _, el in ET.iterparse(z.open(name)):
        if tag(el) != 'Building': continue
        b = {'id': next((v for k, v in el.attrib.items() if k.endswith('id')), ''), 'kind': '', 'name': '', 'egid': '', 'roofs': [], 'walls': [], 'grounds': []}
        for s in el.iter():
            t = tag(s)
            if t == 'RoofSurface': b['roofs'] += rings(s)
            elif t == 'WallSurface': b['walls'] += rings(s)
            elif t == 'GroundSurface': b['grounds'] += rings(s)
            elif t.endswith('Attribute') and len(s):
                k = (s.get('name') or '').upper()
                if k == 'OBJEKTART': b['kind'] = s[0].text or ''
                elif 'NAME' in k: b['name'] = s[0].text or ''
                elif k == 'EGID': b['egid'] = s[0].text or ''
        pts = [p for o, _ in b['roofs'] for p in o]
        if pts:
            x = sum(p[0] for p in pts) / len(pts); y = sum(p[1] for p in pts) / len(pts)
            if e0 < x < e1 and n0 < y < n1: b['x'], b['y'] = x, y; found.append(b)
        el.clear()
    pickle.dump(found, open(cache, 'wb')); return found
