// SANGAL ONE · Rand der Innenstadt: Hotel Einstein mit Kongresshaus, Neubau der Kantonsschule am Burggraben
import * as T from 'three';
import { game } from '../../core/state.js';
import { placed } from '../facades.js';
import { PI, cos, sin, tex } from '../../core/renderer.js';
import { QUARTER_HOUSES, landmark } from '../district-build.js';
import { Werk, wandRahmen } from '../old-town/oldtown-details.js';
import { collisions } from '../trees.js';

export function setup() {
  {
    const schrift = (t, c, font, w = 1024) => {
      let m = placed(
        tex(w, 128, (g) => {
          g.clearRect(0, 0, w, 128);
          g.fillStyle = c;
          g.font = font;
          g.textAlign = 'center';
          g.fillText(t, w / 2, 92, w - 16);
        }),
      );
      m.alphaTest = 0.4;
      return m;
    };
    const wandVon = (t, h) =>
      h.p.map((w) => [
        w[0] / 100 + t.cx,
        w[1] / 100 + t.cz,
        w[2] / 100 + t.cx,
        w[3] / 100 + t.cz,
        w[4] / 100,
        w[5] / 100,
        w[6] / 100,
        w[7],
      ]);
    QUARTER_HOUSES['131850216'] = {
      wall: 0xe4e9ee,
      stone: 0xf4f5f4,
      axis: 3.5,
      w: 1.35,
      h: 1.7,
      floors: 5,
      own: true,
      kind: 'city',
      shop: false,
      shops: null,
      shutter: null,
      hood: true,
    };
    QUARTER_HOUSES['145470764'] = {
      wall: 0xeef0ef,
      roof: 0x8d9194,
      axis: 2.7,
      w: 2.1,
      h: 2.5,
      floors: 5,
      kind: 'plain',
      shop: false,
      shops: null,
      shutter: null,
      stone: 0xf4f5f4,
    };
    QUARTER_HOUSES['33121720'] = {
      wall: 0x53585b,
      roof: 0x8d8f8c,
      axis: 2.4,
      w: 1.9,
      h: 1.9,
      floors: 5,
      kind: 'plain',
      shop: false,
      shops: null,
      shutter: null,
      stone: 0x3c4043,
    };
    // Hotel Einstein: Vordach auf weissen Stützen, Halbrund im Giebel, rote Geranien
    const name = schrift('EINSTEIN ST. GALLEN', '#6f7a80', 'bold 76px Arial'),
      giebel = schrift('EINSTEIN HOTEL', '#5d666b', 'bold 84px Arial');
    landmark('1,3', (t, group) => {
      let f = wandRahmen(-117.96, 334.98, -145.56, 342.47, 12.5, 29.3),
        w = new Werk(...f.pt(0, 0, 0), f.rot),
        g = -6.9;
      let s = new T.Shape(),
        a = new T.Shape();
      s.moveTo(-13.5, 0);
      s.lineTo(-13.5, -2.5);
      s.bezierCurveTo(-9, -6.5, 6, -7.5, 13.5, -3);
      s.lineTo(13.5, 0);
      w.put(
        new T.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }).rotateX(-PI / 2),
        0x66716c,
        0,
        4.2,
        0,
      );
      a.moveTo(-13.2, 0);
      a.lineTo(-13.2, -2.3);
      a.bezierCurveTo(-9, -6.2, 6, -7.2, 13.2, -2.8);
      a.lineTo(13.2, 0);
      w.put(
        new T.ExtrudeGeometry(a, { depth: 0.1, bevelEnabled: false }).rotateX(-PI / 2),
        0xf0efea,
        0,
        4.08,
        0,
      );
      for (let [m, d] of [
        [-11.5, 3.3],
        [-6.5, 5],
        [-0.5, 5.6],
        [5.5, 5.2],
        [11, 3.5],
      ]) {
        let [X, , Z] = f.pt(m, 0, d),
          y = game.ground(X, Z) - 12.5;
        w.put('stab', 0xf3f2ee, m, (y + 4.1) / 2, d, 0.34, 4.1 - y, 0.34);
        collisions.push([X, Z, 0.3]);
      }
      w.put('wuerfel', 0x8a8d8a, -0.5, 2, 0.1, 6, 3.4, 0.16);
      for (let i = 0; i < 5; i++) w.put('wuerfel', 0x4d575c, -2.9 + i * 1.2, 2, 0.2, 1, 3.1, 0.06);
      // Dachgesims und Giebelrand
      let hub = 32.8 - 12.5,
        tr = 28.9 - 12.5;
      for (let q of [-1, 1])
        w.put('wuerfel', 0xf3f2ee, g + q * 3.6, (hub + tr) / 2 + 0.1, 0.45, 8.5, 0.4, 0.8, 0, 0, -q * 0.51);
      w.put('wuerfel', 0xf3f2ee, 0, tr, 0.35, 28.4, 0.45, 0.7);
      w.put(new T.CircleGeometry(1.7, 20, 0, PI), 0xf3f2ee, g, tr + 0.75, 0.3).put(
        new T.CircleGeometry(1.42, 20, 0, PI),
        0x66747c,
        g,
        tr + 0.85,
        0.34,
      );
      for (let i = 1; i < 6; i++) {
        let b = (i * PI) / 6;
        w.glied([g, tr + 0.85, 0.37], [g + 1.42 * cos(b), tr + 0.85 + 1.42 * sin(b), 0.37], 0.035, 0xf3f2ee);
      }
      // Flaggen auf dem Vordach
      [0xd2322d, 0x3f7f4a, 0x2f4f8f].forEach((c, i) => {
        let m = 9 + i * 1.3;
        w.glied([m, 4.5, 3], [m, 8.2, 3.4], 0.03, 0xd9dadb).put(
          'wuerfel',
          c,
          m + 0.35,
          7.3,
          3.35,
          0.7,
          1.3,
          0.03,
        );
      });
      w.fertig(group);
      f.flaeche(name, -7.5, 7.5, 4.75, 5.75, 5.9);
      f.flaeche(giebel, g - 1.9, g + 1.9, tr + 2.5, tr + 2.95, 0.34);
      for (let i = 0; i < 8; i++)
        for (let j = 1; j < 5; j++) {
          let m = ((i + 0.5) * f.l) / 8 - f.l / 2;
          if (m < 2)
            f.add(
              'part',
              m,
              2.45 + j * 3.28 - 0.72,
              0.34,
              1.15,
              0.17,
              0.24,
              [0xb8323a, 0xc94a4a, 0xa52a34][(i + j) % 3],
            );
        }
    });
    // Kongresshaus: weisse Lisenen und Geschossbänder, runder Turm
    const kongress = schrift('EINSTEIN CONGRESS', '#5d666b', 'bold 84px Arial');
    landmark('0,3', (t, group) => {
      let h = t.houses.find((h) => h.id == 145470764);
      if (!h) return;
      for (let [x, z, u, v, b, e, r, s] of wandVon(t, h)) {
        let f = wandRahmen(x, z, u, v, b, e),
          { l, H, add } = f;
        if (s & 2 || H < 9 || l < 1) continue;
        let n = Math.max(1, Math.round(l / 2.7));
        for (let i = 0; i <= n; i++) add('part', (i * l) / n - l / 2, H / 2, 0.3, 0.28, H, 0.4, 0xf4f5f4);
        for (let k = 1; k < 5; k++) add('part', 0, (k * H) / 5, 0.26, l + 0.1, 0.45, 0.36, 0xe6e8e7);
        add('part', 0, H, 0.5, l + 0.3, 0.5, 0.7, 0xf4f5f4);
        add('part', 0, 1.2, 0.05, l, 2.6, 0.1, 0x50585c);
        if (Math.abs(l - 11) < 0.1) f.flaeche(kongress, -4, 4, 4.3, 5.1, 0.5);
      }
    });
    // Kantonsschule, Neubau: Schieferplatten, helle Betonbänder, orange Wände im offenen Erdgeschoss
    landmark('3,1', (t, group) => {
      let h = t.houses.find((h) => h.id == 33121720);
      if (!h) return;
      for (let [x, z, u, v, b, e, r, s] of wandVon(t, h)) {
        let f = wandRahmen(x, z, u, v, b, e),
          { l, H, add } = f;
        if (s & 2 || l < 1) continue;
        for (let k = 1; k <= 5; k++) add('part', 0, (k * H) / 5 - 0.1, 0.16, l + 0.1, 0.42, 0.24, 0xb9b7b0);
        let n = Math.round(l / 4.8);
        for (let i = 0; i < n; i++)
          add(
            'part',
            ((i + 0.5) * l) / n - l / 2,
            1.7,
            0.12,
            (l / n) * 0.55,
            3.2,
            0.16,
            i % 3 == 1 ? 0xc9662e : 0x8f9496,
          );
        for (let i = 0; i <= n; i++) add('part', (i * l) / n - l / 2, 1.8, 0.35, 0.4, 3.6, 0.4, 0xb9b7b0);
      }
    });
  }
}
