"""Finds the transform from LV95 to game coordinates by comparing OSM buildings in city.json with their position in LV95."""
import json, urllib.request, numpy as np, time
UA = {'User-Agent': 'sangal-research/0.1 (educational game research)'}
def get(u):
    for k in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
        except Exception as e: print('retry', e); time.sleep(3 * (k + 1))
city = json.load(open('public/data/2027/old-town.json'))['buildings_roads']
byid = {str(b[0]): b[1] for b in city if b[2]}
ids = ['310560133', '99877754', '404569239', '311107303', '309961308', '310025500', '729386769', '396666851']
src, dst = [], []
for i in ids:
    d = get(f'https://api.openstreetmap.org/api/0.6/way/{i}/full.json')
    if not d: continue
    n = {e['id']: (e['lon'], e['lat']) for e in d['elements'] if e['type'] == 'node'}
    w = next(e for e in d['elements'] if e['type'] == 'way')['nodes']
    if len(w) != len(byid[i]): print(i, 'changed', len(w), len(byid[i])); continue
    for (lon, lat), q in list(zip([n[k] for k in w], byid[i]))[:4]:
        r = get(f'https://geodesy.geo.admin.ch/reframe/wgs84tolv95?easting={lon}&northing={lat}&format=json')
        src.append((float(r['easting']), float(r['northing']))); dst.append(q)
src, dst = np.array(src), np.array(dst); c = np.array([2746245., 1254439.])
X = np.linalg.lstsq(np.c_[src - c, np.ones(len(src))], dst, rcond=None)[0].T
err = np.abs((src - c) @ X[:, :2].T + X[:, 2] - dst)
print('centre', c.tolist(), 'matrix', X.tolist(), 'max error', err.max())
json.dump({'centre': c.tolist(), 'matrix': X.tolist()}, open('tools/lv95_to_game.json', 'w'))
