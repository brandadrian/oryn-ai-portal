// SANGAL ONE · Kirchen ausserhalb der Altstadt: St. Leonhard, Linsebühl, St. Otmar, Christuskirche
// Adapter: the churches are drawn in world/places/churches/, their content is in content/2027/churches.json
// placeRoof stays for places.js until that is converted too
import { hypot } from '../../core/renderer.js';
import { content } from '../../core/loaded-data.js';
import { setUpChurches } from '../../../world/places/churches/churches';
import { placeTools } from '../place-tools.js';
import { placeDistricts } from '../place-districts.js';

export const placeRoof = (t, id, B, waehle) => {
  let at = 0,
    s = t.shapes;
  for (let h of t.houses) {
    if (h.id != id && h != id) {
      at += h.r;
      continue;
    }
    for (let i = at * 9; i < (at + h.r) * 9; i += 9) {
      let p = [0, 3, 6].map((k) => [t.cx + s[i + k] / 50, s[i + k + 1] / 50, t.cz + s[i + k + 2] / 50]),
        e = p[1].map((v, k) => v - p[0][k]),
        f = p[2].map((v, k) => v - p[0][k]),
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        l = hypot(...n);
      if (l < 1e-3) continue;
      n = n.map((v) => (v / l) * (n[1] < 0 ? -1 : 1));
      let m = hypot(n[0], n[2]),
        y = (p[0][1] + p[1][1] + p[2][1]) / 3,
        c = waehle(n, y, (p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][2] + p[1][2] + p[2][2]) / 3);
      if (!c) continue;
      let ux = m > 0.02 ? -n[2] / m : 1,
        uz = m > 0.02 ? n[0] / m : 0,
        S = c[2] || 2.4,
        uv = (q) => [
          (q[0] * ux + q[2] * uz) / S,
          (m < 0.2 ? q[0] * uz - q[2] * ux : q[1] / Math.max(m, 0.3)) / S,
        ];
      p = p.map((q) => q.map((v, k) => v + n[k] * 0.07));
      B.tri(c[0], c[1], ...p, ...p.map(uv));
    }
    return;
  }
};
export function setup() {
  setUpChurches(placeTools(), placeDistricts(), content.churches);
}
