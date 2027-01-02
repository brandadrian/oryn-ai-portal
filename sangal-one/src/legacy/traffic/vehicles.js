// SANGAL ONE · Fahrzeuge: Typen, Modelle, Ein- und Aussteigen, Fahrverhalten
// Masse in Metern; acc/top Beschleunigung und Tempo, turn Lenkrate, bite wie früh die Lenkung greift, grip Seitenhalt
import * as T from 'three';
import { game } from '../core/state.js';
import { C, PI, S, atan2, cos, cube, hypot, sin, tex } from '../core/renderer.js';
import { car, shadow } from '../people/people.js';
import { fitBus, foldBellows, pullTails } from './bus-rides.js';
import { sameHeight, sameLevel, trackVehicle, wheelHeight } from '../city/decks.js';
import { districts } from '../city/districts.js';
import { gapAt, releaseTraffic, trafficStep } from './traffic.js';
import { hit, solid } from '../people/player.js';
import { collisions } from '../city/trees.js';
import { key } from '../ui/input.js';
import { clearPeople } from '../people/reactions.js';
import { sfxBump, sfxDoor } from '../audio/sound.js';
import { rentalScooters } from './scooters.js';

export let paintwork, WHEEL, BUS_LOOKS, carCount, rideMsgEnd, ownCar, sayBox, groundHeight;
export const VEHICLES = {
  eigen: {
    name: 'Dein Wagen',
    len: 4.3,
    wid: 1.84,
    hgt: 1.52,
    wb: 2.7,
    acc: 10,
    top: 20,
    turn: 1.52,
    bite: 0.4,
    quick: 7,
    grip: 6.5,
    brake: 10,
    cam: 6,
    tone: 1,
    bit: 1,
  },
  klein: {
    name: 'Kleinwagen',
    len: 3.6,
    wid: 1.66,
    hgt: 1.52,
    wb: 2.3,
    acc: 12.5,
    top: 22,
    turn: 1.75,
    bite: 0.45,
    quick: 9,
    grip: 7.5,
    brake: 11,
    cam: 5.4,
    tone: 1.25,
    bit: 1,
  },
  van: {
    name: 'Lieferwagen',
    len: 5.4,
    wid: 2,
    hgt: 2.45,
    wb: 3.3,
    acc: 5.8,
    top: 16,
    turn: 1.15,
    bite: 0.3,
    quick: 4.5,
    grip: 5,
    brake: 7,
    cam: 7.6,
    tone: 0.72,
    bit: 2,
  },
  bus: {
    name: 'Stadtbus',
    len: 12,
    wid: 2.5,
    hgt: 3.15,
    wb: 5.9,
    acc: 3,
    top: 12.5,
    turn: 0.66,
    bite: 0.24,
    quick: 2.4,
    grip: 6,
    brake: 4.5,
    cam: 13.5,
    tone: 0.46,
    bit: 4,
  },
};
export const PLATES = 30;
export function bodywork(number = 0) {
  let pos = [],
    col = [],
    uv = [],
    c = new T.Color(),
    m = new T.Matrix4(),
    w = new T.Vector3();
  let face = (color, ...q) => {
    c.set(color);
    for (let i = 2; i < q.length; i++)
      for (let p of [q[0], q[i - 1], q[i]]) {
        pos.push(...p);
        col.push(c.r, c.g, c.b);
        uv.push(0.5, 0.02);
      }
  };
  let add = (geo, color, x, y, z, sx, sy, sz, rx = 0, rz = 0) => {
    let g = geo.index ? geo.toNonIndexed() : geo,
      p = g.attributes.position;
    c.set(color);
    m.compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)),
      new T.Vector3(sx, sy, sz),
    );
    for (let i = 0; i < p.count; i++) {
      w.fromBufferAttribute(p, i).applyMatrix4(m);
      pos.push(w.x, w.y, w.z);
      col.push(c.r, c.g, c.b);
      uv.push(0.5, 0.02);
    }
  };
  return {
    // Profil [z,y,halbe Breite] über die Wagenbreite ziehen
    hull(color, pts, edge = color) {
      for (let t of T.ShapeUtils.triangulateShape(
        pts.map(([z, y]) => new T.Vector2(z, y)),
        [],
      ))
        for (let s of [-1, 1]) face(color, ...t.map((i) => [s * pts[i][2], pts[i][1], pts[i][0]]));
      pts.forEach(([z, y, h], i) => {
        let [Z, Y, H] = pts[(i + 1) % pts.length];
        face(edge, [-h, y, z], [h, y, z], [H, Y, Z], [-H, Y, Z]);
      });
    },
    // Fläche auf beiden Seiten (Fenster, Streifen): Ecken [z,y,x]
    side(color, pts, only = 0) {
      for (let s of only ? [only] : [-1, 1]) face(color, ...pts.map(([z, y, h]) => [s * h, y, z]));
    },
    flat(color, ...q) {
      face(color, ...q);
    },
    block(color, x, y, z, a, b, d, rx = 0) {
      add(cube, color, x, y, z, a, b, d, rx);
    },
    pair(color, x, y, z, a, b, d, rx = 0) {
      for (let s of [-1, 1]) add(cube, color, s * x, y, z, a, b, d, rx);
    },
    // Kontrollschild, Mitte bei (0,y,z): hinten breit, vorne schmal
    plate(y, z, back) {
      let h = 0.055,
        w = back ? 0.25 : 0.2,
        i = number % PLATES,
        u = (i % 2) * 0.5 + (back ? 0.002 : 0.288),
        e = u + (back ? 0.28 : 0.207),
        o = 1 - (i >> 1) / 16 - 0.002,
        m = o - 0.0595,
        q = [
          [-w, y - h],
          [w, y - h],
          [w, y + h],
          [-w, y + h],
        ].map(([x, y]) => [back ? x : -x, y, z + (back ? 0.012 : -0.012)]);
      add(cube, 0x1a1c1e, 0, y, z, w * 2 + 0.03, h * 2 + 0.03, 0.02);
      face(0xffffff, ...q);
      uv.splice(-12, 12, u, m, e, m, e, o, u, m, e, o, u, o);
    },
    wheels(hw, r, zs, w = 0.22) {
      for (let s of [-1, 1])
        for (let z of zs) {
          add(WHEEL, 0x0c0d0e, s * (hw - 0.09), r + 0.03, z, r * 2.34, 0.2, r * 2.34, 0, PI / 2);
          add(WHEEL, 0x1b1c1e, s * (hw - w / 2 + 0.03), r, z, r * 2, w, r * 2, 0, PI / 2);
          add(WHEEL, 0xa9aeb3, s * (hw - w / 2 + 0.045), r, z, r * 1.24, w, r * 1.24, 0, PI / 2);
          add(WHEEL, 0x4a4e52, s * (hw - w / 2 + 0.055), r, z, r * 0.5, w, r * 0.5, 0, PI / 2);
        }
    },
    done() {
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}
export const GLASS = 0x18242c;
export const DARK = 0x1d2022;
export const LAMP = 0xfff6dc;
export const TAIL = 0xd01a12;
export const AMBER = 0xff9a2a;
// Limousine: k streckt die Länge, damit eigener Wagen und Kleinwagen verwandt, aber verschieden sind
export function carBody(t, paint, number) {
  let b = bodywork(number),
    { hl, hw } = t,
    small = t.key == 'klein',
    top = t.hgt,
    R = small ? 0.3 : 0.33,
    ax = t.wb / 2,
    w = hw,
    n = hw - 0.07,
    r = hw - 0.27;
  let nose = small ? 0.55 : 0.98,
    tail = small ? 0 : 0.42,
    belt = small ? 0.97 : 0.9;
  b.hull(paint, [
    [-hl + 0.1, 0.26, n],
    [-hl, 0.42, n - 0.02],
    [-hl + 0.02, 0.62, n],
    [-hl + 0.2, 0.76, n],
    [-hl + nose + 0.25, belt - 0.05, w],
    [-hl + nose + 0.5, belt, w],
    [hl - 0.3 - tail, belt + 0.02, w],
    [hl - 0.08, belt - 0.03, n],
    [hl, 0.66, n],
    [hl - 0.03, 0.4, n],
    [hl - 0.12, 0.26, n],
  ]);
  b.hull(DARK, [
    [-ax - 0.2, 0.2, w - 0.1],
    [-ax - 0.2, 0.34, w + 0.012],
    [ax + 0.2, 0.34, w + 0.012],
    [ax + 0.2, 0.2, w - 0.1],
  ]);
  // Glashaus mit Dach und Säulen
  let f0 = -hl + nose + 0.3,
    f1 = f0 + (small ? 0.68 : 0.82),
    b1 = hl - 0.42 - tail * 1.15,
    b0 = hl - 0.1 - tail * 0.7,
    g = [
      [f0, belt - 0.02, w - 0.06],
      [f1, top - 0.09, r],
      [b1, top - 0.09, r],
      [b0, belt, w - 0.08],
    ];
  b.hull(GLASS, g);
  b.hull(paint, [
    [f1 - 0.1, top - 0.13, r + 0.02],
    [f1 + 0.05, top - 0.03, r],
    [(f1 + b1) / 2, top, r - 0.05],
    [b1 - 0.05, top - 0.03, r],
    [b1 + 0.1, top - 0.13, r + 0.02],
  ]);
  let post = (z, y, u, z2, y2, u2, d) =>
    b.side(paint, [
      [z, y, u + 0.015],
      [z + d, y, u + 0.015],
      [z2 + d, y2, u2 + 0.015],
      [z2, y2, u2 + 0.015],
    ]);
  post(f0, belt - 0.02, w - 0.06, f1, top - 0.09, r, 0.09);
  post(b0 - 0.14, belt - 0.02, w - 0.08, b1 - 0.12, top - 0.09, r, 0.14);
  let mid = (f1 + b1) / 2 + 0.05;
  post(mid - 0.06, belt - 0.02, w - 0.065, mid, top - 0.09, r, 0.08);
  for (let s of [-1, 1]) {
    b.flat(
      paint,
      [s * (w - 0.05), belt - 0.02, f0],
      [s * (w - 0.14), belt - 0.02, f0 - 0.01],
      [s * (r - 0.08), top - 0.09, f1 - 0.01],
      [s * (r + 0.015), top - 0.09, f1],
    );
    b.flat(
      paint,
      [s * (w - 0.07), belt, b0],
      [s * (w - 0.17), belt, b0 + 0.01],
      [s * (r - 0.1), top - 0.09, b1 + 0.01],
      [s * (r + 0.015), top - 0.09, b1],
    );
  }
  // Türfugen, Griffe, Leuchten, Spiegel, Schilder
  for (let z of [f0 + 0.28, mid, ...(small ? [] : [b0 - 0.35])])
    b.side(0x000000, [
      [z, 0.42, w + 0.004],
      [z + 0.018, 0.42, w + 0.004],
      [z + 0.018, belt - 0.02, w + 0.004],
      [z, belt - 0.02, w + 0.004],
    ]);
  b.pair(DARK, w, belt - 0.13, mid - 0.18, 0.03, 0.035, 0.16);
  if (!small) b.pair(DARK, w, belt - 0.13, b0 - 0.5, 0.03, 0.035, 0.16);
  b.block(DARK, 0, 0.48, -hl, 1.02, 0.17, 0.05);
  b.block(0x0b0c0d, 0, 0.3, -hl + 0.04, 1.3, 0.1, 0.08);
  b.pair(LAMP, hw - 0.3, 0.65, -hl + 0.07, small ? 0.3 : 0.4, small ? 0.19 : 0.13, 0.1);
  b.pair(AMBER, hw - 0.1, 0.63, -hl + 0.1, 0.07, 0.09, 0.12);
  if (small) b.pair(TAIL, hw - 0.17, 0.8, hl - 0.06, 0.16, 0.32, 0.1);
  else
    (b.block(TAIL, 0, 0.74, hl - 0.02, hw * 2 - 0.3, 0.07, 0.05),
      b.pair(TAIL, hw - 0.3, 0.72, hl - 0.03, 0.42, 0.14, 0.09));
  b.plate(0.52, hl + 0.012, true);
  b.plate(0.37, -hl - 0.012);
  b.block(DARK, 0, 0.33, hl - 0.02, 1.25, 0.14, 0.08);
  b.pair(DARK, w + 0.09, belt + 0.1, f0 + 0.42, 0.2, 0.13, 0.11);
  b.wheels(hw, R, [-ax, ax]);
  return b.done();
}
export function vanBody(t, paint, number) {
  let b = bodywork(number),
    { hl, hw } = t,
    top = t.hgt,
    w = hw,
    u = hw - 0.1,
    ax = t.wb / 2;
  b.hull(paint, [
    [-hl + 0.12, 0.3, w - 0.06],
    [-hl, 0.5, w - 0.07],
    [-hl + 0.02, 0.86, w - 0.05],
    [-hl + 0.22, 1.08, w - 0.02],
    [-hl + 0.62, 1.24, w],
    [-hl + 1.42, 2.22, u],
    [-hl + 1.75, top - 0.06, u - 0.03],
    [-hl + 2.3, top, u - 0.05],
    [hl - 0.25, top, u - 0.05],
    [hl - 0.05, top - 0.12, u],
    [hl, 1.1, w],
    [hl - 0.02, 0.42, w - 0.03],
    [hl - 0.1, 0.3, w - 0.06],
  ]);
  b.hull(DARK, [
    [-hl + 0.02, 0.24, w - 0.1],
    [-hl - 0.03, 0.5, w - 0.05],
    [-hl + 0.1, 0.56, w + 0.01],
    [hl - 0.05, 0.56, w + 0.01],
    [hl + 0.03, 0.5, w - 0.05],
    [hl, 0.24, w - 0.1],
  ]);
  // Frontscheibe, Türfenster, Hecktüren
  let q = (z, y, x) => [x, y + 0.012, z - 0.02];
  b.flat(
    GLASS,
    q(-hl + 0.68, 1.3, -w + 0.14),
    q(-hl + 0.68, 1.3, w - 0.14),
    q(-hl + 1.4, 2.18, u - 0.1),
    q(-hl + 1.4, 2.18, -u + 0.1),
  );
  b.side(GLASS, [
    [-hl + 0.86, 1.3, w + 0.005],
    [-hl + 1.5, 2.06, u + 0.03],
    [-hl + 2.12, 2.06, u + 0.03],
    [-hl + 2.12, 1.3, w + 0.005],
  ]);
  b.side(0x000000, [
    [-hl + 2.2, 0.6, w + 0.006],
    [-hl + 2.22, 0.6, w + 0.006],
    [-hl + 2.22, 2.2, u + 0.012],
    [-hl + 2.2, 2.2, u + 0.012],
  ]);
  b.side(0x000000, [
    [-hl + 0.72, 0.6, w + 0.006],
    [-hl + 0.74, 0.6, w + 0.006],
    [-hl + 0.8, 1.3, w + 0.006],
    [-hl + 0.78, 1.3, w + 0.006],
  ]);
  b.side(
    0x000000,
    [
      [0.9, 0.6, w + 0.006],
      [0.92, 0.6, w + 0.006],
      [0.92, 2.2, u + 0.012],
      [0.9, 2.2, u + 0.012],
    ],
    1,
  );
  b.side(DARK, [
    [-hl + 2.25, 1.28, w + 0.012],
    [hl - 0.2, 1.28, w + 0.012],
    [hl - 0.2, 1.31, w + 0.012],
    [-hl + 2.25, 1.31, w + 0.012],
  ]);
  for (let s of [-1, 1])
    b.flat(
      GLASS,
      [s * 0.07, 1.4, hl + 0.005],
      [s * (w - 0.2), 1.4, hl + 0.005],
      [s * (w - 0.22), 2.06, hl - 0.025],
      [s * 0.07, 2.06, hl - 0.025],
    );
  b.block(0x000000, 0, 1.3, hl - 0.005, 0.02, 1.6, 0.02);
  b.block(DARK, 0, 0.84, -hl + 0.02, 1.05, 0.2, 0.06);
  b.pair(LAMP, w - 0.27, 0.92, -hl + 0.08, 0.36, 0.24, 0.16);
  b.pair(AMBER, w - 0.08, 0.92, -hl + 0.16, 0.08, 0.2, 0.16);
  b.pair(TAIL, w - 0.1, 1.05, hl - 0.01, 0.13, 0.46, 0.06);
  b.pair(DARK, w + 0.13, 1.44, -hl + 0.92, 0.22, 0.34, 0.12);
  b.pair(DARK, w + 0.01, 1.05, -hl + 1.98, 0.03, 0.04, 0.18);
  b.plate(0.66, hl + 0.03, true);
  b.plate(0.62, -hl - 0.04);
  b.wheels(hw, 0.35, [-ax - 0.1, ax - 0.1]);
  return b.done();
}
export const BUS_RED = 0xdc232b;
export const BUS_BLACK = 0x1b2024;
export const BUS_WHITE = 0xf7f7f4;
export const BUS_GREY = 0x77726e;
export const POST_YELLOW = 0xffcb05;
export const lookOf = (t) => BUS_LOOKS[t.kind == 'post' ? 'post' : t.kind == 'bus' ? 'man' : 'hess'];
// Achsen und Türmitten ab Wagenanfang; part 0 ist der vordere Wagenteil, danach die Teile hinter den Gelenken
export function busPlan(t, part) {
  let n = t.tails?.length || 0;
  if (!n) return { axles: [2.75, 8.65], doors: [1.55, 5.75, 10.45] };
  if (!part) return { axles: [2.75, 8.75], doors: [1.55, 5.6] };
  return { axles: [t.tails[part - 1][1] - 0.65], doors: [part == n && n == 1 ? 2.5 : 2.15] };
}
export function busBody(t, part = 0) {
  let b = bodywork(),
    L = lookOf(t),
    last = part == (t.tails?.length || 0),
    { hl } = t,
    w = L.w,
    { axles, doors } = busPlan(t, part),
    sec = L.sec,
    zs = part ? -hl : -hl + 1.02,
    T4 = (a, c, d, e, col) => b.flat(col, a, c, d, e);
  // Wagenkasten: Streifen für Streifen, Fensterband in einzelnen Scheiben
  sec.forEach(([y, o, col], i) => {
    if (i == sec.length - 1) return;
    let [Y, O] = sec[i + 1];
    if (col)
      b.side(col, [
        [zs, y, w + o],
        [zs, Y, w + O],
        [hl, Y, w + O],
        [hl, y, w + o],
      ]);
    else {
      let n = Math.round((hl - zs) / 1.45);
      for (let k = 0; k < n; k++) {
        let a = zs + ((hl - zs) * k) / n,
          c = zs + ((hl - zs) * (k + 1)) / n,
          u = 0.03;
        b.side([0x25323a, 0x2e3c44, 0x202c33][(k * 7 + part) % 3], [
          [a, y, w + o],
          [a, Y, w + O],
          [c, Y, w + O],
          [c, y, w + o],
        ]);
        b.side(0x0b0e10, [
          [c - u, y, w + 0.006],
          [c - u, Y, w + O + 0.006],
          [c + u, Y, w + O + 0.006],
          [c + u, y, w + 0.006],
        ]);
        // Klappfenster oben
        if (k % 2)
          b.side(0x10171b, [
            [a + 0.1, Y - 0.36, w + 0.004],
            [a + 0.1, Y - 0.33, w + 0.004],
            [c - 0.1, Y - 0.33, w + 0.004],
            [c - 0.1, Y - 0.36, w + 0.004],
          ]);
      }
    }
  });
  // Türen auf der rechten Seite, zweiflüglig
  for (let d of doors) {
    let z = -hl + d;
    b.side(
      BUS_BLACK,
      [
        [z - 0.66, 0.34, w + 0.012],
        [z - 0.66, 2.44, w - 0.006],
        [z + 0.66, 2.44, w - 0.006],
        [z + 0.66, 0.34, w + 0.012],
      ],
      1,
    );
    for (let e of [-0.33, 0.33])
      (b.side(
        L.frame,
        [
          [z + e - 0.3, 0.4, w + 0.018],
          [z + e - 0.3, 2.38, w],
          [z + e + 0.3, 2.38, w],
          [z + e + 0.3, 0.4, w + 0.018],
        ],
        1,
      ),
        b.side(
          0x26343b,
          [
            [z + e - 0.24, 0.48, w + 0.024],
            [z + e - 0.24, 2.32, w + 0.006],
            [z + e + 0.24, 2.32, w + 0.006],
            [z + e + 0.24, 0.48, w + 0.024],
          ],
          1,
        ));
  }
  // Front: Querschnitt nach vorne gerundet
  if (!part) {
    let plan = [
        [1, 0],
        [1, 0.36],
        [0.965, 0.17],
        [0.84, 0.05],
        [0.5, 0],
        [-0.5, 0],
        [-0.84, 0.05],
        [-0.965, 0.17],
        [-1, 0.36],
        [-1, 0],
      ],
      at = (i, k) => {
        let [f, d] = plan[k];
        return [f * (w + sec[i][1]), sec[i][0], k && k < plan.length - 1 ? -hl + L.nose[i] + d : zs];
      };
    for (let i = 0; i < sec.length - 1; i++)
      for (let k = 0; k < plan.length - 1; k++) {
        let y = sec[i][0],
          low = y < L.low,
          edge = !k || k == plan.length - 2,
          col = low
            ? L === BUS_LOOKS.post
              ? POST_YELLOW
              : L === BUS_LOOKS.man && y < 0.5
                ? BUS_GREY
                : BUS_WHITE
            : L === BUS_LOOKS.post && y < 1.05
              ? BUS_RED
              : y < 2.8
                ? BUS_BLACK
                : edge && y > 2.85
                  ? BUS_WHITE
                  : L.dome;
        T4(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), col);
      }
    let hessTop = L === BUS_LOOKS.hess ? 2.4 : 2.52;
    // Rote Blende unter der Scheibe, Scheinwerfer, Wischer, Spiegel
    let skin = (y, k, e) => {
      let i = sec.findIndex((q, i) => sec[i + 1][0] > y),
        q = (y - sec[i][0]) / (sec[i + 1][0] - sec[i][0]),
        A = at(i, k),
        B = at(i + 1, k);
      return [A[0] + (B[0] - A[0]) * q, y, A[2] + (B[2] - A[2]) * q - e];
    };
    for (let k = 2; k < 7; k++)
      T4(
        skin(1.46, k, 0.01),
        skin(1.46, k + 1, 0.01),
        skin(hessTop, k + 1, 0.01),
        skin(hessTop, k, 0.01),
        0x2c3a42,
      );
    if (L !== BUS_LOOKS.post)
      for (let k = 3; k < 6; k++) {
        let u = k == 3 ? 0.72 : 0.62,
          e = k == 5 ? 0.72 : 0.62;
        T4(skin(u, k, 0.016), skin(e, k + 1, 0.016), skin(1.07, k + 1, 0.016), skin(1.07, k, 0.016), BUS_RED);
      }
    if (L === BUS_LOOKS.hess) {
      b.pair(0x2a2d30, 1.02, 0.86, -hl + 0.08, 0.14, 0.14, 0.1);
      b.pair(LAMP, 1.02, 0.86, -hl + 0.07, 0.09, 0.09, 0.1);
      b.pair(0x2a2d30, 0.98, 0.68, -hl + 0.07, 0.14, 0.14, 0.1);
      b.pair(LAMP, 0.98, 0.68, -hl + 0.06, 0.09, 0.09, 0.1);
      b.pair(0x2a2d30, 0.84, 0.44, -hl + 0.07, 0.2, 0.06, 0.1);
    } else {
      b.pair(0x2a2d30, 0.97, 0.76, -hl + 0.1, 0.36, 0.2, 0.12);
      b.pair(LAMP, 0.97, 0.76, -hl + 0.085, 0.28, 0.13, 0.12);
      b.pair(AMBER, 0.88, 0.44, -hl + 0.07, 0.2, 0.07, 0.1);
      b.block(0xc9cccd, 0, 0.74, -hl - 0.005, 0.5, 0.05, 0.03);
    }
    b.block(DARK, 0, 0.29, -hl + 0.3, 2, 0.1, 0.4);
    for (let s of [-0.5, 0.35]) b.block(0x0a0c0d, s, 1.27, -hl + 0.03, 0.8, 0.025, 0.03, 0);
    if (L === BUS_LOOKS.hess) b.pair(0x14181a, w + 0.1, 2.55, -hl + 0.85, 0.18, 0.26, 0.3);
    else {
      b.pair(0x14181a, w + 0.16, 2.1, -hl - 0.02, 0.2, 0.46, 0.16);
      b.pair(0x14181a, w + 0.08, 2.42, -hl + 0.06, 0.12, 0.08, 0.3);
    }
  } else T4([-w, 0.5, -hl], [w, 0.5, -hl], [w - 0.1, 3, -hl], [-w + 0.1, 3, -hl], 0x3a3c3e);
  // Heck
  if (last) {
    let red = L === BUS_LOOKS.post ? POST_YELLOW : BUS_RED,
      z = hl + 0.05;
    sec.forEach(([y, o], i) => {
      if (i == sec.length - 1) return;
      let [Y, O] = sec[i + 1],
        col = y < 0.5 ? BUS_GREY : y < 2.8 ? red : BUS_WHITE,
        e = y < 2.8 ? 0.05 : 0.05 - 0.03 * (i - 5),
        f = Y < 2.95 ? 0.05 : 0.05 - 0.03 * (i - 4),
        p = w + o,
        q = w + O;
      T4([-p + 0.06, y, hl + e], [p - 0.06, y, hl + e], [q - 0.06, Y, hl + f], [-q + 0.06, Y, hl + f], col);
      for (let s of [-1, 1])
        T4([s * p, y, hl], [s * (p - 0.06), y, hl + e], [s * (q - 0.06), Y, hl + f], [s * q, Y, hl], col);
    });
    b.flat(
      BUS_BLACK,
      [-w + 0.2, 1.5, z + 0.008],
      [w - 0.2, 1.5, z + 0.008],
      [w - 0.24, 2.72, z + 0.008],
      [-w + 0.24, 2.72, z + 0.008],
    );
    b.pair(TAIL, w - 0.16, 1.22, z, 0.14, 0.34, 0.04);
    b.pair(AMBER, w - 0.16, 0.98, z, 0.14, 0.12, 0.04);
    b.pair(0xe9e9e4, w - 0.16, 0.84, z, 0.14, 0.1, 0.04);
    b.block(DARK, 0, 1.08, z, 1.5, 0.4, 0.03);
    for (let i = 0; i < 4; i++) b.block(0x3a3e41, 0, 0.95 + i * 0.09, z + 0.016, 1.4, 0.02, 0.02);
    b.block(DARK, 0, 0.36, hl, 2.2, 0.14, 0.12);
  } else T4([-w, 0.5, hl], [w, 0.5, hl], [w - 0.1, 3, hl], [-w + 0.1, 3, hl], 0x3a3c3e);
  // Aufbauten und abgelegte Stromabnehmer auf dem Dach
  let top = sec.at(-1)[0],
    hess = L === BUS_LOOKS.hess;
  if (hess) {
    b.block(0xe7e8e6, 0, top + 0.06, part ? -0.2 : -0.9, 1.7, 0.2, part ? 2.2 : 2.6);
    if (!part) b.block(0xdcdedd, 0, top + 0.05, 2.3, 1.6, 0.16, 1.8);
    if ((part == 1 && t.tails.length == 2) || (!part && t.tails.length == 1)) {
      let z = part ? 0.5 : 2.6;
      for (let s of [-0.28, 0.28]) {
        b.block(0x3b4044, s, top + 0.2, z, 0.14, 0.14, 0.5);
        for (let i = 0; i < 5; i++)
          b.block(i % 2 ? 0xc62a2a : 0xe8e8e4, s * 1.3, top + 0.3, z - 4.2 + i * 0.84, 0.05, 0.05, 0.84);
      }
    }
  } else {
    b.block(0xe7e8e6, 0, top + 0.07, -2.9, 1.6, 0.18, 2.3);
    b.block(0xe7e8e6, 0, top + 0.09, 2.9, 1.7, 0.22, 2.8);
  }
  b.wheels(
    w,
    0.48,
    axles.map((a) => -hl + a),
    0.3,
  );
  return b.done();
}
export const CAR_PAINTS = [
  0x8b9094, 0x17191c, 0xeeefee, 0x4c5156, 0x23395c, 0x101214, 0xb4b8ba, 0xe9eae8, 0x62676b, 0x9c1c1f,
  0x1c1e21, 0x777c80, 0x2d5480, 0xf1f1ee, 0x393d41, 0x212427, 0xa3a7aa, 0x414c40, 0x13161a, 0xc8cbcc,
  0xefefec, 0x2b2e32, 0x5b6065, 0xb9a98c,
];
export const VAN_PAINTS = [0xf1f1ec, 0xf1f1ec, 0x8d9296, 0xf1f1ec, 0x24282c];
export const bodies = {};
// Autos haben eine eigene Karosserie, weil die Nummer darauf steht; Busse teilen sie, ihre Nummer klebt fitBus auf
export function bodyOf(t, i) {
  if (t.bit == 4) return (bodies[t.kind] ||= busBody(t));
  let n = carCount++;
  return t.key == 'eigen'
    ? carBody(t, 0x1c5148, 10)
    : t.key == 'van'
      ? vanBody(t, VAN_PAINTS[n % VAN_PAINTS.length], n * 7 + 1)
      : carBody(t, CAR_PAINTS[n % CAR_PAINTS.length], n * 7 + 1);
}
export const fleet = [];
export function addVehicle(key, i, X, Z, A, group) {
  let t = VEHICLES[key],
    o = new T.Mesh(bodyOf(t, i), paintwork);
  group ||= new T.Group();
  S.add(group);
  group.clear();
  group.add(o);
  shadow(group, t.wid * 1.7, t.hl * 2.56);
  let ve = { type: t, group, x: X, z: Z, a: A, v: 0, ai: null, left: 0 };
  fleet.push(ve);
  if (t.bit == 4) fitBus(ve);
  return ve;
}
// Liegt (X,Z) im Umkreis r des Fahrzeugs? Abstand zum Rechteck, innen negativ
export function rectDistance(ve, X, Z) {
  let dx = X - ve.x,
    dz = Z - ve.z,
    s = sin(ve.a),
    c = cos(ve.a),
    p = Math.abs(dx * s - dz * c) - ve.type.hl,
    q = Math.abs(dx * c + dz * s) - ve.type.hw;
  return p > 0 && q > 0 ? hypot(p, q) : Math.max(p, q);
}
export function vehicleHit(X, Z, r) {
  for (let ve of fleet)
    if (
      ve !== game.ride &&
      sameHeight(ve.y) &&
      Math.abs(ve.x - X) < 8 &&
      Math.abs(ve.z - Z) < 8 &&
      rectDistance(ve, X, Z) < r &&
      rectDistance(ve, X, Z) < rectDistance(ve, game.x, game.z)
    )
      return true;
  return false;
}
// Trennachsen: überlappen zwei Rechtecke? pad vergrössert das erste
export function rectsMeet(X, Z, A, hl, hw, ve, pad = 0) {
  let dx = ve.x - X,
    dz = ve.z - Z,
    HL = ve.type.hl,
    HW = ve.type.hw;
  hl += pad;
  hw += pad;
  if (dx * dx + dz * dz > (hl + hw + HL + HW) ** 2) return false;
  let s = sin(A),
    c = cos(A),
    S2 = sin(ve.a),
    C2 = cos(ve.a),
    p = Math.abs(s * S2 + c * C2),
    q = Math.abs(s * C2 - c * S2);
  return (
    Math.abs(dx * s - dz * c) < hl + HL * p + HW * q &&
    Math.abs(dx * c + dz * s) < hw + HL * q + HW * p &&
    Math.abs(dx * S2 - dz * C2) < HL + hl * p + hw * q &&
    Math.abs(dx * C2 + dz * S2) < HW + hl * q + hw * p
  );
}
export function meetsVehicle(me, X, Z, A, pad = 0) {
  for (let ve of fleet)
    if (
      ve !== me &&
      ve.front !== me &&
      !(Math.abs(ve.y - me.y) > 2.5) &&
      rectsMeet(X, Z, A, me.type.hl, me.type.hw, ve, pad)
    )
      return ve;
  return null;
}
// Wie weit ragt das Fahrzeug über den Spielbereich hinaus?
export function beyond(t, X, Z, A) {
  let s = Math.abs(sin(A)),
    c = Math.abs(cos(A)),
    w = s * t.hl + c * t.hw,
    h = c * t.hl + s * t.hw;
  let [l, r, o, u] = districts.area;
  return Math.max(0, l + 150 - X + w, X + w - r + 150, o + 150 - Z + h, Z + h - u + 150);
}
// Passt das Fahrzeug so hin? Punkte rundum gegen Häuser, Kreise gegen Bäume, Laternen und Stände
export function poseFree(me, X, Z, A) {
  let { hl, hw } = me.type,
    s = sin(A),
    c = cos(A),
    l = hl - 0.25,
    over = beyond(me.type, X, Z, A);
  if (over && over > beyond(me.type, me.x, me.z, me.a)) return false;
  if (gapAt(X, Z) < hl + hw + 1) {
    let n = Math.ceil(l / 0.9);
    for (let i = -n; i <= n; i++)
      for (let j = -1; j <= 1; j += 2) {
        let p = (i / n) * l,
          q = j * hw * (Math.abs(i) == n ? 0.86 : 1);
        if (solid(X + s * p + c * q, Z - c * p + s * q)) return false;
      }
    for (let [u, w, k] of collisions) {
      let dx = u - X,
        dz = w - Z;
      if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || (me === game.ride && !sameLevel(u, w))) continue;
      let p = Math.max(0, Math.abs(dx * s - dz * c) - hl),
        q = Math.max(0, Math.abs(dx * c + dz * s) - hw);
      if (p * p + q * q < k * k) return false;
    }
  }
  return !meetsVehicle(me, X, Z, A);
}
// Ein Zeitschritt am Steuer: Längs- und Seitentempo im Wagen, Lenken dreht die Nase schneller als den Schwung
export function driveVehicle(dt, move, turn) {
  if (!game.ride) game.ride = ownCar;
  if (game.passenger) return game.rideAlong(dt);
  let t = game.ride.type,
    braking = key('Space');
  game.steerNow += Math.max(-dt * t.quick, Math.min(dt * t.quick, turn - game.steerNow));
  game.v += move * dt * t.acc * (move < 0 && game.v < 0.5 ? 0.55 : 1);
  game.v *= Math.exp(-dt * (braking ? t.brake : move ? t.acc / t.top : 1.7));
  if (!move && Math.abs(game.v) < 0.05) game.v = 0;
  if (t.maxReverse) game.v = Math.max(game.v, -t.maxReverse);
  let d = game.steerNow * dt * t.turn * Math.min(1, Math.abs(game.v) * t.bite) * Math.sign(game.v),
    A = game.a + d,
    w = game.v * cos(d) + game.slide * sin(d);
  game.slide = (game.slide * cos(d) - game.v * sin(d)) * Math.exp(-dt * t.grip * (braking ? 0.55 : 1));
  game.v = w;
  if (!dt) return;
  let s = sin(A),
    c = cos(A),
    dx = (s * game.v + c * game.slide) * dt,
    dz = (s * game.slide - c * game.v) * dt,
    X = game.x + dx,
    Z = game.z + dz,
    ok = false;
  if (poseFree(game.ride, X, Z, A)) ok = true;
  else {
    // Beim Lenken an der Wand ein wenig zur Seite rücken, sonst an ihr entlanggleiten
    for (let q of [0.08, -0.08, 0.2, -0.2])
      if (!ok && d && poseFree(game.ride, X + c * q, Z + s * q, A)) {
        X += c * q;
        Z += s * q;
        ok = true;
      }
    for (let [px, pz, pa] of [
      [X, Z, game.a],
      [X, game.z, A],
      [game.x, Z, A],
      [X, game.z, game.a],
      [game.x, Z, game.a],
    ])
      if (!ok && poseFree(game.ride, px, pz, pa)) {
        X = px;
        Z = pz;
        A = pa;
        ok = true;
        game.v *= Math.exp(-dt * 2.5);
        if (hypot(X - game.x, Z - game.z) < Math.abs(game.v) * dt * 0.25) game.v *= Math.exp(-dt * 9);
      }
    if (!ok && Math.abs(game.v) > 2) bump(Math.abs(game.v));
    if (!ok) {
      game.v *= -0.12;
      game.slide = 0;
    }
  }
  if (ok && !clearPeople(game.ride, X, Z, A)) {
    ok = false;
    game.v = game.slide = 0;
  }
  if (ok) {
    game.x = X;
    game.z = Z;
    game.a = A;
  }
  game.ride.x = game.x;
  game.ride.z = game.z;
  game.ride.a = game.a;
  game.ride.v = game.v;
}
export function bump(s) {
  if (typeof sfxBump === 'function') sfxBump(s);
}
// Ein- und Aussteigen
export function nearVehicle() {
  if (game.drive) return game.ride;
  let best = null,
    min = 3.6;
  for (let ve of fleet) {
    let d = rectDistance(ve, game.x, game.z);
    if (d < min && sameHeight(ve.y) && !hit(ve.x, ve.z)) {
      min = d;
      best = ve;
    }
  }
  return (best && best.front) || best;
}
// Steht das Fahrzeug direkt neben einem, geht Einsteigen vor Ladentür
export function vehicleFirst() {
  let ve = nearVehicle();
  return !!ve && rectDistance(ve, game.x, game.z) < 1.5;
}
export function leaveRide() {
  if (!game.ride) return;
  if (game.passenger) {
    game.passenger = game.ride = null;
    return;
  }
  game.ride.v = 0;
  game.ride.left = performance.now();
  if (game.ride === ownCar) {
    game.cx = game.ride.x;
    game.cz = game.ride.z;
    game.ca = game.ride.a;
  }
  game.ride = null;
  game.slide = game.steerNow = 0;
}
// Auf die erste freie Stelle neben dem Fahrzeug treten: [nach vorne,nach rechts]
export function stepOut(spots) {
  let s = sin(game.a),
    c = cos(game.a),
    fx = game.x,
    fz = game.z;
  for (let [p, q] of spots) {
    let X = fx + s * p + c * q,
      Z = fz - c * p + s * q;
    if (
      ![-0.3, 0.3].some((r) => hit(X + r, Z - 0.3) || hit(X + r, Z + 0.3)) &&
      !collisions.some(([u, w, k]) => hypot(u - X, w - Z) < k + 0.3) &&
      !fleet.some((o) => rectDistance(o, X, Z) < 0.3)
    ) {
      game.x = X;
      game.z = Z;
      return true;
    }
  }
  return false;
}
export function toggleRide(wheel) {
  if (game.passenger) return game.askOff();
  if (game.drive) {
    let ve = game.ride || ownCar,
      { hl, hw } = ve.type;
    game.drive = false;
    leaveRide();
    // Zuerst links hinaus (Fahrertür), sonst rechts, hinten oder vorne
    stepOut([
      [hl * 0.3, -hw - 0.75],
      [hl * 0.3, hw + 0.75],
      [-hl * 0.5, -hw - 0.6],
      [-hl * 0.5, hw + 0.6],
      [-hl - 0.8, 0],
      [hl + 0.8, 0],
    ]);
    game.pitch = 0;
    game.v = 0;
    say(ve.type.name + ' parkiert');
    if (ve.type.standing) rentalScooters.lockSound(false);
    else if (typeof sfxDoor === 'function') sfxDoor();
    return;
  }
  let ve = nearVehicle();
  if (!ve) return;
  if (ve.type.bit == 4 && ve.ai && !wheel) return game.boardBus(ve);
  if (ve.ai) releaseTraffic(ve);
  game.ride = ve;
  game.drive = true;
  game.x = ve.x;
  game.z = ve.z;
  game.a = ve.a;
  game.v = game.slide = game.steerNow = 0;
  game.pitch = ve.type.standing ? -0.2 : -0.24;
  say(ve === ownCar ? 'Dein Wagen' : ve.type.name + ' ausgeliehen');
  if (ve.type.standing) rentalScooters.lockSound(true);
  else if (typeof sfxDoor === 'function') sfxDoor();
}
export function say(text) {
  sayBox.textContent = text;
  sayBox.classList.add('on');
  clearTimeout(rideMsgEnd);
  rideMsgEnd = setTimeout(() => sayBox.classList.remove('on'), 2200);
}
export function lifeStep(dt) {
  if (game.drive && !game.ride) {
    game.ride = ownCar;
    game.ride.x = game.x;
    game.ride.z = game.z;
    game.ride.a = game.a;
  }
  if (!game.drive && game.ride) leaveRide();
  if (game.ride === ownCar) {
    game.cx = game.x;
    game.cz = game.z;
    game.ca = game.a;
  } else if (game.ride) {
    game.ride.x = game.x;
    game.ride.z = game.z;
    game.ride.a = game.a;
  }
  if (game.ride !== ownCar) {
    ownCar.x = game.cx;
    ownCar.z = game.cz;
    ownCar.a = game.ca;
  } else {
    ownCar.x = game.x;
    ownCar.z = game.z;
    ownCar.a = game.a;
  }
  document.documentElement.classList.toggle('driving', !!game.ride);
  trafficStep(dt);
  if (!game.drive)
    for (let ve of fleet)
      if (ve.ai && sameHeight(ve.y) && rectDistance(ve, game.x, game.z) < 0.25) {
        let s = sin(ve.a),
          c = cos(ve.a),
          q = (game.x - ve.x) * c + (game.z - ve.z) * s,
          m = (q < 0 ? -1 : 1) * (ve.type.hw + 0.28) - q,
          X = game.x + c * m,
          Z = game.z + s * m;
        if (!hit(X, Z)) {
          game.x = X;
          game.z = Z;
        }
      }
  rentalScooters.update();
  for (let ve of fleet) if (ve.tails) pullTails(ve);
  for (let ve of fleet) placeVehicle(ve);
  foldBellows();
}
export function placeVehicle(ve) {
  trackVehicle(ve);
  let ground = (X, Z) => wheelHeight(ve, X, Z),
    g = ve.group;
  g.visible = ve === game.ride || hypot(ve.x - C.position.x, ve.z - C.position.z) < 320;
  if (!g.visible) return;
  let s = sin(ve.a),
    c = cos(ve.a),
    l = ve.type.wb / 2,
    w = ve.type.hw * 0.85,
    f = ground(ve.x + s * l, ve.z - c * l),
    b = ground(ve.x - s * l, ve.z + c * l);
  let roll =
    atan2(ground(ve.x + c * w, ve.z + s * w) - ground(ve.x - c * w, ve.z - s * w), w * 2) +
    (ve === game.ride ? Math.max(-0.06, Math.min(0.06, game.slide * 0.014)) : 0);
  g.position.set(ve.x, (f + b) / 2, ve.z);
  g.rotation.set(atan2(f - b, l * 2), -ve.a, roll, 'YXZ');
}
export function setup() {
  // Gelenkbusse und Postauto fahren wie der Stadtbus. len ist die ganze Länge, front der vordere Wagenteil; tails: [Länge,Gelenk bis Achse]
  VEHICLES.gelenk = {
    ...VEHICLES.bus,
    name: 'Gelenkbus',
    len: 18.7,
    front: 9.9,
    wb: 6,
    hgt: 3.3,
    cam: 19,
    tails: [[7.5, 5.45]],
  };
  VEHICLES.doppel = {
    ...VEHICLES.bus,
    name: 'Doppelgelenkbus',
    len: 24.7,
    front: 9.9,
    wb: 6,
    hgt: 3.3,
    cam: 23,
    turn: 0.6,
    tails: [
      [5.4, 5.05],
      [6.8, 5.05],
    ],
  };
  VEHICLES.post = { ...VEHICLES.bus, name: 'Postauto' };
  for (let k in VEHICLES) {
    let t = VEHICLES[k],
      n = t.front || t.len;
    Object.assign(t, { key: t.bit == 4 ? 'bus' : k, kind: k, hl: n / 2, hw: t.wid / 2, rear: t.len - n / 2 });
  }
  paintwork = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.38,
    metalness: 0.08,
  });
  paintwork.map = tex(
    1024,
    1024,
    (g, f) => {
      f(0, 0, 1024, 1024, '#fff');
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      for (let i = 0; i < PLATES; i++) {
        let x = (i % 2) * 512,
          y = (i >> 1) * 64,
          k = i % 5 == 2 ? 'TG' : i % 5 == 4 ? 'AR' : 'SG',
          n = String(k == 'AR' ? 61e3 + i * 313 : 712345 + i * 8317).replace(/(...)$/, ' $1'),
          shield = (x, draw) => {
            g.save();
            g.beginPath();
            g.moveTo(x, y + 12);
            g.lineTo(x + 32, y + 12);
            g.lineTo(x + 32, y + 34);
            g.quadraticCurveTo(x + 30, y + 46, x + 16, y + 52);
            g.quadraticCurveTo(x + 2, y + 46, x, y + 34);
            g.closePath();
            g.clip();
            draw(x);
            g.restore();
            g.stroke();
          };
        g.lineWidth = 2.5;
        g.strokeStyle = '#26282a';
        g.strokeRect(x + 3, y + 2, 284, 60);
        g.strokeRect(x + 295, y + 2, 210, 60);
        g.lineWidth = 1;
        shield(x + 9, (x) => {
          f(x, y, 40, 64, '#d8161f');
          f(x + 13, y + 17, 7, 24, '#fff');
          f(x + 5, y + 25, 23, 7, '#fff');
        });
        shield(x + 249, (x) => {
          f(x, y, 40, 64, k == 'AR' ? '#fff' : '#0f8a43');
          if (k == 'SG') f(x + 12, y + 16, 9, 30, '#fff');
          else if (k == 'TG') {
            g.fillStyle = '#fff';
            g.beginPath();
            g.moveTo(x, y + 10);
            g.lineTo(x + 34, y + 10);
            g.lineTo(x, y + 48);
            g.fill();
          } else f(x + 9, y + 20, 15, 20, '#111');
        });
        g.fillStyle = '#101214';
        g.font = 'bold 42px Arial';
        g.fillText(k + ' ' + n, x + 146, y + 34, 190);
        g.fillText(k + ' ' + n, x + 400, y + 34, 194);
      }
    },
    true,
  );
  WHEEL = new T.CylinderGeometry(0.5, 0.5, 1, 22);
  BUS_LOOKS = {
    hess: {
      w: 1.25,
      low: 0.98,
      belt: 1.36,
      sec: [
        [0.3, -0.04, BUS_GREY],
        [0.55, 0, BUS_WHITE],
        [0.98, 0, BUS_RED],
        [1.36, 0, 0],
        [2.42, -0.02, 0x24292d],
        [2.84, -0.05, BUS_WHITE],
        [3.04, -0.1, BUS_WHITE],
        [3.18, -0.28, BUS_WHITE],
        [3.25, -0.62, BUS_WHITE],
        [3.27, -1.25],
      ],
      nose: [0.03, 0, 0, 0.04, 0.17, 0.22, 0.3, 0.42, 0.6, 0.62],
      dome: BUS_WHITE,
      frame: 0x2a3034,
    },
    man: {
      w: 1.25,
      low: 0.98,
      belt: 1.3,
      sec: [
        [0.3, -0.04, BUS_GREY],
        [0.55, 0, BUS_WHITE],
        [0.98, 0, BUS_RED],
        [1.3, 0, 0],
        [2.62, -0.03, 0x24292d],
        [2.9, -0.07, BUS_WHITE],
        [3, -0.16, BUS_WHITE],
        [3.08, -0.42, BUS_WHITE],
        [3.11, -1.25],
      ],
      nose: [0.03, 0, 0.02, 0.05, 0.14, 0.17, 0.24, 0.4, 0.62],
      dome: BUS_BLACK,
      frame: 0xb9bdbf,
    },
    post: {
      w: 1.25,
      low: 1,
      belt: 1.09,
      sec: [
        [0.3, -0.04, POST_YELLOW],
        [0.55, 0, POST_YELLOW],
        [1, 0, BUS_RED],
        [1.09, 0, 0],
        [2.62, -0.03, 0x24292d],
        [2.9, -0.07, BUS_WHITE],
        [3, -0.16, BUS_WHITE],
        [3.08, -0.42, BUS_WHITE],
        [3.11, -1.25],
      ],
      nose: [0.03, 0, 0.02, 0.04, 0.14, 0.17, 0.24, 0.4, 0.62],
      dome: BUS_BLACK,
      frame: 0x2a3034,
    },
  };
  carCount = 0;
  game.ride = null;
  game.slide = 0;
  game.steerNow = 0;
  rideMsgEnd = 0;
  ownCar = addVehicle('eigen', 0, game.cx, game.cz, game.ca, car);
  sayBox = document.createElement('div');
  sayBox.id = 'say';
  document.body.append(sayBox);
  groundHeight = game.ground;
}
