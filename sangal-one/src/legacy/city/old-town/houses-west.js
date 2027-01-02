// SANGAL ONE · Hausangaben für die westlichen Gassen: Multergasse, Neugasse, Hinterlauben, Schmiedgasse, Gallusstrasse, Gallusplatz, Webergasse, Bankgasse
// Zusätzlich: bogen [Anzahl, Farbe] = Rundbogen im Erdgeschoss, face [x,z] = Hauptseite, Nummern mit angehängter Ziffer = Teilhaus
import * as T from 'three';
import { HOUSES, formerHouses } from './houses.js';
import { colorNumber } from '../../../world/building-kit/wall-frame';
import { PI, atan2, cos, hypot, mesh, quad, sin, tex, tri } from '../../core/renderer.js';
import { content, measured } from '../../core/loaded-data.js';
import { motif, painted, placed, put, shopGlasses, signMat } from '../facades.js';

export let HOUSES_WEST;

/** Houses of a file with the schema oldTownHouses in the former format. Stone and axis may be missing there */
export function formerOldTownHouses({ houses }) {
  const complete = Object.fromEntries(
    Object.entries(houses).map(([id, { arches, ...house }]) => [id, { stone: '#000000', axis: 1, ...house }]),
  );
  const former = formerHouses({ houses: complete });
  for (const [id, house] of Object.entries(houses)) {
    const look = former[id];
    if (house.stone === undefined) delete look.stone;
    if (house.axis === undefined) delete look.axis;
    delete look.address;
    if (house.arches) look.bogen = [house.arches[0], colorNumber(house.arches[1])];
  }
  return former;
}
export function setup() {
  HOUSES_WEST = formerOldTownHouses(content.westLanes);
  Object.assign(HOUSES, HOUSES_WEST);
  {
    // Zusammengebaute Häuser an ihren Wänden trennen: [Gebäude, Wandmitte, Teilhaus]
    const near = (w, x, z) => hypot((w[0] + w[2]) / 2 - x, (w[1] + w[3]) / 2 - z),
      walls = measured.houses.flatMap((h) => h[6].map((w) => [w, h])),
      own = ([w, h]) => w[10] || h[0];
    const wall = (id, x, z) =>
      walls.filter((q) => own(q) == id).sort((a, b) => near(a[0], x, z) - near(b[0], x, z))[0];
    const assign = (w, id) => {
      let l = hypot(w[0] - w[2], w[1] - w[3]) || 1,
        dx = ((w[3] - w[1]) / l) * -0.05,
        dz = ((w[2] - w[0]) / l) * 0.05;
      w[0] += dx;
      w[2] += dx;
      w[1] += dz;
      w[3] += dz;
      w[10] = id;
    };
    for (let [id, to, ...at] of [
      ['404569203', '4045692032', [-98.5, 58.4]],
      ['131849443', '1318494432', [-80.5, 129.5], [-80.8, 135.1], [-84.9, 136.4], [-87.2, 136.2]],
      ['131849443', '1318494433', [-80.5, 124.2], [-80.2, 118.7]],
      ['242696315', '2426963152', [-92.9, 166]],
      ['242696312', '2426963152', [-91.5, 169]],
      ['242696315', '2426963162', [-101, 152.5]],
      ['242696316', '2426963162', [-102.9, 149.5]],
      ['242696294', '2426962942', [-85.8, 184.9], [-88.2, 180.8]],
      ['242696322', '2426963222', [-101.8, 200.8], [-106.7, 202.9], [-100.6, 193.8], [-108, 190.5]],
      ['309651708', '3096517082', [-76.4, 255.7], [-75.7, 259.2]],
      [
        '309651708',
        '3096517083',
        [-72.6, 264.4],
        [-62.5, 261.8],
        [-60.3, 256.7],
        [-68.7, 265.5],
        [-72.5, 260.7],
      ],
      ['242791355', '2427913552', [-98, 238.6]],
      ['242696308', '2426963082', [-90.6, 247.3], [-89.7, 249.7]],
      ['242696306', '2426963062', [-115.5, 217]],
      ['315435927', '3154359272', [-189, 139]],
      ['404569177', '4045691772', [-143.1, 41.7], [-140, 39]],
      ['404569184', '4045691842', [-174.9, -63], [-177.6, -58.3]],
      ['290512537', '2905125372', [-183.5, -46.5], [-179.2, -48.8]],
      ['290512540', '2905125402', [-188.1, -38.1]],
      ['290512536', '2905125362', [-192, -30.3], [-194.6, -22.8]],
      ['290512535', '2905125352', [-197, -16.8]],
    ])
      for (let [x, z] of at) {
        let q = wall(id, x, z);
        if (q && near(q[0], x, z) < 1.2) assign(q[0], to);
      }
    // Grabenseiten zählen als Strassenseiten
    for (let [w] of walls) if (/^(40456918|29051253|29051254)\d2$/.test(w[10] || '')) w[7] = 1;
    // Oberkante einer Wand aus den vermessenen Dreiecken, für Giebel
    const tris = new Map();
    {
      let s = measured.shapes,
        o = measured.roofs;
      for (let h of measured.houses) {
        tris.set(h, [o, h[5]]);
        o += h[5];
      }
    }
    const topOf = (w, h) => {
      let l = hypot(w[2] - w[0], w[3] - w[1]),
        ux = (w[2] - w[0]) / l,
        uz = (w[3] - w[1]) / l,
        s = measured.shapes,
        [o, n] = tris.get(h),
        T3 = [];
      for (let i = o; i < o + n; i++) {
        let p = [0, 3, 6].map((k) => {
          let q = i * 9 + k,
            X = s[q] / 50 - w[0],
            Z = s[q + 2] / 50 - w[1];
          return [X * ux + Z * uz - l / 2, s[q + 1] / 50, Math.abs(X * uz - Z * ux)];
        });
        if (p.every((a) => a[2] < 0.35)) T3.push(p);
      }
      return (m) => {
        let y = 0;
        for (let p of T3)
          for (let i = 0; i < 3; i++) {
            let a = p[i],
              b = p[(i + 1) % 3];
            if ((a[0] - m) * (b[0] - m) <= 0 && Math.abs(a[0] - b[0]) > 0.01)
              y = Math.max(y, a[1] + ((b[1] - a[1]) * (m - a[0])) / (b[0] - a[0]));
          }
        return y;
      };
    };
    const frameOf = (w) => {
      let l = hypot(w[0] - w[2], w[1] - w[3]),
        rot = atan2(w[1] - w[3], w[2] - w[0]);
      return {
        l,
        rot,
        b: w[4],
        H: w[5] - w[4],
        pt: (m, y, d = 0) => [
          (w[0] + w[2]) / 2 + m * cos(rot) + d * sin(rot),
          w[4] + y,
          (w[1] + w[3]) / 2 - m * sin(rot) + d * cos(rot),
        ],
      };
    };
    // Fassade knapp vor die vermessene Wand setzen, damit nichts durchscheint
    for (let [w, h] of walls) {
      let id = w[10] || h[0];
      if (!HOUSES_WEST[id] || (!w[7] && !w[8])) continue;
      let l = hypot(w[2] - w[0], w[3] - w[1]),
        ux = (w[2] - w[0]) / l,
        uz = (w[3] - w[1]) / l,
        s = measured.shapes,
        [o, n] = tris.get(h),
        D = -1;
      if (l < 1) continue;
      for (let i = o; i < o + n; i++) {
        let m0 = 1e9,
          m1 = -1e9,
          a = 1e9,
          b = -1e9,
          top = -1e9;
        for (let k = i * 9; k < i * 9 + 9; k += 3) {
          let X = s[k] / 50 - w[0],
            Z = s[k + 2] / 50 - w[1],
            m = X * ux + Z * uz,
            d = Z * ux - X * uz;
          m0 = Math.min(m0, m);
          m1 = Math.max(m1, m);
          a = Math.min(a, d);
          b = Math.max(b, d);
          top = Math.max(top, s[k + 1] / 50);
        }
        if (b - a < 0.3 && a > -0.3 && b < 0.95 && m1 > 0.5 && m0 < l - 0.5 && top > w[4] + 4)
          D = Math.max(D, b);
      }
      let q = Math.max(0, D + (w[10] && w[10] != h[0] ? 0.04 : 0));
      w[0] -= uz * q;
      w[2] -= uz * q;
      w[1] += ux * q;
      w[3] += ux * q;
    }
    // Fachwerk im Giebel und Rundbogen im Erdgeschoss
    for (let q of walls) {
      let [w, h] = q,
        o = HOUSES[own(q)];
      if (!o || !(o.bogen || o.kind == 'timber') || (!w[7] && !w[8])) continue;
      let { l, rot, H, pt } = frameOf(w),
        add = (k, m, y, d, a, b, c, col, tilt) => put(k, ...pt(m, y, d), rot, a, b, c, col, tilt);
      if (o.kind == 'timber' && w[6] - w[5] > 1.6 && l > 4) {
        let top = topOf(w, h),
          e = w[5] - w[4];
        for (let y = e + 1.5; y < w[6] - w[4] - 0.6; y += 1.5) {
          let a = null,
            b = null;
          for (let m = -l / 2; m <= l / 2; m += 0.15)
            if (top(m) - w[4] > y + 0.1) {
              a ??= m;
              b = m;
            }
          if (b - a > 0.6) add('part', (a + b) / 2, y, 0.1, b - a, 0.17, 0.1, o.beam);
        }
        for (let m = -l / 2 + 1; m < l / 2 - 0.5; m += l / Math.round(l / 1.25)) {
          let t = top(m) - w[4] - 0.15;
          if (t > e + 0.5) add('part', m, (e + t) / 2, 0.09, 0.15, t - e, 0.08, o.beam);
        }
      }
      if (o.bogen && w[7] && !w[8] && l > 3) {
        let [n, c] = o.bogen,
          k = Math.min(n, Math.floor(l / 2)),
          s = l / k,
          gh = o.shop === false ? Math.min(3.5, H * 0.36) : Math.min(4.3, H * 0.4) - 0.95,
          a = Math.min(s * 0.62, gh * 0.56, 1.9);
        for (let i = 0; i < k; i++) {
          let m = (i + 0.5) * s - l / 2,
            y = gh * 0.46;
          add('arch', m, y, 0.3, a, (gh * 0.86) / 1.9, 1, 0xaab2b8);
          add('ring', m, y, 0.14, a * 1.02, (gh * 0.86) / 1.88, 1.4, c);
          add('part', m, y, 0.33, 0.06, gh * 0.8, 0.04, 0x4a4238);
          add('part', m, y + 0.2, 0.33, a * 0.96, 0.06, 0.04, 0x4a4238);
        }
      }
    }
    // Ecktürme: Körper, Fenster und Dach in einer gemeinsamen Form
    let P = [],
      N = [],
      K = [];
    const shape = (g, x, y, z, c) => {
      g = g.index ? g.toNonIndexed() : g;
      let p = g.attributes.position,
        n = g.attributes.normal,
        C3 = new T.Color(c);
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        K.push(C3.r, C3.g, C3.b);
      }
    };
    const ROOFS = {
      spitz: [
        [1.18, 0],
        [0.86, 0.13],
        [0.5, 0.42],
        [0.22, 0.74],
        [0.03, 1],
      ],
      zwiebel: [
        [1.15, 0],
        [0.98, 0.1],
        [0.97, 0.24],
        [0.78, 0.4],
        [0.42, 0.52],
        [0.16, 0.62],
        [0.1, 0.74],
        [0.02, 1],
      ],
      laterne: [
        [1.14, 0],
        [1.06, 0.12],
        [0.98, 0.26],
        [0.72, 0.38],
        [0.5, 0.42],
        [0.5, 0.6],
        [0.62, 0.62],
        [0.52, 0.74],
        [0.2, 0.82],
        [0.03, 0.86],
        [0.02, 1],
      ],
    };
    const tower = (
      [x, z],
      {
        R = 1.3,
        n = 20,
        lo,
        hi,
        body,
        trim,
        beam,
        sash = 0xffffff,
        roof = 'spitz',
        rc,
        rh,
        storeys = 2,
        out,
        w = 0.62,
        turn = 0,
      },
    ) => {
      let flat = (g) => (n < 13 ? ((g = g.toNonIndexed()), g.computeVertexNormals(), g) : g),
        cyl = (a, b, h, y, c) => {
          let g = new T.CylinderGeometry(a, b, h, n, 1);
          g.rotateY(turn);
          shape(flat(g), x, y, z, c);
        };
      cyl(R, R, hi - lo, (lo + hi) / 2, body);
      cyl(R * 1.07, R * 0.72, 0.55, lo - 0.27, trim);
      cyl(R * 0.72, R * 0.22, 0.7, lo - 0.9, trim);
      cyl(R * 1.1, R * 1.1, 0.22, hi, trim);
      let L = new T.LatheGeometry(
        ROOFS[roof].map(([a, b]) => new T.Vector2(a * R, b * rh)),
        n,
      );
      L.rotateY(turn);
      shape(flat(L), x, hi + 0.1, z, rc);
      shape(new T.SphereGeometry(0.13, 8, 6), x, hi + rh + 0.1, z, 0xcfa23a);
      shape(new T.CylinderGeometry(0.025, 0.025, 0.9, 5), x, hi + rh + 0.5, z, 0x3a3a36);
      let f = (hi - lo) / storeys,
        A = n < 13 ? n : 8,
        r = n < 13 ? R * cos(PI / n) : R;
      for (let i = 0; i < storeys; i++) {
        if (i) cyl(R * 1.05, R * 1.05, 0.14, lo + i * f, trim);
        for (let k = 0; k < A; k++) {
          let a = turn + ((k + 0.5) * 2 * PI) / A;
          if (sin(a) * out[0] + cos(a) * out[1] < 0.05) continue;
          let W = Math.min(w, 2 * r * sin(PI / A) * 0.72),
            y = lo + (i + 0.54) * f,
            q = [x + (r + 0.03) * sin(a), y, z + (r + 0.03) * cos(a), a, W, Math.min(1.45, f * 0.56), 1];
          put('pane', ...q);
          put('frame', ...q, trim);
          put('sash', ...q, sash);
          put('frameFar', ...q, trim);
        }
      }
      if (beam)
        for (let k = 0; k < n; k++) {
          let a = turn + (k * 2 * PI) / n;
          if (n < 13 && sin(a) * out[0] + cos(a) * out[1] > -0.2)
            put(
              'part',
              x + (R - 0.02) * sin(a),
              (lo + hi) / 2,
              z + (R - 0.02) * cos(a),
              a,
              0.14,
              hi - lo,
              0.1,
              beam,
            );
        }
    };
    const dir = (x, z) => {
      let l = hypot(x, z);
      return [x / l, z / l];
    };
    for (let c of [
      [-135.4, -28.2],
      [-130.3, -20.2],
    ])
      tower(c, {
        R: 1.45,
        lo: 4.4,
        hi: 17.6,
        body: 0xe6dfd0,
        trim: 0xa59f90,
        roof: 'spitz',
        rc: 0x84968a,
        rh: 3.8,
        storeys: 4,
        out: dir(-0.86, c[1] < -25 ? -0.5 : 0.5),
      }); // Hinterlauben 12
    tower([-86.3, 180.8], {
      R: 1.4,
      n: 12,
      lo: 8.5,
      hi: 13,
      body: 0xf1f0ee,
      trim: 0x9aa0aa,
      beam: 0x9aa0aa,
      rc: 0x74a590,
      rh: 4.2,
      storeys: 1,
      out: dir(0.8, -0.6),
      w: 0.5,
    }); // Gallusstrasse 26
    tower([-98.6, 199.2], {
      R: 1.55,
      n: 8,
      lo: 13.2,
      hi: 19.4,
      body: 0xe3e5e2,
      trim: 0xb0b6b4,
      beam: 0xb0b6b4,
      rc: 0x96685c,
      rh: 5,
      storeys: 2,
      out: dir(0.6, 0.8),
    }); // Gallusstrasse 28
    for (let c of [
      [-78.4, 133.7],
      [-83.2, 136.2],
    ])
      tower(c, {
        R: 1.3,
        n: 8,
        lo: 10.4,
        hi: 16.9,
        body: 0xe9e6d8,
        trim: 0x2c5f80,
        beam: 0x2c5f80,
        sash: 0xe3cf86,
        rc: 0x86ab96,
        rh: 3.4,
        storeys: 2,
        out: c[0] > -80 ? dir(0.95, 0.3) : dir(-0.4, 0.9),
      }); // Gallusstrasse 20
    tower([-112.5, 120.3], {
      R: 1.75,
      n: 8,
      lo: 7.4,
      hi: 17.2,
      body: 0xf0efeb,
      trim: 0x4d555a,
      beam: 0x4d555a,
      sash: 0x6a4a40,
      roof: 'zwiebel',
      rc: 0x5f666b,
      rh: 3.8,
      storeys: 3,
      out: dir(-0.95, -0.25),
    }); // Bankgasse 7
    tower([-95.7, 148.6], {
      R: 1.5,
      n: 8,
      lo: 8.4,
      hi: 18.4,
      body: 0xf1efe9,
      trim: 0xa9a89f,
      sash: 0xa59d84,
      roof: 'zwiebel',
      rc: 0x4f5458,
      rh: 3.8,
      storeys: 3,
      out: dir(-0.5, 0.86),
    }); // Bankgasse 9
    tower([-165, 58.5], {
      R: 3.1,
      n: 8,
      lo: 6.4,
      hi: 22.8,
      body: 0xc4ac90,
      trim: 0xb09678,
      roof: 'laterne',
      rc: 0x7fa48e,
      rh: 9.5,
      storeys: 4,
      out: dir(-0.5, 0.86),
      w: 1.1,
    }); // Haus zur Waage
    {
      let g = new T.LatheGeometry(
        ROOFS.zwiebel.map(([a, b]) => new T.Vector2(a * 2.5, b * 6)),
        12,
      );
      shape(g, -191.6, 28.7, 97.9, 0x4a5154);
    } // Multertor-Ecke
    const window2 = (pt, rot, m, y, w, h, d, stone = 0xa9a89f, sash = 0xa59d84) => {
      let q = [...pt(m, y, d), rot, w, h, 1];
      put('pane', ...q);
      put('frame', ...q, stone);
      put('sash', ...q, sash);
      put('frameFar', ...q, stone);
    };
    // Treppengiebel an der Bankgasse 9 mit Ziegelabdeckung und drei Vordächern
    {
      let w = wall('131849442', -91.8, 146.2)[0],
        { rot, pt } = frameOf(w),
        c = 1.3,
        L = 12,
        e = 12.2,
        add = (m, y, d, a, b, t, col) => put('part', ...pt(m + c, y, d), rot, a, b, t, col);
      for (let i = 0; i < 7; i++) {
        let W = L * (1 - i / 7) - 0.4,
          y = e + i;
        add(0, y + 0.5, 0.12, W, 1, 0.5, 0xf4f2ec);
        for (let s of [-1, 1]) add(s * (W / 2 - 0.42), y + 1.06, 0.2, 0.95, 0.16, 0.72, 0xb4583a);
      }
      for (let [y, a] of [
        [7.1, L],
        [e - 0.2, L],
        [e + 3, 6.4],
      ])
        for (let k = 0; k < 3; k++) add(0, y + 0.2 - k * 0.16, 0.45 + k * 0.28, a + 0.3, 0.17, 0.5, 0xb4583a);
      for (let j of [-1, 0, 1]) window2(pt, rot, j * 2.1 + c, e + 1.6, 1.1, 1.5, 0.14);
      window2(pt, rot, c, e + 4.6, 0.8, 1.1, 0.14);
    }
    // Zum Pelikan: goldener Vogel auf dem Erkerdach, zwei Tragfiguren
    {
      let w = wall('396666842', -72, 46)[0],
        { l, rot, H, pt } = frameOf(w),
        m = -0.02 * l,
        gh = Math.min(4.3, H * 0.4),
        n = Math.max(1, Math.round((H - gh) / 3.15)),
        fh = (H - gh - 0.35) / n,
        t = gh + fh * 2 + 0.8,
        G = 0xe0a92e,
        add = (k, a, y, d, ww, h, c, col, tilt) => put(k, ...pt(m + a, y, d), rot, ww, h, c, col, tilt);
      add('part', 0, t + 0.25, 0.55, 0.5, 0.14, 0.4, G);
      add('part', 0, t + 0.62, 0.55, 0.3, 0.62, 0.3, G);
      for (let s of [-1, 1])
        for (let i = 0; i < 3; i++)
          add('part', s * (0.34 + i * 0.16), t + 0.72 + i * 0.13, 0.5, 0.3, 0.5 - i * 0.07, 0.1, G, -s * 0.5);
      add('part', 0.05, t + 1.04, 0.62, 0.14, 0.34, 0.14, G);
      add('part', 0.14, t + 1.16, 0.74, 0.24, 0.08, 0.08, G);
      for (let s of [-1, 1]) {
        let a = s * 1.05,
          c = 0x737e86;
        add('part', a, gh - 0.25, 0.55, 0.34, 0.5, 0.5, c);
        add('part', a, gh - 0.75, 0.42, 0.3, 0.66, 0.36, c);
        add('part', a, gh - 0.33, 0.68, 0.2, 0.24, 0.22, 0x87929a);
        add('part', a + s * 0.16, gh - 0.42, 0.55, 0.12, 0.6, 0.14, c, s * 0.5);
        add('part', a, gh - 1.3, 0.3, 0.24, 0.6, 0.26, c);
        add('part', a, gh - 1.7, 0.24, 0.3, 0.24, 0.3, c);
      }
    }
    // Chocolaterie: Glasfront im niedrigen Anbau
    for (let [x, z] of [
      [-77, 126.1],
      [-77.6, 129.9],
      [-78.3, 131.5],
      [-78.5, 135.3],
    ]) {
      let q = wall('131849443', x, z);
      if (!q) continue;
      let w = q[0],
        { l, rot, H, pt } = frameOf(w),
        a = Math.max(1, Math.round(l / 1.7)),
        s = l / a;
      w[7] = 0;
      w[9] = '';
      quad(
        shopGlasses[2],
        pt(-l / 2, 0.35, 0.16),
        pt(l / 2, 0.35, 0.16),
        pt(l / 2, 2.55, 0.16),
        pt(-l / 2, 2.55, 0.16),
        l / 3,
        1,
      );
      for (let i = 0; i <= a; i++)
        put('part', ...pt(i * s - l / 2, 1.4, 0.2), rot, 0.09, 2.4, 0.12, 0x2f2b28);
      put('part', ...pt(0, 2.95, 0.3), rot, l + 0.1, 0.75, 0.6, 0xdcd8cc);
      put('part', ...pt(0, 0.2, 0.18), rot, l, 0.35, 0.14, 0x8a877e);
      if (l > 5) {
        let S2 = signMat('Chocolaterie Kölbener', '#dcd8cc', '#4a2a1a'),
          W = Math.min(4.4, l * 0.8);
        quad(
          S2,
          pt(-W / 2, 2.68, 0.62),
          pt(W / 2, 2.68, 0.62),
          pt(W / 2, 3.22, 0.62),
          pt(-W / 2, 3.22, 0.62),
          1,
          1,
        );
      }
    }
    // Eigene Motive für Erkerfelder
    const field = (name, bg, ink, draw) =>
      (motif[name + bg + ink] = placed(
        tex(256, 96, (g, f) => {
          f(0, 0, 256, 96, bg);
          draw(g, f, (X, Y, r, c) => {
            g.fillStyle = c;
            g.beginPath();
            g.arc(X, Y, r, 0, 7);
            g.fill();
          });
        }),
      ));
    field('pelikan', '#66717a', '#9aa5ac', (g, f, o) => {
      for (let j = 0; j < 3; j++) {
        let X = 46 + j * 82;
        f(X - 36, 10, 72, 76, '#4f5a62');
        f(X - 32, 14, 64, 68, '#7b868e');
        for (let i = 0; i < 16; i++) {
          let a = i * 2.4,
            r = i * 1.7;
          o(X + r * cos(a), 48 + r * sin(a), 6, i % 2 ? '#a9b3b9' : '#5c6770');
        }
        o(X, 46, 11, '#b9c2c7');
      }
      for (let X of [5, 87, 169, 251]) {
        f(X - 5, 8, 10, 80, '#a3adb3');
        o(X, 20, 8, '#c2cace');
      }
    });
    field('ananas', '#2c4a46', '#4f8a68', (g, f, o) => {
      for (let j = 0; j < 2; j++) {
        let X = 66 + j * 124;
        g.lineWidth = 5;
        g.strokeStyle = '#8a2a2c';
        g.strokeRect(X - 56, 8, 112, 80);
        for (let i = 0; i < 9; i++) {
          let a = i * 0.7;
          g.fillStyle = i % 2 ? '#5f9a72' : '#3f7a6a';
          g.beginPath();
          g.ellipse(X + 34 * cos(a), 48 + 24 * sin(a), 15, 7, a, 0, 7);
          g.fill();
        }
        for (let i = -2; i < 3; i++) {
          o(X + i * 13, 50 + (i % 2) * 9, 9, '#d9a33c');
          o(X + i * 13, 48 + (i % 2) * 9, 4, '#f0c76a');
        }
      }
    });
    field('rosette', '#eceae2', '#9c3a3a', (g, f, o) => {
      for (let X of [66, 190]) {
        g.strokeStyle = '#858a80';
        g.lineWidth = 5;
        g.strokeRect(X - 50, 10, 100, 76);
        g.strokeStyle = '#7d8a92';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(X, 48, 38, 26, 0, 0, 7);
        g.stroke();
        o(X, 48, 12, '#9c3a3a');
        o(X, 48, 5, '#e6c98a');
      }
    });
    field('schrift', '#d9cdb2', '#5a3a32', (g, f) => {
      g.strokeStyle = '#8c6a4c';
      g.lineWidth = 4;
      g.strokeRect(6, 8, 244, 80);
      g.fillStyle = '#4a3a30';
      g.font = 'italic bold 31px Georgia';
      g.textAlign = 'center';
      g.fillText('Zu den vier Winden', 128, 58, 226);
    });
    // Schriftzüge an den Hauswänden, alle auf einem Blatt
    const WORDS = [
      ['Wirtschaft zur Alten Post', '#2b2b2b'],
      ['Zur Wahrheit', '#5a3a34'],
      ['Zum Strauss', '#3b3b38'],
      ['GASTHOF SCHWANEN', '#4b2a30'],
      ['RESTAURANT KLOSTERHOF', '#5a2e36'],
      ['Buchhandlung zur Rose', '#85857f'],
      ['AM GALLUSPLATZ', '#f0d9c9'],
      ['GLORIA STAR', '#8b8d80'],
    ];
    const clear = (map) => {
      let m = new T.MeshStandardMaterial({ map, roughness: 0.9, transparent: true, alphaTest: 0.25 });
      m.userData.placed = true;
      return m;
    };
    const ink = clear(
      tex(1024, 512, (g) => {
        g.clearRect(0, 0, 1024, 512);
        g.textAlign = 'center';
        WORDS.forEach(([t, c], i) => {
          g.fillStyle = c;
          g.font = (t == t.toUpperCase() ? 'bold 44px ' : 'italic bold 50px ') + 'Georgia';
          g.fillText(t, 512, i * 64 + 48, 1000);
        });
      }),
    );
    const word = (i, id, x, z, m, y, W) => {
      let q = wall(id, x, z);
      if (!q) return;
      let { pt } = frameOf(q[0]),
        h = W / 16,
        v = 1 - i / 8,
        u = v - 1 / 8,
        A = pt(m - W / 2, y - h / 2, 0.1),
        B = pt(m + W / 2, y - h / 2, 0.1),
        D = pt(m + W / 2, y + h / 2, 0.1),
        E = pt(m - W / 2, y + h / 2, 0.1);
      tri(ink, A, B, D, [0, u, 1, u, 1, v]);
      tri(ink, A, D, E, [0, u, 1, v, 0, v]);
    };
    word(0, '396666848', -28, 38.5, 0, 3.05, 7);
    word(1, '242791355', -102, 232.8, -1, 7.2, 6);
    word(2, '2426963062', -115.5, 217, 0.6, 6.6, 6);
    word(3, '242696322', -112, 204.2, 0, 3.6, 9);
    word(4, '2426963162', -102.9, 149.5, 0, 7, 7);
    word(5, '131849436', -87.4, 107.7, 3, 3.9, 9);
    word(6, '242696312', -91.8, 176, 0, 3.8, 8);
    word(7, '242696294', -85.6, 195, 0, 3.6, 6);
    // Haus zum Greif: eigenes Wandbild mit Figuren in Erdfarben
    {
      let w = wall('242696315', -97, 159.2)[0],
        { l, H, pt } = frameOf(w),
        pic = clear(
          tex(512, 384, (g, f) => {
            g.clearRect(0, 0, 512, 384);
            g.fillStyle = '#dfa777';
            g.beginPath();
            g.moveTo(20, 60);
            g.bezierCurveTo(60, 0, 220, 10, 330, 20);
            g.bezierCurveTo(400, 30, 380, 110, 470, 120);
            g.bezierCurveTo(520, 180, 500, 340, 440, 350);
            g.bezierCurveTo(330, 390, 210, 370, 205, 290);
            g.bezierCurveTo(210, 200, 100, 200, 50, 150);
            g.fill();
            let blob = (x, y, a, b, r, c) => {
              g.fillStyle = c;
              g.beginPath();
              g.ellipse(x, y, a, b, r, 0, 7);
              g.fill();
            };
            for (let i = 0; i < 26; i++)
              blob(
                90 + ((i * 67) % 370),
                40 + ((i * 43) % 290),
                34,
                14,
                i,
                ['#e9c39a44', '#c9875a44', '#f0d9b844'][i % 3],
              );
            blob(80, 70, 46, 20, -0.5, '#efe6cf');
            blob(120, 100, 30, 13, -0.3, '#8d9a5c');
            blob(330, 70, 24, 40, 0.3, '#b9744a');
            blob(300, 120, 44, 18, 0.2, '#c98a6a');
            for (let [x, y, c, d] of [
              [232, 190, '#c9a24e', '#8a5a34'],
              [290, 220, '#5f8a7c', '#e3c9a8'],
              [330, 235, '#b5664a', '#7c4a34'],
              [400, 210, '#a8705a', '#d9b08a'],
              [440, 240, '#8c5a4a', '#c99a74'],
            ]) {
              blob(x, y + 30, 20, 58, 0.05, c);
              blob(x + 9, y + 40, 8, 46, 0.1, d);
              blob(x, y - 36, 11, 13, 0, '#e6bd98');
            }
            blob(360, 318, 86, 15, -0.05, '#e9c4a0');
            blob(282, 312, 13, 12, 0, '#d9a884');
            blob(330, 330, 70, 10, 0, '#f0e6d3');
            g.strokeStyle = '#8a5a3a';
            g.lineWidth = 4;
            for (let x of [420, 466]) {
              g.beginPath();
              g.moveTo(x, 140);
              g.lineTo(x - 8, 330);
              g.stroke();
            }
          }),
        );
      tri(
        pic,
        ...[
          [-0.04, 0.5],
          [0.46, 0.5],
          [0.46, 0.93],
        ].map(([a, y]) => pt(a * l, y * H, 0.075)),
        [0, 0, 1, 0, 1, 1],
      );
      tri(
        pic,
        ...[
          [-0.04, 0.5],
          [0.46, 0.93],
          [-0.04, 0.93],
        ].map(([a, y]) => pt(a * l, y * H, 0.075)),
        [0, 0, 1, 1, 0, 1],
      );
    }
    let g = new T.BufferGeometry();
    for (let [k, a] of [
      ['position', P],
      ['normal', N],
      ['color', K],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    let towers = mesh(g, painted);
    towers.receiveShadow = true;
    // Oberer Graben: diese Wände zeichnet graben.js von Hand
    measured.graben = {};
    for (let h of measured.houses) {
      let id = h[0],
        mine = (w) =>
          !w[10] &&
          ([
            '117856059',
            '117856083',
            '1344773920',
            '1344773919',
            '1344773918',
            '1285',
            '1066',
            '117856053',
          ].includes(id) ||
            (id == '290512538' && w[0] < -198));
      for (let w of h[6]) if (mine(w)) (measured.graben[id] ||= []).push(w);
      h[6] = h[6].filter((w) => !mine(w));
    }
  }
}
