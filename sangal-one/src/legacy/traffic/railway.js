// SANGAL ONE · Appenzeller Bahn: Gleis, Fahrleitung, Haltestellen und die Züge der Linien S21 und S22 nach Fahrplan, Mitfahren mit E
// Gleise und Haltestellen stehen in railway-data.js. Jeder Zug fährt nach der Uhr; gezeichnet und gebremst wird nur, was in der Nähe ist
import * as T from 'three';
import { game } from '../core/state.js';
import { VIEW, coreParts, districts, inCore, inRing, tileHeight, tileKey } from '../city/districts.js';
import { C, PI, S, atan2, cos, hypot, sin, sky, tex } from '../core/renderer.js';
import { RAIL_DATA } from './railway-data.js';
import { DETAIL } from '../core/quality/levels.js';
import {
  LAMP,
  bodywork,
  fleet,
  nearVehicle,
  ownCar,
  paintwork,
  poseFree,
  rectDistance,
  say,
} from './vehicles.js';
import { hero, people, shadow } from '../people/people.js';
import { addStrip, feet, levelReset } from '../city/decks.js';
import { enterTraffic, releaseTraffic, seenCar } from './traffic.js';
import { clearPeople } from '../people/reactions.js';
import { audio, nearness, noiseLoop, playing, sfxBus, sfxDoor, tone } from '../audio/sound.js';
import { hit } from '../people/player.js';
import { collisions, leafClear } from '../city/trees.js';
import { lastLook } from '../ui/input.js';
import { ROAD_STYLE, paintHooks, tileHooks, withGrit } from '../city/district-build.js';
import { footprint } from '../city/terrain.js';
import { lineGap } from './district-life.js';

export let onRails, railwayStep, railAhead, railway;
export function setup() {
  {
    const LEN = 52.6,
      HALF = 1.2,
      DWELL = 18,
      WIRE = 5.5,
      NEAR = Math.min(420, VIEW.load * 0.95);
    // ---------- Gleise: Punkte im Abstand von einem Meter in Fahrtrichtung, 0 nach Trogen, 1 nach Appenzell
    function unpack(d, kinds) {
      let P = [[d[0], d[1], d[2]]],
        L = [0];
      for (let i = 3; i < d.length; i += 3) {
        let q = P.at(-1),
          p = [q[0] + d[i], q[1] + d[i + 1], q[2] + d[i + 2]];
        L.push(L.at(-1) + hypot(d[i], d[i + 1]) / 100);
        P.push(p);
      }
      let n = Math.floor(L.at(-1)) + 1,
        A = [0, 1, 2].map(() => new Float32Array(n)),
        kind = new Uint8Array(n);
      for (let s = 0, j = 0, r = 0; s < n; s++) {
        while (j < P.length - 2 && L[j + 1] < s) j++;
        while (r < kinds.length - 1 && kinds[r + 1][0] <= j) r++;
        let f = (s - L[j]) / (L[j + 1] - L[j] || 1);
        for (let c = 0; c < 3; c++) A[c][s] = (P[j][c] + (P[j + 1][c] - P[j][c]) * f) / 100;
        kind[s] = kinds[r][1];
      }
      for (let c of [0, 0, 1, 1, 2]) {
        let a = A[c],
          b = a.slice();
        for (let i = 2; i < n - 2; i++) a[i] = (b[i - 2] + b[i - 1] + b[i] + b[i + 1] + b[i + 2]) / 5;
      }
      return { n, x: A[0], z: A[1], y: A[2], kind };
    }
    const LINES = [
      unpack(RAIL_DATA.trogen, RAIL_DATA.trogenKind),
      unpack(RAIL_DATA.appenzell, RAIL_DATA.appenzellKind),
    ];
    // Mitte, Fahrtrichtung und Querrichtung an einer Stelle
    function spot(L, s) {
      s = Math.max(0, Math.min(L.n - 1.001, s));
      let i = Math.floor(s),
        f = s - i;
      return [
        L.x[i] + (L.x[i + 1] - L.x[i]) * f,
        L.y[i] + (L.y[i + 1] - L.y[i]) * f,
        L.z[i] + (L.z[i + 1] - L.z[i]) * f,
      ];
    }
    const along = (L, i) => {
      let a = Math.max(0, i - 1),
        b = Math.min(L.n - 1, i + 1),
        u = L.x[b] - L.x[a],
        w = L.z[b] - L.z[a],
        l = hypot(u, w) || 1;
      return [u / l, w / l];
    };
    const beside = (L, i, o, h = 0) => {
      let [u, w] = along(L, i);
      return [L.x[i] - w * o, L.y[i] + h, L.z[i] + u * o];
    };
    function nearest(L, X, Z, a = 0, b = L.n - 1) {
      let best = a,
        m = 1e9;
      for (let i = a; i <= b; i++) {
        let d = (L.x[i] - X) ** 2 + (L.z[i] - Z) ** 2;
        if (d < m) {
          m = d;
          best = i;
        }
      }
      return best;
    }
    // Am Ende der schon gezeichneten Gleise (old-town/market.js) ohne Versatz anschliessen
    for (let [L, X, Z] of [
      [LINES[0], 202.7, 9.9],
      [LINES[0], -337.6, -109],
      [LINES[1], 209, -6.7],
      [LINES[1], -339.3, -111.3],
    ]) {
      let i = nearest(L, X, Z),
        [u, w] = along(L, i),
        o = (Z - L.z[i]) * u - (X - L.x[i]) * w;
      if (Math.abs(o) < 0.6)
        for (let k = -25; k < 26; k++) {
          let j = i + k,
            f = o * (1 - Math.abs(k) / 26) ** 2 * (1 + (2 * Math.abs(k)) / 26);
          L.x[j] -= w * f;
          L.z[j] += u * f;
        }
    }
    // In der Altstadt gilt deren Gelände
    for (let L of LINES)
      for (let i = 0; i < L.n; i++) if (inCore(L.x[i], L.z[i])) L.y[i] = game.ground(L.x[i], L.z[i]);
    // Gleiche Stelle auf dem anderen Gleis; wo beide zusammenfallen, ist die Strecke einspurig
    const [EAST, WEST] = LINES,
      twin = new Int32Array(EAST.n),
      single = [new Uint8Array(EAST.n), new Uint8Array(WEST.n)];
    for (let i = 0, j = WEST.n - 1; i < EAST.n; i++) {
      let d = (k) => (WEST.x[k] - EAST.x[i]) ** 2 + (WEST.z[k] - EAST.z[i]) ** 2,
        b = j;
      for (let k = Math.max(0, j - 8); k <= Math.min(WEST.n - 1, j + 3); k++) if (d(k) < d(b)) b = k;
      twin[i] = j = b;
      if (d(b) < 0.8) single[0][i] = single[1][b] = 1;
    }
    for (let i = 1; i < WEST.n - 1; i++) if (single[1][i - 1] && single[1][i + 1]) single[1][i] = 1;
    // Einspurige Abschnitte: [von,bis] je Richtung
    const SINGLES = [];
    for (let i = 0, a = -1; i <= EAST.n; i++) {
      let on = i < EAST.n && single[0][i];
      if (on && a < 0) a = i;
      if (!on && a >= 0) {
        if (i - a > 25)
          SINGLES.push([
            [a, i - 1],
            [twin[i - 1], twin[a]],
          ]);
        a = -1;
      }
    }
    // Raster: welche Stelle welches Gleises liegt hier? Zellen von 2 m, seitlich bis 2.4 m
    const CELLS = [new Map(), new Map()],
      cell = (X, Z) => Math.floor((X + 7000) / 2) * 8192 + Math.floor((Z + 3000) / 2);
    LINES.forEach((L, d) => {
      let m = CELLS[d],
        far = new Map();
      for (let i = 0; i < L.n; i++) {
        if (L.kind[i] == 3) continue;
        for (let a = -2; a < 3; a++)
          for (let b = -2; b < 3; b++) {
            let X = (Math.floor((L.x[i] + 7000) / 2) + a) * 2 - 6999,
              Z = (Math.floor((L.z[i] + 3000) / 2) + b) * 2 - 2999,
              l = hypot(X - L.x[i], Z - L.z[i]),
              k = cell(X, Z);
            if (l < 2.6 && !(far.get(k) <= l)) {
              far.set(k, l);
              m.set(k, i);
            }
          }
      }
    });
    // Für Laternen, parkierte Autos und Bäume: steht hier das Gleis?
    onRails = (X, Z) => CELLS[0].has(cell(X, Z)) || CELLS[1].has(cell(X, Z));

    // ---------- Fahrplan ----------
    const STOPS = RAIL_DATA.stops.map(([name, X, Z, outer, kind]) => ({
      name,
      outer,
      kind,
      at: LINES.map((L) => nearest(L, X, Z)),
    }));
    let PERIOD = 360;
    const PUSH = 0.95; // Anfahren und Bremsen in m/s²
    const PLAN = LINES.map((L, d) => {
      let n = L.n,
        top = new Float32Array(n),
        v = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let X = L.x[i],
          Z = L.z[i],
          k = L.kind[i],
          m = k == 3 ? 20 : k ? 16.5 : hypot(X + 21, Z + 214) < 95 ? 6.5 : X < -530 ? 6 : 11.5,
          [a, b] = along(L, Math.max(1, i - 4)),
          [c, e] = along(L, Math.min(n - 2, i + 4)),
          turn = Math.abs(atan2(a * e - b * c, a * c + b * e)) / 8;
        top[i] = Math.min(m, Math.sqrt(1.15 / Math.max(turn, 1e-4)));
      }
      // Das Tempo gilt, bis der ganze Zug vorbei ist
      for (let i = 0; i < n; i++) {
        let m = 99;
        for (let j = Math.max(0, i - 52); j <= i; j += 2) m = Math.min(m, top[j]);
        v[i] = m;
      }
      let halts = STOPS.map((h) => ({ h, s: Math.round(h.at[d] + LEN / 2) })).sort((a, b) => a.s - b.s);
      for (let h of halts) v[h.s] = 0;
      for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * PUSH));
      for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * PUSH));
      return { v, halts, arrive: new Float32Array(n), leave: new Float32Array(n) };
    });
    function timetable(extra) {
      PLAN.forEach((p, d) => {
        let t = 0,
          n = LINES[d].n;
        for (let i = 0; i < n; i++) {
          if (i) t += 2 / (p.v[i - 1] + p.v[i]);
          p.arrive[i] = t;
          let h = p.halts.find((h) => h.s == i);
          if (h) t += DWELL + (extra[h.h.name] || 0);
          p.leave[i] = t;
        }
        p.total = t;
      });
    }
    // Kreuzen nur, wo zwei Gleise liegen: bei Liebegg, im Güterbahnhof, in der Stadt und in Notkersegg. Der Takt folgt aus der Fahrzeit durch den Ruckhaldetunnel (Liebegg bis Güterbahnhof), der Aufenthalt in St. Gallen gleicht den Rest aus
    const meetAt = (d, i) => {
        let p = PLAN[d],
          s = Math.min(LINES[d].n - 1, Math.round(i + LEN / 2)),
          h = p.halts.find((h) => Math.abs(h.s - s) < 8);
        if (h) s = h.s;
        return (p.arrive[s] + p.leave[s]) / 2;
      },
      apart = (i) => meetAt(0, i) - meetAt(1, twin[i]);
    const passing = [nearest(EAST, -610, 1822), STOPS[2].at[0], STOPS.at(-1).at[0]],
      rest = (a, b) => {
        let d = (apart(b) - apart(a)) % PERIOD;
        return ((PERIOD - d) % PERIOD) / 2;
      };
    timetable({});
    PERIOD = apart(passing[1]) - apart(passing[0]);
    const pause = {};
    pause['St. Gallen'] = rest(passing[1], passing[2]);
    timetable(pause);
    const START = [0, ((apart(passing[0]) % PERIOD) + PERIOD) % PERIOD];
    // Stelle und Tempo zu einer Fahrzeit
    function atTime(d, tau, o) {
      let p = PLAN[d],
        lo = 0,
        hi = LINES[d].n - 1;
      while (lo < hi) {
        let m = (lo + hi + 1) >> 1;
        if (p.arrive[m] <= tau) lo = m;
        else hi = m - 1;
      }
      if (tau < p.leave[lo] || lo >= LINES[d].n - 1) {
        o.s = lo;
        o.v = 0;
        o.halt = p.halts.find((h) => h.s == lo) || null;
        o.rest = p.leave[lo] - tau;
        return;
      }
      let t = tau - p.leave[lo],
        a = p.v[lo],
        b = p.v[lo + 1],
        k = (b * b - a * a) / 2;
      o.s = Math.min(lo + 1, lo + a * t + (k * t * t) / 2);
      o.v = a + k * t;
      o.halt = null;
      o.rest = 0;
    }

    // ---------- Züge ----------
    const NAMES = [
      'Waldegg',
      'Solitüde',
      'Ebenalp',
      'Hoher Kasten',
      'Dreilinden',
      'Kronberg',
      'Säntis',
      'Hohe Buche',
      'Vögelinsegg',
      'Gäbris',
      'Fähnern',
    ];
    const RED = 0xdb1f26,
      DEEP = 0xb5161d,
      BLACK = 0x14191d,
      GREY = 0xd9dddd,
      YELLOW = 0xf4c316,
      SEC = [
        [0.34, 1.12],
        [0.5, 1.19],
        [1.3, HALF],
        [2.62, HALF],
        [2.78, 1.19],
        [3.2, 1.09],
        [3.42, 0.86],
        [3.5, 0.3],
      ];
    const wide = (y) => {
      let i = 1;
      while (i < SEC.length - 1 && SEC[i][0] < y) i++;
      let [a, u] = SEC[i - 1],
        [b, w] = SEC[i];
      return u + (w - u) * Math.max(0, Math.min(1, (y - a) / (b - a)));
    };
    // Wagenteile: Länge, Achsen ab Teilmitte, Türen und Fenster von vorne [von,bis]; 0 Kopf, 1 kurzer Mittelteil, 2 Teil vor der Zugmitte
    const PARTS = [
      {
        len: 11.28,
        axles: [-2.75, -0.85],
        door: 7.43,
        wins: [
          [2.5, 3.5],
          [3.65, 5.05],
          [5.15, 6.5],
          [8.4, 9.75],
          [9.85, 11.1],
        ],
      },
      {
        len: 3.77,
        axles: [-0.95, 0.95],
        wins: [
          [0.12, 1.85],
          [1.95, 3.65],
        ],
      },
      {
        len: 9.36,
        axles: [1.49, 3.39],
        door: 3.05,
        wins: [
          [0.15, 2.1],
          [4, 5.6],
          [5.7, 7.3],
          [7.4, 9.2],
        ],
      },
    ];
    // Front: Rücklage der Scheibe nach Höhe, Rundung im Grundriss
    const NOSE = [
        [0.34, 0.3],
        [0.55, 0.08],
        [0.98, 0],
        [1.16, 0.22],
        [1.6, 0.42],
        [2.2, 0.68],
        [2.78, 0.95],
        [3.2, 1.16],
        [3.42, 1.4],
      ],
      PLAN_X = [
        [1, 1.15],
        [0.985, 0.62],
        [0.9, 0.24],
        [0.6, 0.05],
        [0.25, 0],
        [-0.25, 0],
        [-0.6, 0.05],
        [-0.9, 0.24],
        [-0.985, 0.62],
        [-1, 1.15],
      ];
    const setBack = (y) => {
      let i = 1;
      while (i < NOSE.length - 1 && NOSE[i][0] < y) i++;
      let [a, u] = NOSE[i - 1],
        [b, w] = NOSE[i];
      return u + ((w - u) * (y - a)) / (b - a);
    };
    const shapes = {},
      clear = new T.MeshStandardMaterial({
        color: 0x26343c,
        transparent: true,
        opacity: 0.74,
        roughness: 0.15,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      dark = new T.MeshStandardMaterial({ color: 0x26323a, roughness: 0.25, side: T.DoubleSide }),
      FAR = DETAIL.big ? 90 : 0;
    function carShape(part, tail, yellow) {
      return (shapes[part + '|' + tail + yellow] ||= (() => {
        let P = PARTS[part],
          b = bodywork(),
          g = bodywork(),
          hl = P.len / 2,
          at = (d) => d - hl,
          zs = part ? -hl : at(2.35);
        let strip = (c, y, Y, z, Z, o = 0, only = 0, q = b) =>
          q.side(
            c,
            [
              [z, y, wide(y) + o],
              [z, Y, wide(Y) + o],
              [Z, Y, wide(Y) + o],
              [Z, y, wide(y) + o],
            ],
            only,
          );
        strip(DEEP, 0.34, 0.5, zs, hl);
        strip(RED, 0.5, 1.3, zs, hl);
        strip(0xf2f2ee, 2.62, 2.78, zs, hl);
        if (yellow) strip(YELLOW, 2.63, 2.77, zs, hl, 0.006);
        strip(RED, 2.78, 3.2, zs, hl);
        strip(RED, 3.2, 3.42, zs, hl);
        strip(DEEP, 3.42, 3.5, zs, hl);
        b.flat(0xa81a20, [-0.3, 3.5, zs], [0.3, 3.5, zs], [0.3, 3.5, hl], [-0.3, 3.5, hl]);
        // Fensterband: schwarze Pfosten, dazwischen Glas
        let holes = [...P.wins];
        if (P.door) holes.push([P.door - 0.8, P.door + 0.8]);
        holes.sort((a, c) => a[0] - c[0]);
        let from = part ? 0 : 2.35;
        for (let [a, c] of [...holes, [P.len, P.len]]) {
          if (a > from) strip(BLACK, 1.3, 2.62, at(from), at(a));
          from = c;
        }
        for (let [a, c] of P.wins) {
          strip(0xffffff, 1.3, 2.62, at(a), at(c), -0.01, 0, g);
          strip(BLACK, 1.3, 1.38, at(a), at(c), 0.004);
          strip(BLACK, 2.5, 2.62, at(a), at(c), 0.004);
        }
        // Türen: zwei hellgraue Flügel mit hohem Glas
        if (P.door)
          for (let e of [-0.4, 0.4]) {
            let z = at(P.door) + e;
            strip(GREY, 0.42, 0.62, z - 0.385, z + 0.385, 0.012);
            strip(GREY, 2.5, 2.6, z - 0.385, z + 0.385, 0.012);
            for (let k of [-0.33, 0.33]) strip(GREY, 0.42, 2.6, z + k - 0.06, z + k + 0.06, 0.012);
            strip(0xffffff, 0.62, 2.5, z - 0.3, z + 0.3, 0.004, 0, g);
          }
        // Innenraum: Boden, Decke mit Licht, Sitze
        b.block(0x5a5d60, 0, 0.4, (zs + hl) / 2, 2.2, 0.06, hl - zs);
        b.block(0xe9e6da, 0, 2.66, (zs + hl) / 2, 2, 0.05, hl - zs);
        if (DETAIL.big)
          for (let d = part ? 0.7 : 3.6; d < P.len - 0.4; d += 0.92)
            if (!P.door || Math.abs(d - P.door) > 1.25)
              for (let s of [-1, 1]) {
                b.block(0x3f4a58, s * 0.72, 0.98, at(d), 0.78, 0.12, 0.46);
                b.block(0x3f4a58, s * 0.72, 1.36, at(d) + 0.24, 0.78, 0.78, 0.1);
                b.block(0xb5232a, s * 0.72, 1.72, at(d) + 0.24, 0.7, 0.12, 0.12);
              }
        // Dach: Geräte unter hellen Hauben
        if (part == 1) b.block(0xc9cccc, 0, 3.58, 0, 1.5, 0.2, 2.4);
        else {
          b.block(0xc9cccc, 0, 3.6, part ? -0.6 : 1.6, 1.6, 0.24, part ? 4.6 : 3.4);
          b.block(0x6e7476, 0, 3.66, part ? 3 : -1.2, 1.3, 0.3, 1.3);
          for (let i = 0; i < 4; i++)
            b.block(0x2c3033, 0, 3.73, (part ? -0.6 : 1.6) + (i - 1.5) * 0.7, 1.2, 0.02, 0.4);
        }
        // Drehgestell und Räder
        let mid = (P.axles[0] + P.axles[1]) / 2;
        b.pair(0x23272a, 1.09, 0.42, mid, 0.24, 0.26, 2.5);
        b.block(0x23272a, 0, 0.36, mid, 1.7, 0.3, 2.3);
        b.wheels(0.66, 0.33, P.axles, 0.14);
        b.pair(DEEP, 1.19, 0.6, mid, 0.03, 0.1, 2.9);
        // Übergang: dunkler Rahmen an den Enden
        for (let z of part ? [-hl, hl] : [hl])
          b.flat(BLACK, [-1.15, 0.4, z], [1.15, 0.4, z], [1.05, 3.3, z], [-1.05, 3.3, z]);
        if (!part) {
          let pt = (i, k) => {
            let y = NOSE[i][0],
              [f, d] = PLAN_X[k];
            return [f * (wide(y) - (i < 1 ? 0.05 : 0)), y, -hl + NOSE[i][1] + d * (1 + i * 0.02)];
          };
          for (let i = 0; i < NOSE.length - 1; i++) {
            let y = NOSE[i][0];
            for (let k = 0; k < PLAN_X.length - 1; k++) {
              let edge = k < 1 || k > 7,
                c =
                  y < 0.98
                    ? y < 0.5
                      ? DEEP
                      : RED
                    : y >= 3.2
                      ? edge
                        ? RED
                        : BLACK
                      : y < 1.16 || edge || k < 2 || k > 6
                        ? BLACK
                        : 0x2b3a43;
              b.flat(c, pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k));
            }
            // Seite zwischen Front und erstem Fenster
            for (let [k, s] of [
              [0, 1],
              [9, -1],
            ]) {
              let A = pt(i, k),
                B = pt(i + 1, k),
                c = y < 1.16 ? (y < 0.5 ? DEEP : RED) : y < 2.78 ? BLACK : RED;
              b.flat(c, A, B, [s * wide(B[1]), B[1], zs], [s * wide(A[1]), A[1], zs]);
            }
          }
          b.flat(RED, pt(8, 0), pt(8, 9), [-wide(3.42), 3.42, zs], [wide(3.42), 3.42, zs]);
          b.block(0x2c3033, 0, 0.3, -hl + 0.55, 1.9, 0.16, 0.5);
          // Lüftungsschlitze, Scheibenwischer, Lichter
          for (let i = 0; i < 4; i++)
            strip(0x5a0d12, 2.9 + i * 0.08, 2.93 + i * 0.08, at(1.75), at(2.6), 0.006);
          b.block(0x0a0c0d, 0.2, 1.5, -hl + 0.33, 0.9, 0.03, 0.03, 0);
          for (let s of [-1, 1]) {
            let z = (y) => -hl + setBack(y) + 0.05;
            if (tail) {
              b.block(0xe01b12, s * 0.86, 1.08, z(1.08) + 0.08, 0.26, 0.1, 0.1);
              b.block(0xe01b12, s * 0.3, 3.06, z(3.06) - 0.06, 0.1, 0.06, 0.06);
            } else {
              b.block(LAMP, s * 0.86, 1.08, z(1.08) + 0.08, 0.2, 0.1, 0.1);
              b.block(LAMP, s * 0.6, 1.07, z(1.07), 0.14, 0.08, 0.08);
            }
          }
          if (!tail) b.block(LAMP, 0, 3.3, -hl + 1.2, 0.14, 0.08, 0.08);
          // Stromabnehmer: vorne oben, hinten abgelegt
          let z0 = at(3.3),
            arm = (y, z, Y, Z) => {
              for (let s of [-1, 1]) {
                let w = 0.035;
                b.flat(
                  0x26292b,
                  [s * 0.28 - w, y, z],
                  [s * 0.28 + w, y, z],
                  [s * 0.1 + w, Y, Z],
                  [s * 0.1 - w, Y, Z],
                );
                b.flat(
                  0x26292b,
                  [s * 0.28, y - w, z],
                  [s * 0.28, y + w, z],
                  [s * 0.1, Y + w, Z],
                  [s * 0.1, Y - w, Z],
                );
              }
            };
          b.block(0x3a3f42, 0, 3.62, z0, 1.2, 0.12, 1.1);
          if (tail)
            (arm(3.72, z0 + 0.5, 3.86, z0 - 1),
              arm(3.86, z0 - 1, 3.92, z0 + 0.3),
              b.block(0x26292b, 0, 3.95, z0 + 0.35, 1.5, 0.05, 0.3));
          else
            (arm(3.7, z0 - 0.4, 4.6, z0 + 1),
              arm(4.6, z0 + 1, WIRE - 0.06, z0 - 0.1),
              b.block(0x26292b, 0, WIRE - 0.05, z0 - 0.1, 1.5, 0.05, 0.07),
              b.block(0x26292b, 0, WIRE - 0.05, z0 + 0.2, 1.5, 0.05, 0.07));
        }
        return { body: b.done(), glass: g.done() };
      })());
    }
    // Offene Türen: dunkler Eingang, Flügel zur Seite geschoben
    function doorShape(part, s) {
      return (shapes['door' + part + s] ||= (() => {
        let b = bodywork(),
          z = PARTS[part].door - PARTS[part].len / 2,
          q = (c, y, Y, a, e, o) =>
            b.side(
              c,
              [
                [a, y, wide(y) + o],
                [a, Y, wide(Y) + o],
                [e, Y, wide(Y) + o],
                [e, y, wide(y) + o],
              ],
              s,
            );
        q(0x2a2f33, 0.42, 2.6, z - 0.78, z + 0.78, 0.02);
        q(0xfff0cf, 2.42, 2.56, z - 0.7, z + 0.7, 0.024);
        q(0x6b6e70, 0.42, 0.52, z - 0.78, z + 0.78, 0.03);
        for (let e of [-1.14, 1.14]) {
          q(GREY, 0.44, 2.58, z + e - 0.38, z + e + 0.38, 0.05);
          q(0x2a363e, 0.64, 2.48, z + e - 0.28, z + e + 0.28, 0.056);
        }
        return b.done();
      })());
    }
    // Schriften: [Ecken, Ausschnitt] auf einer Bildtafel je Zug
    const FRONT = [0, 0, 700, 128],
      MARK = [768, 0, 1024, 128],
      LOGO = [0, 130, 768, 254],
      SIDE = [0, 258, 512, 382],
      NAME = [512, 258, 1024, 382],
      NUMS = [
        [0, 390, 200, 510],
        [256, 390, 456, 510],
      ];
    function textShape(list) {
      let p = [],
        u = [];
      for (let [a, b, c, d, [l, t, r, o]] of list)
        for (let [q, s, e] of [
          [a, l, o],
          [b, r, o],
          [c, r, t],
          [a, l, o],
          [c, r, t],
          [d, l, t],
        ]) {
          p.push(...q);
          u.push(s / 1024, 1 - e / 512);
        }
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
      g.computeVertexNormals();
      return g;
    }
    function signShape(part, yellow) {
      return (shapes['sign' + part + yellow] ||= (() => {
        let hl = PARTS[part].len / 2,
          out = [],
          side = (s, d, y, l, h, uv, e = 0.016) => {
            let z = d - hl,
              a = z + (s * l) / 2,
              b = z - (s * l) / 2,
              lo = y - h / 2,
              hi = y + h / 2;
            out.push([
              [s * (wide(lo) + e), lo, a],
              [s * (wide(lo) + e), lo, b],
              [s * (wide(hi) + e), hi, b],
              [s * (wide(hi) + e), hi, a],
              uv,
            ]);
          };
        let front = (w, lo, hi, uv, X = 0) => {
          let z = (y) => -hl + setBack(y) - 0.03;
          out.push([
            [X + w / 2, lo, z(lo)],
            [X - w / 2, lo, z(lo)],
            [X - w / 2, hi, z(hi)],
            [X + w / 2, hi, z(hi)],
            uv,
          ]);
        };
        if (part == 1) for (let s of [-1, 1]) side(s, 2.8, 2.34, 1.15, 0.28, SIDE);
        else
          for (let s of [-1, 1]) {
            side(s, part ? 7 : 5.1, 1, 2.5, 0.4, LOGO);
            if (!part) side(s, 2.35, 0.98, 0.95, 0.23, NAME);
          }
        if (!part) {
          front(1.35, 2.84, 3.1, FRONT);
          front(0.58, 0.62, 0.9, MARK);
          front(0.34, 0.74, 0.94, NUMS[+yellow], 0.74);
        }
        return textShape(out);
      })());
    }
    function paint(m, r) {
      let g = m.sign.map.image.getContext('2d'),
        f = (x, y, w, h, c) => {
          g.fillStyle = c;
          g.fillRect(x, y, w, h);
        },
        mark = (x, y, h) => {
          let w = h * 1.75;
          g.lineWidth = h * 0.07;
          g.strokeStyle = g.fillStyle = '#fff';
          g.beginPath();
          g.moveTo(x + h * 0.3, y);
          g.lineTo(x + w, y);
          g.lineTo(x + w - h * 0.3, y + h);
          g.lineTo(x, y + h);
          g.closePath();
          g.stroke();
          g.font = 'italic bold ' + h * 0.82 + 'px Arial';
          g.fillText('AB', x + h * 0.36, y + h * 0.54);
        };
      g.clearRect(0, 0, 1024, 512);
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      f(...FRONT.slice(0, 2), 700, 128, '#0b0f12');
      g.fillStyle = '#f4f8f2';
      g.font = 'bold 96px Arial';
      g.fillText(r.ref + '  ' + r.dest, 24, 68, 655);
      mark(790, 18, 92);
      mark(10, 154, 76);
      g.font = '600 66px Arial';
      g.fillStyle = '#fff';
      g.fillText('Appenzeller Bahnen', 170, 194, 590);
      f(0, 258, 512, 124, '#0b0f12');
      g.fillStyle = '#ffb53a';
      g.font = 'bold 78px Arial';
      g.fillText(r.ref, 14, 322);
      g.font = 'bold 62px Arial';
      g.fillText(r.dest, 178, 322, 320);
      g.fillStyle = '#fff';
      g.font = '600 74px Arial';
      g.fillText(NAMES[r.unit], 520, 322, 490);
      g.font = 'bold 78px Arial';
      g.fillText(4001 + r.unit, 4, 452, 190);
      g.fillText(4101 + r.unit, 260, 452, 190);
      m.sign.map.needsUpdate = true;
    }
    const TRAIN = {
      key: 'bus',
      bit: 4,
      kind: 'tango',
      name: 'Zug der Appenzeller Bahnen',
      wid: HALF * 2,
      hw: HALF,
      hgt: 3.7,
      wb: 4,
      acc: 1,
      top: 17,
      turn: 0,
      bite: 0,
      quick: 1,
      grip: 6,
      brake: 3,
      cam: 16,
      tone: 0.3,
      rear: 5,
    };
    const ORDER = [0, 1, 2, 2, 1, 0],
      BUSY = { path: [], hold: [], stuck: 0, wait: 0, from: 0, to: 0, at: 0, back: 0, rub: 0 },
      fold = new T.BoxGeometry(2.12, 2.85, 1),
      foldMat = new T.MeshStandardMaterial({ color: 0x2d3134, roughness: 0.9 }),
      pool = [];
    // Ein Zug aus sechs Teilen; die hintere Hälfte ist die gedrehte vordere. Jedes Teil gilt dem Verkehr und den Passanten als Fahrzeug (fleet)
    function newModel() {
      let sign = new T.MeshBasicMaterial({
          map: tex(1024, 512, () => {}, true),
          transparent: true,
          depthWrite: false,
        }),
        m = { sign, root: new T.Group(), run: null, inFleet: false };
      S.add(m.root);
      m.cars = ORDER.map((part, i) => {
        let P = PARTS[part],
          g = new T.Group(),
          hl = P.len / 2,
          mesh3 = (geo, mt) => {
            let o = new T.Mesh(geo, mt);
            g.add(o);
            return o;
          };
        m.root.add(g);
        let body = mesh3(carShape(part, i > 2, false).body, paintwork),
          glass = mesh3(carShape(part, i > 2, false).glass, dark),
          text = mesh3(signShape(part, false), sign);
        shadow(g, 4, P.len * 1.16);
        body.castShadow = false;
        let doors = P.door
          ? [1, -1].map((s) => {
              let o = mesh3(doorShape(part, s), paintwork);
              o.visible = false;
              return o;
            })
          : null;
        return {
          part,
          g,
          body,
          glass,
          text,
          doors,
          ve: {
            type: { ...TRAIN, len: P.len, hl },
            group: new T.Group(),
            x: 9e4,
            z: 9e4,
            a: 0,
            v: 0,
            y: null,
            ai: BUSY,
            left: 1,
            rail: m,
          },
        };
      });
      m.cars.forEach((c, i) => {
        if (i) c.ve.front = m.cars[0].ve;
      });
      m.lead = m.cars[0].ve;
      m.folds = new T.InstancedMesh(fold, foldMat, 5);
      m.folds.frustumCulled = false;
      m.root.add(m.folds);
      return m;
    }
    function dress(m, r) {
      m.run = r;
      r.model = m;
      paint(m, r);
      m.root.visible = true;
      m.cars.forEach((c, i) => {
        let y = r.dir ? i > 2 : i < 3,
          s = carShape(c.part, i > 2, y);
        c.body.geometry = s.body;
        c.glass.geometry = s.glass;
        c.text.geometry = signShape(c.part, y);
      });
      m.lead.type.name = r.ref + ' nach ' + r.dest;
      m.lead.line = {
        L: { colour: r.ref == 'S21' ? '#089690' : '#b41d8e', stops: r.stops },
        ref: r.ref,
        dest: r.dest,
        s: 0,
        wait: 0,
        served: null,
      };
    }
    function undress(m) {
      if (m.run) m.run.model = null;
      m.run = null;
      m.root.visible = false;
      leaveFleet(m);
    }
    function leaveFleet(m) {
      if (!m.inFleet) return;
      m.inFleet = false;
      for (let c of m.cars) {
        let k = fleet.indexOf(c.ve);
        if (k >= 0) fleet.splice(k, 1);
      }
    }
    // Teile auf das Gleis stellen: Drehgestelle stehen auf der Mitte, die Gelenke folgen den kurzen Mittelteilen
    const A = new T.Vector3(),
      B = new T.Vector3(),
      D = new T.Vector3(),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      Q2 = new T.Quaternion(),
      ONE = new T.Vector3(1, 1, 0.66),
      vec = (v, q) => v.set(q[0], q[1], q[2]);
    function setCar(c, i, X, Y, Z, v) {
      let a = atan2(D.x, -D.z),
        p = Math.asin(Math.max(-1, Math.min(1, D.y))),
        back = i > 2;
      c.g.position.set(X, Y, Z);
      c.g.rotation.set(back ? -p : p, -a + (back ? PI : 0), 0, 'YXZ');
      Object.assign(c.ve, { x: X, z: Z, a, v, y: Y });
    }
    function pose(m, r) {
      let L = LINES[r.dir],
        s = r.s,
        v = r.v,
        c = m.cars,
        J = (pose.J ||= [0, 1, 2, 3].map(() => new T.Vector3()));
      for (let [i, at, a, b] of [
        [1, 13.74, 0, 1],
        [4, 38.86, 2, 3],
      ]) {
        vec(A, spot(L, s - at + 1.2));
        vec(B, spot(L, s - at - 1.2));
        D.subVectors(A, B).normalize();
        vec(B, spot(L, s - at));
        J[a].copy(B).addScaledVector(D, 2.19);
        J[b].copy(B).addScaledVector(D, -2.19);
        setCar(c[i], i, B.x, B.y, B.z, v);
      }
      for (let [i, at, j, o, f] of [
        [0, 3.85, 0, -1.79, 1],
        [2, 23.36, 1, 2.44, -1],
        [3, 29.24, 2, -2.44, 1],
        [5, 48.75, 3, 1.79, -1],
      ]) {
        vec(A, spot(L, s - at));
        D.subVectors(A, J[j]).multiplyScalar(f).normalize();
        setCar(c[i], i, A.x + D.x * o, A.y + D.y * o, A.z + D.z * o, v);
      }
      // Im Tunnel und jenseits der Karte bleibt ein Teil unsichtbar
      c.forEach((q, i) => {
        let n = Math.round(s - [5.64, 13.74, 20.92, 31.68, 38.86, 46.96][i]),
          on =
            n > 0 &&
            n < L.n - 1 &&
            (L.kind[n] != 3 || L.kind[Math.max(0, n - 7)] != 3 || L.kind[Math.min(L.n - 1, n + 7)] != 3) &&
            q.ve.x < 2253 &&
            q.ve.z < 2983;
        q.g.visible = on;
        if (!on || L.kind[n] == 2) {
          q.ve.hidden = !on;
          q.ve.x = 9e4;
        } else q.ve.hidden = false;
        if (!on) return;
        let d = hypot(q.g.position.x - C.position.x, q.g.position.z - C.position.z);
        q.glass.material = d < FAR ? clear : dark;
        q.text.visible = d < 200;
      });
      for (let i = 0; i < 5; i++) {
        let p = c[i],
          q = c[i + 1],
          h1 = p.ve.type.hl * (i > 2 ? -1 : 1),
          h2 = q.ve.type.hl * (i > 1 ? 1 : -1);
        A.set(0, 1.9, h1).applyEuler(p.g.rotation).add(p.g.position);
        B.set(0, 1.9, h2).applyEuler(q.g.rotation).add(q.g.position);
        Q.copy(p.g.quaternion);
        Q2.copy(q.g.quaternion);
        if (i == 2) Q2.multiply(D2);
        A.add(B).multiplyScalar(0.5);
        Q.slerp(Q2, 0.5);
        ONE.z = i == 2 ? 1.5 : 0.72;
        if (!p.g.visible || !q.g.visible) A.y -= 500;
        M.compose(A, Q, ONE);
        m.folds.setMatrixAt(i, M);
      }
      m.folds.instanceMatrix.needsUpdate = true;
    }
    const D2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI);

    // ---------- Fahrbetrieb ----------
    const runs = new Map(),
      near = [],
      now = {};
    let clock = (Date.now() / 1000) % 86400,
      spawnNext = 0;
    function addRun(d, k, tau) {
      let n = ((k % 22) + 22) % 22,
        long = n % 2 == 0,
        r = {
          key: d + '|' + k,
          dir: d,
          k,
          tau,
          rate: 1,
          s: 0,
          v: 0,
          halt: null,
          rest: 0,
          hold: null,
          model: null,
          ringNext: 0,
          block: 0,
          foe: null,
          late: 0,
          ref: long ? 'S21' : 'S22',
          dest: d ? (long ? 'Appenzell' : 'Teufen AR') : 'Trogen',
          unit: (n * 3 + d * 5) % 11,
        };
      r.stops = PLAN[d].halts.map((h) => ({ name: h.h.name, s: h.s }));
      atTime(d, tau, r);
      runs.set(r.key, r);
      return r;
    }
    const due = (r) => clock - (r.k * PERIOD + START[r.dir]),
      middle = (r) => spot(LINES[r.dir], r.s - LEN / 2),
      distance = (r) => {
        let m = 1e9;
        for (let q of [0, LEN / 2, LEN]) {
          let p = spot(LINES[r.dir], r.s - q);
          m = Math.min(m, hypot(p[0] - game.x, p[2] - game.z));
        }
        return m;
      };
    function spawn() {
      for (let d of [0, 1]) {
        let p = PLAN[d].total,
          k1 = Math.floor((clock - START[d]) / PERIOD),
          k0 = Math.ceil((clock - START[d] - p) / PERIOD);
        for (let k = k0; k <= k1; k++)
          if (!runs.has(d + '|' + k) && !(done.get(d) >= k)) addRun(d, k, clock - k * PERIOD - START[d]);
      }
    }
    const done = new Map();
    // Freie Strecke vor der Zugspitze: Fahrzeuge, Spielfigur
    function clearAhead(r, reach) {
      let L = LINES[r.dir],
        p = spot(L, r.s),
        list = [];
      r.foe = null;
      for (let ve of fleet)
        if (
          !ve.rail &&
          !(ve === game.ride && game.passenger) &&
          Math.abs(ve.x - p[0]) < reach + 16 &&
          Math.abs(ve.z - p[2]) < reach + 16 &&
          !(Math.abs((ve.y ?? game.ground(ve.x, ve.z)) - p[1]) > 2.5)
        )
          list.push(ve);
      let foot =
        !game.drive && hypot(game.x - p[0], game.z - p[2]) < reach + 3 && Math.abs(feet() - p[1]) < 2.5;
      if (!list.length && !foot) return reach;
      for (let e = 0.4; e < reach; e += 1.1) {
        let q = spot(L, r.s + e);
        if (foot && hypot(game.x - q[0], game.z - q[2]) < HALF + 0.5) {
          r.foe = 'player';
          return Math.max(0, e - 1.6);
        }
        for (let ve of list)
          if (rectDistance(ve, q[0], q[2]) < HALF + 0.08) {
            let i = Math.round(r.s + e),
              [u, w] = along(L, Math.min(L.n - 2, i)),
              go = Math.max(0, ve.v * (u * sin(ve.a) - w * cos(ve.a)));
            r.foe = ve;
            return Math.max(0, e - 1.9) + go * 1.1;
          }
      }
      return reach;
    }
    // Wer das Gleis versperrt: Verkehr anderswo einsetzen, verlassene Wagen nach einer Weile neben das Gleis schieben
    function unblock(r) {
      let ve = r.foe;
      if (!ve || ve === 'player' || ve === game.ride || ve.front) return;
      if (ve.ai) {
        if (!seenCar(ve.x, ve.z, ve.a, ve.type.hl) || r.block > 11) {
          r.block = 0;
          if (!enterTraffic(ve, false)) {
            releaseTraffic(ve);
            ve.x = 9e4;
            ve.z = 9e4;
          }
        }
        return;
      }
      if (r.block < 18) return;
      let i = nearest(LINES[r.dir], ve.x, ve.z),
        [u, w] = along(LINES[r.dir], i),
        X = LINES[r.dir].x[i],
        Z = LINES[r.dir].z[i],
        A = atan2(u, -w);
      for (let o = 2.6; o < 9; o += 0.4)
        for (let s of [1, -1]) {
          let a = X - w * o * s,
            b = Z + u * o * s;
          if (!onRails(a, b) && poseFree(ve, a, b, A)) {
            Object.assign(ve, { x: a, z: b, a: A });
            if (ve === ownCar) {
              game.cx = a;
              game.cz = b;
              game.ca = A;
            }
            r.block = 0;
            return;
          }
        }
      r.block = 0;
    }
    function drive1(r, dt) {
      let L = LINES[r.dir],
        close = r.model && r.model.inFleet,
        d = 1e9,
        want = 1,
        plan = due(r);
      r.late = plan - r.tau;
      // Ausser Sicht holt jeder Zug seinen Fahrplan wieder ein
      if (Math.abs(r.late) > 0.5 && !(game.passenger?.rail?.run === r) && !r.model) {
        let o = {};
        atTime(r.dir, plan, o);
        let p = spot(L, o.s - LEN / 2);
        if (
          hypot(p[0] - game.x, p[2] - game.z) > NEAR + 80 &&
          ![...runs.values()].some((q) => q !== r && q.dir == r.dir && Math.abs(q.s - o.s) < LEN + 15)
        ) {
          r.tau = plan;
          r.rate = 1;
          r.hold = null;
        }
      }
      // Einspurige Abschnitte: erst hinein, wenn kein Gegenzug drin ist
      let stop = (r.v * r.v) / 2.4 + 5;
      for (let q of SINGLES) {
        let [a, b] = q[r.dir];
        if (r.s > a - 1 && r.s - LEN < b + 2) r.hold = q;
        else if (r.s < a && a - r.s < stop + 4 && r.hold !== q) {
          let busy = false;
          for (let o of runs.values()) if (o.dir != r.dir && o.hold === q) busy = true;
          if (busy) d = Math.min(d, a - r.s - 2);
          else r.hold = q;
        } else if (r.hold === q && r.s - LEN >= b + 2) r.hold = null;
      }
      if (r.late > 1 || r.model)
        for (let o of runs.values())
          if (o !== r && o.dir == r.dir && o.s > r.s && o.s - LEN - r.s < 60)
            d = Math.min(d, o.s - LEN - r.s - 7);
      r.foe = null;
      let deck = L.kind[Math.round(r.s)] > 1;
      if (close && !deck && (!r.halt || r.rest < 1.5)) d = Math.min(d, clearAhead(r, (r.v * r.v) / 3 + 9));
      atTime(r.dir, r.tau, now);
      let vn = now.v;
      if (d < 0.4) want = 0;
      else if (vn > 0.1) want = Math.min(r.late > 3 ? 1.12 : 1, Math.sqrt(3 * d) / vn);
      let hard = d < (r.v * r.v) / 5 ? 4.5 : 2.2;
      r.rate =
        want < r.rate
          ? vn > 0.3
            ? Math.max(want, r.rate - (dt * hard) / vn)
            : want
          : Math.min(want, r.rate + dt / Math.max(vn, 1));
      if (now.halt && r.rest > dt * 2 && now.rest > dt * 2) r.rate = 1;
      let was = r.tau;
      r.tau += dt * r.rate;
      atTime(r.dir, r.tau, now);
      if (close && !deck && now.v > 0.05 && r.model.cars[0].g.visible) {
        let p = spot(L, now.s - 5.64);
        if (!clearPeople(r.model.lead, p[0], p[2], r.model.lead.a)) {
          r.tau = was;
          r.rate = 0;
          atTime(r.dir, was, now);
          now.v = 0;
        }
      }
      let before = r.halt;
      r.s = now.s;
      r.v = now.halt ? 0 : now.v * r.rate;
      r.halt = now.halt;
      r.rest = now.rest;
      // Läuten: beim Anfahren, vor einem Hindernis und wenn Leute nah am Gleis gehen
      if (r.model) {
        let t = performance.now();
        if (before && r.rest < 2.2 && r.rest > 0 && t > r.ringNext) {
          r.ringNext = t + 4000;
          ring(r, 2);
        }
        if (r.foe && d < 16 && t > r.ringNext) {
          r.ringNext = t + (r.v > 1 ? 2500 : 6500);
          ring(r, r.v > 1 ? 3 : 2);
        } else if (close && r.v > 2 && t > r.ringNext) {
          let q = spot(L, r.s + 6 + r.v * 1.2);
          if (
            people.some(
              (p) => p.group.visible && hypot(p.group.position.x - q[0], p.group.position.z - q[2]) < 3.4,
            ) ||
            (!game.drive && hypot(game.x - q[0], game.z - q[2]) < 4.5)
          ) {
            r.ringNext = t + 9000;
            ring(r, 2);
          }
        }
        if (r.foe && r.v < 0.3 && !r.halt) {
          r.block += dt;
          if (r.block > 3) unblock(r);
        } else r.block = 0;
      }
    }
    railwayStep = (dt) => {
      if (!dt) return;
      clock += dt;
      if (clock > spawnNext || spawnNext - clock > 5) {
        spawnNext = clock + 1;
        spawn();
      }
      near.length = 0;
      for (let r of [...runs.values()]) {
        drive1(r, dt);
        if (r.s >= LINES[r.dir].n - 2) {
          done.set(r.dir, Math.max(done.get(r.dir) ?? -1e9, r.k));
          if (r.model) undress(r.model);
          runs.delete(r.key);
          continue;
        }
        let d = distance(r),
          mine = game.passenger?.rail?.run === r;
        if (d < NEAR || mine) {
          if (!r.model) {
            let m = pool.find((m) => !m.run);
            if (!m && pool.length < 4) pool.push((m = newModel()));
            if (m) dress(m, r);
          }
        } else if (r.model && d > NEAR + 30) undress(r.model);
        let m = r.model;
        if (!m) continue;
        pose(m, r);
        if (d < 190 || mine) {
          near.push(r);
          if (!m.inFleet) {
            m.inFleet = true;
            for (let c of m.cars) fleet.push(c.ve);
          }
        } else leaveFleet(m);
        // Türen auf der Perronseite, Anzeige für die Fahrgäste
        let open =
          r.halt &&
          r.rest > 2.4 &&
          r.s == r.halt.s &&
          PLAN[r.dir].leave[r.s] - PLAN[r.dir].arrive[r.s] - r.rest > 1.2
            ? sideOf(r)
            : 0;
        for (let [i, c] of m.cars.entries())
          if (c.doors) c.doors.forEach((o, k) => (o.visible = open == (k ? -1 : 1) * (i > 2 ? -1 : 1)));
        if (m.open != !!open) {
          m.open = !!open;
          if (d < 40 && typeof sfxDoor == 'function') sfxDoor();
        }
        let b = m.lead.line;
        b.s = r.s - m.lead.type.hl + 9.5;
        b.wait = r.halt ? Math.max(0.1, r.rest) : 0;
        b.served = r.halt && r.stops.find((h) => h.s == r.halt.s);
      }
      if (game.passenger?.rail) carry();
      railSound();
    };
    // Perronseite in Fahrtrichtung: 1 rechts, -1 links; bei Mittel- und Einzelperron nach Plan
    const SIDES = { Riethüsli: [-1, 1], Birnbäumen: [-1, 1], Notkersegg: [-1, 1] };
    const sideOf = (r) => {
      let h = r.halt?.h;
      return h ? (SIDES[h.name] || [1, 1])[r.dir] : 1;
    };
    // Für den Strassenverkehr (freeAhead in traffic.js): kommt auf dem Gleis bei (X,Z) gleich ein Zug? Wer schon darauf steht, fährt weg
    railAhead = (ve, X, Z) => {
      for (let r of near) {
        let i = CELLS[r.dir].get(cell(X, Z));
        if (i === undefined || LINES[r.dir].kind[i] == 2) continue;
        let reach = r.halt ? (r.rest > 6 ? 3 : 14) : r.v * 3.5 + 10;
        if (i < r.s - 1 || i > r.s + reach) continue;
        let j = CELLS[r.dir].get(cell(ve.x, ve.z)),
          s = sin(ve.a) * ve.type.hl,
          c = cos(ve.a) * ve.type.hl,
          k = CELLS[r.dir].get(cell(ve.x + s, ve.z - c)),
          l = CELLS[r.dir].get(cell(ve.x - s, ve.z + c));
        if (j > r.s - 1 || k > r.s - 1 || l > r.s - 1) continue;
        return true;
      }
      return false;
    };

    // ---------- Mitfahren ----------
    let inside = false;
    const bus = {
        board: game.boardBus,
        ask: game.askOff,
        ride: game.rideAlong,
        camera: game.insideCamera,
        second: game.secondRide,
        help: game.busHelp,
        buttons: game.busButtons,
      },
      nearTrain = () => {
        if (game.drive || !document.getElementById('big').hidden) return null;
        let ve = nearVehicle();
        return ve?.rail ? ve : null;
      };
    const LAST = ['Notkersegg', 'Lustmühle']; // danach endet die Karte
    game.boardBus = (ve) => {
      if (!ve.rail) return bus.board(ve);
      let r = ve.rail.run;
      if (r.v > 0.4) {
        say('Der Zug fährt gerade. An der Haltestelle einsteigen.');
        return;
      }
      if (r.halt?.h.name == LAST[r.dir]) {
        say('Hier endet die Fahrt, bitte den Gegenzug nehmen.');
        return;
      }
      game.passenger = game.ride = ve;
      game.drive = true;
      game.busInside = true;
      inside = false;
      ve.off = false;
      game.v = 0;
      game.slide = game.steerNow = 0;
      game.carLook = 0;
      game.pitch = -0.3;
      carry();
      say(r.ref + ' nach ' + r.dest);
      if (typeof sfxDoor == 'function') sfxDoor();
    };
    game.askOff = () => {
      let ve = game.passenger;
      if (!ve?.rail) return bus.ask();
      let r = ve.rail.run;
      if (r.v < 0.2 && (r.halt || r.block > 3)) stepOff();
      else {
        ve.off = !ve.off;
        say(ve.off ? 'Der Zug hält an der nächsten Haltestelle' : 'Weiterfahren');
      }
    };
    game.rideAlong = (dt) => {
      if (!game.passenger?.rail) bus.ride(dt);
    };
    function carry() {
      let ve = game.passenger,
        r = ve.rail.run;
      if (!r) {
        game.passenger = game.ride = null;
        game.drive = false;
        return;
      }
      let q = ve.rail.cars[0].g.position;
      game.x = q.x;
      game.z = q.z;
      game.a = ve.a;
      game.v = r.v;
      if (r.halt && (ve.off || r.halt.h.name == LAST[r.dir])) stepOff();
    }
    function stepOff() {
      let ve = game.passenger,
        m = ve.rail,
        r = m.run,
        e = sideOf(r),
        out = null,
        last = r.halt?.h.name == LAST[r.dir];
      // Der Reihe nach vor die Türen treten, zuerst auf der Perronseite
      for (let s of [e, -e])
        for (let o of [1.95, 2.6])
          for (let d of [7.43, 19.3, 33.3, 45.2, 13, 26.3]) {
            if (out) break;
            let i = Math.round(r.s - d),
              p = beside(LINES[r.dir], i, o * s);
            if (
              ![-0.3, 0.3].some((k) => hit(p[0] + k, p[2] - 0.3) || hit(p[0] + k, p[2] + 0.3)) &&
              !collisions.some(([u, w, k]) => hypot(u - p[0], w - p[2]) < k + 0.3) &&
              !fleet.some((f) => rectDistance(f, p[0], p[2]) < 0.3)
            )
              out = [p[0], p[2], s];
          }
      if (!out && last) {
        let p = beside(LINES[r.dir], Math.round(r.s - 7.43), e * 1.95);
        out = [p[0], p[2], e];
      }
      if (!out) {
        say('Hier ist kein Platz zum Aussteigen');
        ve.off = true;
        return;
      }
      game.passenger = game.ride = null;
      game.drive = false;
      ve.off = false;
      [game.x, game.z] = out;
      levelReset();
      game.a = ve.a + (out[2] * PI) / 2;
      game.slide = game.steerNow = game.v = 0;
      game.pitch = 0;
      game.busInside = false;
      game.keys = {};
      say(last ? 'Endstation dieser Karte, bitte aussteigen' : 'Ausgestiegen');
      if (typeof sfxDoor == 'function') sfxDoor();
    }
    game.secondRide = () => {
      if (game.passenger?.rail) {
        inside = !inside;
        game.pitch = inside ? -0.1 : -0.3;
        game.carLook = 0;
      } else if (nearTrain()) game.boardBus(nearTrain());
      else bus.second();
    };
    game.busHelp = () =>
      game.passenger?.rail
        ? '<strong>E</strong>　Aussteigen　　<strong>F</strong>　' +
          (inside ? 'Ansicht von aussen' : 'Ansicht von vorne')
        : nearTrain()
          ? '<strong>E</strong>　Mitfahren'
          : bus.help();
    game.busButtons = (e, f) => {
      bus.buttons(e, f);
      if (!game.passenger && nearTrain()) f.style.display = 'none';
    };
    // Kamera: über dem Zug oder an der Frontscheibe; im Tunnel immer vorne
    game.insideCamera = () => {
      let m = game.passenger?.rail;
      if (!m) return bus.camera();
      let r = m.run,
        L = LINES[r.dir],
        i = Math.max(0, Math.min(L.n - 1, Math.round(r.s))),
        deep = L.kind[i] == 3 || L.kind[Math.max(0, i - 16)] == 3;
      game.carLook = Math.max(inside || deep ? -1.5 : -PI, Math.min(inside || deep ? 1.5 : PI, game.carLook));
      if (r.v > 1 && performance.now() - lastLook > 1800 && (inside || deep)) game.carLook *= 0.96;
      let g = m.cars[0].g;
      if (inside || deep) {
        let q = spot(L, r.s + 0.15),
          [u, w] = along(L, Math.min(L.n - 2, i + 3));
        C.position.set(q[0], q[1] + 2.35, q[2]);
        C.rotation.set(
          Math.max(-0.7, Math.min(0.5, game.pitch + (inside ? 0.1 : 0.3))) + g.rotation.x,
          -(atan2(u, -w) + game.carLook),
          0,
          'YXZ',
        );
      } else {
        let yaw = game.a + game.carLook,
          d = 15;
        C.position.set(
          game.x - sin(yaw) * d,
          Math.max(
            g.position.y + 7.4 - game.pitch * 3,
            game.ground(game.x - sin(yaw) * d, game.z + cos(yaw) * d) + 1.5,
          ),
          game.z + cos(yaw) * d,
        );
        C.rotation.set(game.pitch, -yaw, 0, 'YXZ');
      }
      tube.visible = deep;
      sky.position.copy(C.position);
      leafClear.value = inside || deep ? 1 : 16;
      hero.group.visible = false;
      game.camDistance = 0;
      game.camHeading = game.a;
    };

    // ---------- Klang ----------
    let roll = null,
      hum = null,
      soundNext = 0;
    function ring(r, n) {
      if (!playing()) return;
      let p = spot(LINES[r.dir], r.s),
        vol = 0.05 * nearness(p[0], p[2], 75);
      if (game.passenger?.rail?.run === r) vol = 0.022;
      if (vol < 0.0015) return;
      let t = audio.currentTime;
      for (let i = 0; i < n; i++)
        for (let [f, w, l] of [
          [1318, 1, 0.9],
          [2636, 0.5, 0.5],
          [3470, 0.22, 0.3],
        ])
          tone(sfxBus, 'sine', f, t + i * 0.26, 0.02, vol * w, { r: l, a: 0.002 });
    }
    function railSound() {
      let t = performance.now();
      if (t < soundNext || !playing()) return;
      soundNext = t + 90;
      if (!roll) {
        roll = noiseLoop('lowpass', 260, 0.6);
        hum = noiseLoop('bandpass', 620, 3);
      }
      let best = 0,
        sp = 0;
      for (let r of near) {
        if (!r.model) continue;
        for (let c of r.model.cars) {
          let l = c.ve.hidden ? 0 : nearness(c.ve.x, c.ve.z, 60);
          if (l > best) {
            best = l;
            sp = r.v;
          }
        }
        if (game.passenger?.rail === r.model) {
          best = 0.5;
          sp = r.v;
        }
      }
      let at = audio.currentTime,
        k = Math.min(1, sp / 12);
      roll.g.gain.setTargetAtTime(best * k * 0.16, at, 0.15);
      hum.g.gain.setTargetAtTime(best * k * 0.035, at, 0.15);
      hum.b.frequency.setTargetAtTime(330 + sp * 42, at, 0.2);
    }

    // ---------- Gleis, Fahrleitung und Haltestellen je Kachel ----------
    const bed = withGrit(
        new T.MeshStandardMaterial({
          side: T.DoubleSide,
          roughness: 1,
          map: tex(256, 128, (g, f) => {
            f(0, 0, 256, 128, '#8a837a');
            for (let i = 0; i < 1500; i++) {
              let c = (92 + Math.random() * 88) | 0;
              f(
                Math.random() * 256,
                Math.random() * 128,
                2 + Math.random() * 3,
                2 + Math.random() * 3,
                `rgb(${c},${c - 5},${c - 12})`,
              );
            }
            for (let y of [20, 84]) {
              f(66, y - 1, 124, 25, '#4f4941');
              f(68, y, 120, 21, '#aaa79f');
              f(68, y, 120, 4, '#c2bfb6');
              f(90, y + 4, 10, 12, '#55504a');
              f(156, y + 4, 10, 12, '#55504a');
            }
          }),
        }),
      ),
      iron = new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.55,
        metalness: 0.15,
      }),
      inlay = iron.clone();
    inlay.polygonOffset = true;
    inlay.polygonOffsetFactor = inlay.polygonOffsetUnits = -7;
    // Sammler für farbige Flächen und Balken
    function pen() {
      let p = [],
        c = [],
        t = new T.Color(),
        o = {
          col(k) {
            t.set(k);
            return o;
          },
          face(a, b, d, e) {
            p.push(...a, ...b, ...d, ...a, ...d, ...e);
            for (let i = 0; i < 6; i++) c.push(t.r, t.g, t.b);
            return o;
          },
          beam(a, b, w, h = w) {
            let u = b[0] - a[0],
              q = b[1] - a[1],
              r = b[2] - a[2],
              l = hypot(u, r);
            if (l < 0.01) {
              let e = w / 2;
              for (let [i, j, m, n] of [
                [-e, -e, e, -e],
                [e, -e, e, e],
                [e, e, -e, e],
                [-e, e, -e, -e],
              ])
                o.face(
                  [a[0] + i, a[1], a[2] + j],
                  [a[0] + m, a[1], a[2] + n],
                  [b[0] + m, b[1], b[2] + n],
                  [b[0] + i, b[1], b[2] + j],
                );
              return o;
            }
            let X = ((-r / l) * w) / 2,
              Z = ((u / l) * w) / 2,
              y = h / 2,
              v = (s, e, f) => [s[0] + X * e, s[1] + y * f, s[2] + Z * e];
            for (let [e, f, g, i] of [
              [-1, 1, 1, 1],
              [1, 1, 1, -1],
              [1, -1, -1, -1],
              [-1, -1, -1, 1],
            ])
              o.face(v(a, e, f), v(a, g, i), v(b, g, i), v(b, e, f));
            return o;
          },
          mesh(m, group) {
            if (!p.length) return null;
            let g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
            g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
            g.computeVertexNormals();
            let q = new T.Mesh(g, m);
            q.receiveShadow = true;
            q.matrixAutoUpdate = false;
            group.add(q);
            return q;
          },
        };
      return o;
    }
    // Stücke des Gleises je Kachel: [Richtung, von, bis]; das zweite Gleis entfällt, wo nur eines liegt
    const pieces = new Map(),
      tileOf = (L, i) => (inCore(L.x[i], L.z[i]) ? 'core' : tileKey(L.x[i], L.z[i]));
    LINES.forEach((L, d) => {
      for (let i = 0, a = 0, k = tileOf(L, 0); i < L.n; i++) {
        let q = i < L.n - 1 ? tileOf(L, i + 1) : null;
        if (q !== k) {
          if (!pieces.has(k)) pieces.set(k, []);
          pieces.get(k).push([d, a, Math.min(L.n - 1, i + 1)]);
          a = i + 1;
          k = q;
        }
      }
    });
    const around = new Map();
    LINES.forEach((L, d) => {
      for (let i = 0; i < L.n; i++)
        if (L.kind[i] == 1)
          for (let a of [-14, 14])
            for (let b of [-14, 14]) {
              let k = tileKey(L.x[i] + a, L.z[i] + b);
              if (!around.has(k)) around.set(k, new Set());
              around.get(k).add(d * 1e5 + i);
            }
    });
    const cross = LINES.map((L) => {
      let o = new Uint8Array(L.n);
      for (let [X, Z] of RAIL_DATA.crossings) {
        let i = nearest(L, X, Z);
        if (hypot(L.x[i] - X, L.z[i] - Z) < 7)
          for (let k = -3; k < 4; k++) if (L.kind[i + k] == 1) o[i + k] = 1;
      }
      return o;
    });
    // Tunnelmünder auf dem Gleis nach Trogen: Stelle und Richtung in den Berg
    const MOUTHS = [];
    for (let i = 1; i < EAST.n; i++)
      if ((EAST.kind[i] == 3) != (EAST.kind[i - 1] == 3)) MOUTHS.push([i, EAST.kind[i] == 3 ? 1 : -1]);
    const outsideHill = (X, Z) =>
      MOUTHS.every(([i, e]) => {
        let [u, w] = along(EAST, i),
          dx = X - EAST.x[i],
          dz = Z - EAST.z[i];
        return hypot(dx, dz) > 40 || (dx * u + dz * w) * e < 1;
      });
    tileHooks.push((t, phase) => {
      if (phase == 0) return prepare(t);
      let list = pieces.get(t.key);
      if (list) t.group.add(build(list, (X, Z) => tileHeight(t, X, Z), t));
    });
    function prepare(t) {
      let set = around.get(t.key);
      // Gelände längs des eigenen Trassees auf die Höhe des Schotterbetts bringen
      if (set) {
        let { n, step } = districts,
          near = new Float32Array(n * n).fill(99),
          to = new Float32Array(n * n);
        for (let k of set) {
          let d = k >= 1e5 ? 1 : 0,
            i = k % 1e5,
            L = LINES[d],
            u = Math.round((L.x[i] - t.x0) / step),
            w = Math.round((L.z[i] - t.z0) / step);
          for (let b = Math.max(0, w - 3); b <= Math.min(n - 1, w + 3); b++)
            for (let a = Math.max(0, u - 3); a <= Math.min(n - 1, u + 3); a++) {
              let X = t.x0 + a * step,
                Z = t.z0 + b * step,
                l = hypot(X - L.x[i], Z - L.z[i]);
              if (l < near[b * n + a] && outsideHill(X, Z)) {
                near[b * n + a] = l;
                to[b * n + a] = L.y[i] - (cross[d][i] ? 0.06 : 0.36);
              }
            }
        }
        for (let k = 0; k < n * n; k++)
          if (near[k] < 12) {
            let w = near[k] < 6.2 ? 1 : 1 - (near[k] - 6.2) / 5.8;
            t.ground[k] += Math.round((to[k] * 100 - t.ground[k]) * w);
          }
      }
      if (!pieces.has(t.key)) return;
      // Gleis der Kachel selbst zeichnen statt aus den Kacheldaten; keine Bäume im Gleis; in der Strasse folgt die Höhe dem Gelände
      t.rails = t.rails.filter(([, p]) => {
        for (let i = 0; i < p.length; i += 2)
          if (!onRails(t.cx + p[i] / 100, t.cz + p[i + 1] / 100)) return true;
        return false;
      });
      let free = (X, Z) =>
        !(onRails(X, Z) || onRails(X + 1, Z) || onRails(X - 1, Z) || onRails(X, Z + 1) || onRails(X, Z - 1));
      t.trees = t.trees.filter(([a, b]) => free(t.cx + a / 100, t.cz + b / 100));
      t.trunks = t.trunks.filter(([a, b]) => free(a, b));
      for (let [d, a, b] of pieces.get(t.key)) {
        let L = LINES[d];
        for (let i = a; i < b; i++)
          if (!L.kind[i] && tileOf(L, i) == t.key)
            L.y[i] =
              (tileHeight(t, L.x[i], L.z[i]) * 2 +
                tileHeight(
                  t,
                  (L.x[i] + L.x[Math.max(0, i - 1)]) / 2,
                  (L.z[i] + L.z[Math.max(0, i - 1)]) / 2,
                )) /
              3;
      }
    }
    // Gemaltes Gleis in der Strasse, aus der Ferne sichtbar
    paintHooks.push((t, g, phase) => {
      if (phase != 1) return;
      let list = pieces.get(t.key);
      if (!list) return;
      for (let [w, c, o, k] of [
        [3.2, '#64625e', [0], 0],
        [3.9, '#857c71', [0], 1],
        [0.2, '#454440', [-0.5, 0.5], 0],
        [0.11, '#b9bcbc', [-0.5, 0.5], 0],
      ])
        for (let [d, a, b] of list) {
          let L = LINES[d];
          g.lineWidth = w;
          g.strokeStyle = c;
          g.lineCap = 'butt';
          for (let e of o) {
            let on = false;
            for (let i = Math.max(0, a - 2); i <= Math.min(L.n - 1, b + 2); i += 1) {
              let go = L.kind[i] == k && !(d && single[1][i]);
              if (go) {
                if (!on) {
                  g.beginPath();
                  on = true;
                }
                let p = beside(L, i, e);
                g.lineTo(p[0] - t.cx, p[2] - t.cz);
              }
              if (on && (!go || i >= Math.min(L.n - 1, b + 2))) {
                g.stroke();
                on = false;
              }
            }
          }
        }
    });
    function build(list, H, t) {
      let group = new T.Group(),
        P = pen(),
        F = pen(),
        p = [],
        u = [];
      group.matrixAutoUpdate = false;
      let solidAt = (X, Z) =>
          t && t.solids.some((b) => X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && inRing(b[4], X, Z)),
        mast = (X, Z) => {
          if (t) t.trunks.push([X, Z, 0.18]);
          else collisions.push([X, Z, 0.18]);
        };
      for (let [d, a, b] of list) {
        let L = LINES[d];
        for (let i = a; i < b;) {
          let k = L.kind[i];
          if ((d && single[1][i]) || k == 3 || (!t && marketHas(L, i))) {
            i++;
            continue;
          }
          let j = Math.min(b, i + 2);
          while (j > i + 1 && (L.kind[j] != k || cross[d][j] != cross[d][i])) j--;
          if (!k) {
            // Rillenschienen in der Strasse
            for (let e of [-0.5, 0.5])
              for (let [q, w, c] of [
                [0, 0.13, 0x3d3c39],
                [0, 0.065, 0xc3c6c7],
              ]) {
                let at = (m, o) => {
                  let r = beside(L, m, o);
                  r[1] = Math.max(H(r[0], r[2]), L.y[m] - 0.03) + (w < 0.1 ? 0.022 : 0.014);
                  return r;
                };
                F.col(c).face(
                  at(i, e + q - w / 2),
                  at(i, e + q + w / 2),
                  at(j, e + q + w / 2),
                  at(j, e + q - w / 2),
                );
              }
          } else {
            // Schotterbett und Schienen auf Schwellen; an Übergängen Asphalt bis Schienenoberkante
            let x0 = cross[d][i],
              row = x0
                ? [
                    [-2.3, -0.1],
                    [-1.3, -0.025],
                    [1.3, -0.025],
                    [2.3, -0.1],
                  ]
                : k == 2
                  ? [
                      [-1.5, -0.13],
                      [-1.35, -0.12],
                      [1.35, -0.12],
                      [1.5, -0.13],
                    ]
                  : [
                      [-2.15, -0.5],
                      [-1.4, -0.14],
                      [1.4, -0.14],
                      [2.15, -0.5],
                    ];
            if (x0) {
              P.col(0x66645f);
              for (let m = 1; m < 4; m++)
                P.face(
                  beside(L, i, ...row[m - 1]),
                  beside(L, i, ...row[m]),
                  beside(L, j, ...row[m]),
                  beside(L, j, ...row[m - 1]),
                );
            } else {
              let U = [0.02, 0.17, 0.83, 0.98];
              for (let m = 1; m < 4; m++) {
                let A = beside(L, i, ...row[m - 1]),
                  B = beside(L, i, ...row[m]),
                  D = beside(L, j, ...row[m]),
                  E = beside(L, j, ...row[m - 1]),
                  v = (i / 1.28) % 16,
                  w = v + (j - i) / 1.28;
                p.push(...A, ...B, ...D, ...A, ...D, ...E);
                u.push(U[m - 1], v, U[m], v, U[m], w, U[m - 1], v, U[m], w, U[m - 1], w);
              }
            }
            for (let e of [-0.53, 0.53]) {
              let s = beside(L, i, e, -0.07),
                q = beside(L, j, e, -0.07);
              P.col(0x7a6a5b).beam(s, q, 0.1, 0.13);
              s[1] += 0.067;
              q[1] += 0.067;
              P.col(0xbfc2c2).beam(s, q, 0.06, 0.02);
            }
          }
          i = j;
        }
        // Fahrleitung: Fahrdraht, aussen mit Tragseil und Masten, in der Strasse mit Querseilen an den Häusern
        for (let i = a; i < b;) {
          let j = Math.min(b, i + 6);
          if (L.kind[i] == 3 || L.kind[j] == 3 || (d && single[1][i]) || (!t && marketWire(L, i))) {
            i = j;
            continue;
          }
          let up = (m, h) => [L.x[m], L.y[m] + h, L.z[m]];
          P.col(0x2b2f31).beam(up(i, WIRE), up(j, WIRE), 0.024);
          if (L.kind[i]) (P.beam(up(i, 6.45), up(j, 6.45), 0.022), P.beam(up(i, WIRE), up(i, 6.45), 0.016));
          i = j;
        }
        for (let i = Math.ceil(a / 32) * 32; i < b; i += 32) {
          let k = L.kind[i];
          if (
            k == 3 ||
            L.kind[Math.max(0, i - 12)] == 3 ||
            L.kind[Math.min(L.n - 1, i + 12)] == 3 ||
            (d && single[1][i]) ||
            cross[d][i] ||
            (!t && marketWire(L, i))
          )
            continue;
          if (k) {
            let o = k == 2 ? 2.3 : 2.55,
              s = 1,
              q = beside(L, i, o);
            if (
              solidAt(q[0], q[2]) ||
              (STOPS.some((h) => h.kind == 2 && Math.abs(i - h.at[d]) < 34) && onPlatform(d, i, 1))
            ) {
              s = -1;
              q = beside(L, i, -o);
            }
            if (onRails(q[0], q[2]) && !(single[0][i] && !d)) {
              q = beside(L, i, s * o);
            }
            let y = L.y[i];
            P.col(0x7f888a).beam([q[0], y - 0.6, q[2]], [q[0], y + 7.2, q[2]], 0.17);
            P.beam([q[0], y + 6.75, q[2]], beside(L, i, -s * 0.1, 6.45), 0.06);
            P.beam([q[0], y + 5.7, q[2]], beside(L, i, s * 0.5, 5.62), 0.05);
            P.beam([q[0], y + 5.75, q[2]], beside(L, i, s * 0.9, 6.6), 0.035);
            mast(q[0], q[2]);
          } else if (!d) {
            // Querseil: bis zur nächsten Hauswand, sonst an einen schlanken Mast am Strassenrand
            let ends = [1, -1].map((s) => {
              let pole = null;
              for (let o = s > 0 ? 2.4 : 5; o < 17; o += 0.5) {
                let q = beside(L, i, o * s);
                if (solidAt(q[0], q[2]) || (!t && footprint(q[0], q[2]))) return [q, false];
                if (!pole && o > 3 && !onRails(q[0], q[2]) && t && kerbside(t, q[0], q[2])) pole = q;
              }
              return pole ? [pole, true] : null;
            });
            if (!ends[0] || !ends[1]) continue;
            let y = L.y[i] + 7.3,
              tip = ends.map(([q, m]) => {
                if (m) {
                  let g = H(q[0], q[2]);
                  P.col(0x6d7678).beam([q[0], g, q[2]], [q[0], y + 0.5, q[2]], 0.15);
                  mast(q[0], q[2]);
                }
                return [q[0], y + 0.3, q[2]];
              }),
              c = up2(L, i, y - L.y[i]);
            P.col(0x2b2f31).beam(tip[0], c, 0.02);
            P.beam(c, tip[1], 0.02);
            P.beam(c, up2(L, i, WIRE), 0.016);
          }
        }
      }
      if (p.length) {
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
        g.computeVertexNormals();
        let o = new T.Mesh(g, bed);
        o.receiveShadow = true;
        o.matrixAutoUpdate = false;
        group.add(o);
      }
      for (let h of platforms) if (h.key == (t ? t.key : 'core')) drawPlatform(h, P, H, group, mast);
      if (t) for (let m of MOUTHS) if (tileKey(EAST.x[m[0]], EAST.z[m[0]]) == t.key) drawMouth(m, P, group);
      if (t) for (let [X, Z] of RAIL_DATA.crossings) if (tileKey(X, Z) == t.key) drawCross(X, Z, P, mast);
      P.mesh(iron, group);
      F.mesh(inlay, group);
      return group;
    }
    const up2 = (L, i, h) => [L.x[i], L.y[i] + h, L.z[i]];
    // Am Trottoir: neben allen Fahrbahnen der Kachel, aber nicht im Haus
    function kerbside(t, X, Z) {
      let lx = (X - t.cx) * 100,
        lz = (Z - t.cz) * 100;
      for (let r of t.roads) {
        let w = (ROAD_STYLE[r[1].replace('_link', '')] || [3])[0] * 50 + 35,
          p = r[4];
        for (let i = 2; i < p.length; i += 2)
          if (lineGap(p[i - 2], p[i - 1], p[i], p[i + 1], lx, lz) < w) return false;
      }
      return true;
    }
    // In der Altstadt liegen Gleis und Fahrdraht zwischen Schibenertor und Spisertor schon (old-town/market.js)
    const marketHas = (L, i) =>
        L === EAST
          ? L.x[i] > -337.6 && !(L.x[i] > 202.5 && L.z[i] > 9.5)
          : L.x[i] > -339.3 && !(L.x[i] > 209 && L.z[i] > -6.7),
      marketWire = (L, i) => L.x[i] > -215 && L.x[i] < 125;
    // ---------- Perrons ----------
    // Einzelne Stücke von 4 m, damit sie der Kurve folgen und man darauf gehen kann (addStrip in decks.js)
    const platforms = [],
      nameSigns = {},
      onPlatform = (d, i, s) => platforms.some((h) => h.d == d && h.s == s && i >= h.a && i <= h.b);
    for (let h of STOPS)
      if (h.kind)
        for (let d of [0, 1]) {
          let s = (SIDES[h.name] || [1, 1])[d],
            L = LINES[d],
            c = h.at[d];
          if (d && single[1][c]) continue;
          for (let a = c - 28; a < c + 28; a += 4) {
            let i = Math.max(0, Math.min(L.n - 5, a)),
              low = h.kind == 1,
              w0 = 1.36,
              w1 = h.name == 'Notkersegg' && !d ? 3.7 : low ? 2.9 : 3.9;
            platforms.push({
              h,
              d,
              s,
              a: i,
              b: i + 4,
              w0,
              w1,
              low,
              mid: Math.abs(a - c) < 4 && a <= c,
              roof: !low && !(h.name == 'Notkersegg' && !d) && a >= c - 8 && a < c + 8,
              end: a == c - 28 ? -1 : a + 4 >= c + 28 ? 1 : 0,
              key: tileOf(L, i + 2),
              sign: a == c - 20 || a == c + 16,
            });
            let p = beside(L, i, (s * (w0 + w1)) / 2),
              q = beside(L, i + 4, (s * (w0 + w1)) / 2);
            addStrip(p[0], p[2], q[0], q[2], L.y[i] + 0.3, L.y[i + 4] + 0.3, (w1 - w0) / 2, {
              thick: 0.3,
              name: null,
            });
          }
        }
    function drawPlatform(e, P, H, group, mast) {
      let { h, d, s, a, b, w0, w1 } = e,
        L = LINES[d],
        top = 0.3,
        at = (i, o, y = top) => beside(L, i, s * o, y);
      P.col(0x8f8c86).face(at(a, w0), at(a, w1), at(b, w1), at(b, w0));
      P.col(0xd2cdc2).face(at(a, w0, -0.5), at(a, w0), at(b, w0), at(b, w0, -0.5));
      P.face(
        at(a, w0, top + 0.008),
        at(a, w0 + 0.3, top + 0.008),
        at(b, w0 + 0.3, top + 0.008),
        at(b, w0, top + 0.008),
      );
      P.col(0xf1efe8).face(
        at(a, w0 + 0.62, top + 0.008),
        at(a, w0 + 0.72, top + 0.008),
        at(b, w0 + 0.72, top + 0.008),
        at(b, w0 + 0.62, top + 0.008),
      );
      P.col(0xa9a49a).face(at(a, w1, -0.9), at(a, w1), at(b, w1), at(b, w1, -0.9));
      for (let [i, k] of [
        [a, -1],
        [b, 1],
      ])
        if (e.end == k) P.face(at(i, w0, -0.6), at(i, w1, -0.6), at(i, w1), at(i, w0));
      if (e.sign) {
        let m = (nameSigns[h.name] ||= new T.MeshBasicMaterial({
            map: tex(512, 128, (g, f) => {
              f(0, 0, 512, 128, '#22283a');
              f(0, 0, 512, 8, '#d8232a');
              g.fillStyle = '#fff';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.font = 'bold 64px Arial';
              g.fillText(h.name, 256, 70, 480);
            }),
          })),
          o = w1 - 0.25,
          A = at(a + 1, o),
          B = at(a + 3, o);
        P.col(0x565d60).beam(at(a + 1, o), at(a + 1, o, 3.1), 0.09);
        P.beam(at(a + 3, o), at(a + 3, o, 3.1), 0.09);
        mast(A[0], A[2]);
        mast(B[0], B[2]);
        for (let k of [-1, 1]) {
          let l = (i) => {
              let q = at(i, o + k * 0.06, 0);
              return (y) => [q[0], L.y[i] + y, q[2]];
            },
            I = k * s < 0 ? a + 3 : a + 1,
            J = k * s < 0 ? a + 1 : a + 3,
            x0 = l(I),
            x1 = l(J),
            g = textBox(x0(2.5), x1(2.5), x1(3), x0(3));
          group.add(new T.Mesh(g, m));
        }
      }
      // Unterstand: Glasrückwand, flaches Dach, Bank
      if (e.roof) {
        let o = w1 - 0.2;
        P.col(0x3d4447);
        for (let i of [a, b]) P.beam(at(i, o), at(i, o, 2.75), 0.09);
        P.col(0x4a5154).face(
          at(a, w0 + 0.7, 2.85),
          at(a, w1 + 0.1, 2.72),
          at(b, w1 + 0.1, 2.72),
          at(b, w0 + 0.7, 2.85),
        );
        P.face(at(a, w0 + 0.7, 2.97), at(a, w1 + 0.1, 2.84), at(b, w1 + 0.1, 2.84), at(b, w0 + 0.7, 2.97));
        P.col(0xd8232a).face(
          at(a, w0 + 0.7, 2.83),
          at(a, w0 + 0.7, 2.98),
          at(b, w0 + 0.7, 2.98),
          at(b, w0 + 0.7, 2.83),
        );
        P.col(0x9a7448).beam(at(a + 0.0, o - 0.4, 0.76), at(b, o - 0.4, 0.76), 0.42, 0.07);
        P.col(0x565d60);
        for (let i of [a + 1, b - 1]) P.beam(at(i, o - 0.4, 0.3), at(i, o - 0.4, 0.74), 0.1);
        for (let i of [a, a + 2, b]) {
          let q = at(i, o);
          mast(q[0], q[2]);
        }
        let g = textBox(at(a, o, 0.6), at(b, o, 0.6), at(b, o, 2.5), at(a, o, 2.5));
        group.add(new T.Mesh(g, pane));
      }
    }
    const pane = new T.MeshStandardMaterial({
      color: 0xbfd3d6,
      transparent: true,
      opacity: 0.35,
      roughness: 0.2,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const textBox = (a, b, c, d) => textShape([[a, b, c, d, [0, 0, 1024, 512]]]);
    // Tunnelmund: Betonrahmen vor dem Hang, innen dunkel
    const night = new T.MeshBasicMaterial({ color: 0x0b0d0e });
    function drawMouth([i, e], P, group) {
      let front = i - e * 7,
        back = i + e * 9,
        w = 2.35,
        W = 3.5,
        top = 6.3,
        T2 = 7.5,
        L = EAST,
        q = (k, o, h) => beside(L, k, o, h);
      P.col(0xb9b6ae);
      for (let s of [-1, 1]) {
        P.face(q(front, s * w, -0.8), q(front, s * W, -0.8), q(front, s * W, T2), q(front, s * w, T2));
        P.face(q(front, s * W, -1.5), q(back, s * W, -1.5), q(back, s * W, T2), q(front, s * W, T2));
        P.col(0x6d6c68).face(
          q(front, s * w, -0.5),
          q(back, s * w, -0.5),
          q(back, s * w, top),
          q(front, s * w, top),
        );
        P.col(0xb9b6ae);
        // Flügelmauern
        let a = q(front, s * W, -1),
          b = q(front + e * 3, s * 9.5, -1),
          c = q(front + e * 3, s * 9.5, 2.6),
          d = q(front, s * W, T2 - 0.6);
        P.col(0xa9a69e).face(a, b, c, d);
        P.col(0xb9b6ae);
      }
      P.face(q(front, -w, top), q(front, w, top), q(front, w, T2), q(front, -w, T2));
      P.face(q(front, -W, T2), q(front, W, T2), q(back, W, T2), q(back, -W, T2));
      P.col(0x6d6c68).face(q(front, -w, top), q(front, w, top), q(back, w, top), q(back, -w, top));
      let m = i - e * 5,
        g = new T.BufferGeometry(),
        v = [q(m, -w, -0.6), q(m, w, -0.6), q(m, w, top), q(m, -w, top)];
      if (e < 0) v.reverse();
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute([...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]], 3),
      );
      let o = new T.Mesh(g, night);
      o.userData.mouth = true;
      group.add(o);
    }
    // Andreaskreuze am Übergang
    function drawCross(X, Z, P, mast) {
      let i = nearest(EAST, X, Z);
      if (EAST.kind[i] != 1 || hypot(EAST.x[i] - X, EAST.z[i] - Z) > 4) return;
      let j = twin[i];
      for (let [L, k, s] of [
        [EAST, i, 1],
        [WEST, j, 1],
      ]) {
        let q = beside(L, Math.max(1, k - 4), s * 2.7);
        if (single[0][i] && L === WEST) q = beside(EAST, i + 4, -2.7);
        if (game.districtSolid(q[0], q[2])) continue;
        let y = L.y[k] - 0.3,
          [u, w] = along(L, k);
        P.col(0x8b9294).beam([q[0], y, q[2]], [q[0], y + 2.7, q[2]], 0.08);
        for (let e of [-1, 1]) {
          P.col(0xf3f2ee).beam(
            [q[0] - u * 0.5, y + 2.45 - e * 0.28, q[2] - w * 0.5],
            [q[0] + u * 0.5, y + 2.45 + e * 0.28, q[2] + w * 0.5],
            0.05,
            0.15,
          );
          for (let m of [-0.42, 0.42])
            P.col(0xd8232a).beam(
              [q[0] + u * (m - 0.09), y + 2.45 + e * 0.56 * (m - 0.09), q[2] + w * (m - 0.09)],
              [q[0] + u * (m + 0.09), y + 2.45 + e * 0.56 * (m + 0.09), q[2] + w * (m + 0.09)],
              0.06,
              0.16,
            );
        }
        mast(q[0], q[2]);
      }
    }
    // Röhre für die Fahrt durch den Ruckhaldetunnel, nur dann sichtbar
    const tube = new T.Group();
    tube.visible = false;
    S.add(tube);
    {
      let P = pen(),
        ring = [[2.3, -0.14]];
      for (let k = 0; k <= 12; k++) {
        let b = PI * (-0.13 + (1.26 * k) / 12);
        ring.push([2.5 * cos(b), 2.6 + 2.9 * sin(b)]);
      }
      ring.push([-2.3, -0.14]);
      let from = MOUTHS[0][0] - 4,
        to = MOUTHS[1][0] + 4,
        p = [],
        u = [];
      for (let i = from; i < to; i += 6) {
        let j = Math.min(to, i + 6),
          lit = Math.round(i / 6) % 4 == 0;
        for (let k = 1; k < ring.length; k++) {
          let c = lit && (k == 5 || k == 10) ? 0xfff0c8 : [0x4a4b49, 0x555653][(i / 6 + (k > 7)) & 1];
          P.col(c).face(
            beside(EAST, i, ...ring[k - 1]),
            beside(EAST, i, ...ring[k]),
            beside(EAST, j, ...ring[k]),
            beside(EAST, j, ...ring[k - 1]),
          );
        }
        P.col(0x3a3835).face(
          beside(EAST, i, -2.4, -0.14),
          beside(EAST, i, 2.4, -0.14),
          beside(EAST, j, 2.4, -0.14),
          beside(EAST, j, -2.4, -0.14),
        );
        for (let e of [-0.53, 0.53])
          P.col(0x9a9d9d).beam(beside(EAST, i, e, -0.05), beside(EAST, j, e, -0.05), 0.07, 0.1);
        for (let m = 0; m < 6; m += 1.2) {
          let n = i + m;
          P.col(0x5c5a55).face(
            beside(EAST, Math.floor(n), -1.1, -0.13),
            beside(EAST, Math.floor(n), 1.1, -0.13),
            spotSide(n + 0.3, 1.1),
            spotSide(n + 0.3, -1.1),
          );
        }
      }
      function spotSide(n, o) {
        let q = spot(EAST, n),
          [a, b] = along(EAST, Math.min(EAST.n - 2, Math.round(n)));
        return [q[0] - b * o, q[1] - 0.13, q[2] + a * o];
      }
      let m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
      P.mesh(m, tube);
    }
    // Die beiden Anschlussstücke am Rand der Altstadt
    {
      let list = pieces.get('core');
      if (list) {
        let g = build(list, game.ground, null);
        S.add(g);
        coreParts.push(g);
      }
    }
    // Für Prüfskripte
    railway = {
      PERIOD,
      LINES,
      PLAN,
      STOPS,
      SINGLES,
      START,
      pause,
      runs,
      pool,
      near,
      single,
      twin,
      atTime,
      spot,
      beside,
      get clock() {
        return clock;
      },
      set clock(v) {
        clock = v;
        runs.clear();
        done.clear();
        for (let m of pool) undress(m);
        spawn();
      },
      LEN,
      MOUTHS,
      platforms,
    };
  }
}
