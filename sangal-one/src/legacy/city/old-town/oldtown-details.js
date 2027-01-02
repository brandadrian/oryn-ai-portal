// SANGAL ONE · Feinheiten der Altstadt: Pflaster, Bärenplatz, Broderbrunnen, Gallus- und Wiboradabrunnen, St. Mangen, UBS-Palast, Textilmuseum
// Werk: sammelt geformte Körper mit Farbe je Ecke und gibt am Ende eine einzige Form aus (ein Zeichenaufruf je Werk)
import * as T from 'three';
import { game } from '../../core/state.js';
import {
  PI,
  S,
  abbeyPaving,
  atan2,
  box,
  cos,
  grain,
  hypot,
  mat,
  mesh,
  quad,
  rand,
  sin,
  stone,
  tex,
  tri,
} from '../../core/renderer.js';
import { dice, painted, placed, plasterTex, put, whiteWall } from '../facades.js';
import { measured } from '../../core/loaded-data.js';
import { collisions } from '../trees.js';
import { footprint } from '../terrain.js';
import { schiefer } from './market-houses.js';

export let WERKFORM;
export class Werk {
  constructor(x = 0, y = 0, z = 0, rot = 0) {
    this.P = [];
    this.N = [];
    this.C = [];
    this.M = new T.Matrix4();
    this.at(x, y, z, rot);
  }
  at(x, y, z, rot = 0, k = 1) {
    this.M.compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(0, rot, 0)),
      new T.Vector3(k, k, k),
    );
    return this;
  }
  form(g, c, m) {
    g = g.index ? g.toNonIndexed() : g.clone();
    g.applyMatrix4(this.M.clone().multiply(m));
    let p = g.attributes.position.array,
      n = g.attributes.normal.array,
      k = new T.Color(c);
    for (let i = 0; i < p.length; i++) {
      this.P.push(p[i]);
      this.N.push(n[i]);
    }
    for (let i = 0; i < p.length; i += 3) this.C.push(k.r, k.g, k.b);
  }
  put(g, c, x, y, z, w = 1, h = w, d = w, ry = 0, rx = 0, rz = 0) {
    this.form(
      typeof g == 'string' ? WERKFORM[g] : g,
      c,
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
        new T.Vector3(w, h, d),
      ),
    );
    return this;
  }
  // Glied von a nach b, oben auf r2 verjüngt
  glied(a, b, r, c, r2 = r) {
    let p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      d = q.clone().sub(p),
      l = d.length();
    this.form(
      new T.CylinderGeometry(r2, r, l, 8),
      c,
      new T.Matrix4().compose(
        p.add(q).multiplyScalar(0.5),
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()),
        new T.Vector3(1, 1, 1),
      ),
    );
    this.put('kugel', c, ...b, r2 * 2);
    return this;
  }
  // Drehkörper aus [Radius, Höhe]
  dreh(p, n, c, x = 0, y = 0, z = 0, ry = 0, sx = 1, sz = 1) {
    let g = new T.LatheGeometry(
      p.map(([a, b]) => new T.Vector2(a, b)),
      n,
    );
    return this.put(g, c, x, y, z, sx, 1, sz, ry);
  }
  // Ring aus zwei Umrissen r(a), liegend von y bis y+h
  ring(ro, ri, y, h, c, n = 72) {
    let s = new T.Shape(),
      H = new T.Path(),
      at = (r, i) => {
        let a = (i / n) * PI * 2;
        return [r(a) * cos(a), r(a) * sin(a)];
      };
    for (let i = 0; i < n; i++) {
      i ? s.lineTo(...at(ro, i)) : s.moveTo(...at(ro, i));
      if (ri) i ? H.lineTo(...at(ri, i)) : H.moveTo(...at(ri, i));
    }
    if (ri) s.holes.push(H);
    return this.put(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), c, 0, y, 0);
  }
  // Stehende Figur, Höhe h; kleid: weit bis zum Boden; arme: Endpunkte in Anteilen von h
  figur(
    x,
    y,
    z,
    h,
    c,
    {
      kleid = true,
      arme = [
        [-0.2, 0.5, 0.08],
        [0.2, 0.5, 0.08],
      ],
      dreh = 0,
    } = {},
  ) {
    let K = this.M.clone();
    this.M.multiply(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(0, dreh, 0)),
        new T.Vector3(h, h, h),
      ),
    );
    this.dreh(
      kleid
        ? [
            [0.17, 0],
            [0.15, 0.08],
            [0.125, 0.3],
            [0.12, 0.48],
            [0.105, 0.6],
            [0.13, 0.74],
            [0.1, 0.8],
            [0.045, 0.83],
            [0.04, 0.86],
          ]
        : [
            [0.13, 0],
            [0.15, 0.1],
            [0.14, 0.3],
            [0.135, 0.46],
            [0.09, 0.58],
            [0.105, 0.7],
            [0.12, 0.76],
            [0.09, 0.81],
            [0.04, 0.84],
            [0.04, 0.86],
          ],
      14,
      c,
      0,
      0,
      0,
      0,
      1,
      0.72,
    );
    if (kleid)
      for (let i = 0; i < 7; i++) {
        let a = -1.2 + i * 0.4;
        this.glied(
          [sin(a) * 0.155, 0.02, cos(a) * 0.115],
          [sin(a) * 0.09, 0.6, cos(a) * 0.07],
          0.018,
          c,
          0.01,
        );
      }
    this.put('kugel', c, 0, 0.915, 0, 0.115, 0.15, 0.125);
    arme.forEach((e, i) => {
      let s = [(i ? 1 : -1) * 0.115, 0.76, 0],
        m = [(s[0] + e[0]) / 2 + (i ? 1 : -1) * 0.05, (s[1] + e[1]) / 2 - 0.04, (s[2] + e[2]) / 2 + 0.02];
      this.glied(s, m, 0.033, c, 0.028).glied(m, e, 0.028, c, 0.02);
    });
    this.M.copy(K);
    return this;
  }
  fertig(parent = S, m = painted) {
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3));
    return mesh(g, m, 0, 0, 0, parent);
  }
}
// Wandrahmen: m nach rechts, y über dem Fuss, d nach aussen; add setzt Kit-Teile
export function wandRahmen(x, z, u, v, b, e) {
  let l = hypot(u - x, v - z),
    rot = atan2(z - v, u - x),
    pt = (m, y, d = 0) => [
      (x + u) / 2 + m * cos(rot) + d * sin(rot),
      b + y,
      (z + v) / 2 - m * sin(rot) + d * cos(rot),
    ];
  return {
    l,
    rot,
    b,
    H: e - b,
    pt,
    add: (k, m, y, d, w, h, t, c, tilt) => put(k, ...pt(m, y, d), rot, w, h, t, c, tilt),
    flaeche: (mt, L, R, y0, y1, d, w = 1, h = 1) =>
      quad(mt, pt(L, y0, d), pt(R, y0, d), pt(R, y1, d), pt(L, y1, d), w, h),
  };
}
// ---- Fahnen in der Multergasse und Wandlaternen in der Spisergasse ----
// Für jede Strassenmauer im Gebiet, mit Mindestabstand: draw(d, y, w, h, t, Farbe) setzt ein Stück d Meter vor die Mauer
export function alongWalls(near, apart, draw) {
  let used = [];
  for (let h of measured.houses)
    for (let w of h[6]) {
      let [x1, z1, x2, z2] = w,
        l = hypot(x2 - x1, z2 - z1),
        X = (x1 + x2) / 2,
        Z = (z1 + z2) / 2;
      if (!w[7] || l < 5 || !near(X, Z)) continue;
      let nx = (z2 - z1) / l,
        nz = -(x2 - x1) / l;
      if (footprint(X + nx, Z + nz)) {
        nx = -nx;
        nz = -nz;
      }
      if (footprint(X + nx * 1.5, Z + nz * 1.5) || used.some(([u, v]) => hypot(u - X, v - Z) < apart))
        continue;
      used.push([X, Z]);
      draw((d, y, w, h, t, c) => box(X + nx * d, y, Z + nz * d, w, h, t, c, atan2(nx, nz)));
    }
}
export function setup() {
  WERKFORM = {
    kugel: new T.SphereGeometry(0.5, 12, 9),
    stab: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    rund: new T.CylinderGeometry(0.5, 0.5, 1, 24),
    acht: new T.CylinderGeometry(0.5, 0.5, 1, 8).rotateY(PI / 8),
    kegel: new T.ConeGeometry(0.5, 1, 10),
    wuerfel: new T.BoxGeometry(),
  };
  {
    // Wände eines Hauses, auf die vorderste vermessene Fläche gerückt
    function wallsOf(id) {
      let R = 0,
        W = measured.roofs,
        out = [];
      for (let h of measured.houses) {
        if (h[0] == id) {
          let T3 = [];
          for (let [o, n] of [
            [R, h[4]],
            [W, h[5]],
          ])
            for (let i = o; i < o + n; i++) {
              let s = measured.shapes,
                q = i * 9;
              T3.push([0, 3, 6].map((k) => [s[q + k] / 50, s[q + k + 1] / 50, s[q + k + 2] / 50]));
            }
          for (let w of h[6])
            if (!w[10] || w[10] == id) {
              let l = hypot(w[2] - w[0], w[3] - w[1]) || 1,
                ux = (w[2] - w[0]) / l,
                uz = (w[3] - w[1]) / l,
                D = 0;
              if (l > 1)
                for (let t of T3) {
                  let m = t.map((p) => (p[0] - w[0]) * ux + (p[2] - w[1]) * uz),
                    d = t.map((p) => (p[2] - w[1]) * ux - (p[0] - w[0]) * uz),
                    a = Math.min(...d),
                    b = Math.max(...d);
                  if (
                    b - a < 0.3 &&
                    a > -0.3 &&
                    b < 1.2 &&
                    Math.max(...m) > 0.5 &&
                    Math.min(...m) < l - 0.5 &&
                    Math.max(...t.map((p) => p[1])) > w[4] + 4 &&
                    Math.min(...t.map((p) => p[1])) < w[4] + 4
                  )
                    D = Math.max(D, b);
                }
              out.push([w[0] - uz * D, w[1] + ux * D, w[2] - uz * D, w[3] + ux * D, ...w.slice(4)]);
            }
        }
        R += h[4];
        W += h[5];
      }
      return out;
    }
    const amBoden = (m, o) => {
      m.userData = { ground: true };
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = o;
      return m;
    };
    // Schrift mit durchsichtigem Grund
    const schrift = (t, c, font = 'bold 84px Georgia', w = 1024) => {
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

    // ---- Pflaster: helle Granitreihen in den Gassen, Asphaltband in der Multergasse
    stone.color.setRGB(2.5, 2.72, 3.02);
    abbeyPaving.color.setRGB(1.3, 1.31, 1.32);
    const reihen = amBoden(
      mat(
        tex(512, 512, (g, f) => {
          f(0, 0, 512, 512, '#77746e');
          for (let y = 0; y < 32; y++)
            for (let x = -dice(y + 900)() * 34; x < 512;) {
              let w = 20 + rand() * 22,
                l = 142 + rand() * 46 + (rand() < 0.06 ? 24 : 0);
              f(x + 1, y * 16 + 1, w - 2, 14, `rgb(${l | 0},${(l - 1) | 0},${(l - 5) | 0})`);
              f(x + 2, y * 16 + 2, w - 4, 2, '#ffffff20');
              x += w;
            }
          grain(g, 20);
        }),
        0xdcdcda,
      ),
      -4,
    );
    const teer = amBoden(
      mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#7d7e7f');
          grain(g, 34);
          for (let X of [0, 240])
            for (let y = 0; y < 8; y++) {
              let l = (172 + rand() * 24) | 0;
              f(X + 1, y * 32 + 1, 14, 30, `rgb(${l},${l - 2},${l - 6})`);
            }
        }),
        0xcfd0d2,
      ),
      -5,
    );
    reihen.roughness = 0.85;
    let lage = 0;
    function band(P, w, m, k = 4) {
      lage++;
      let y = (m == teer ? 0.05 : 0.012) + lage * 0.0003,
        s = 0,
        at = P.map(([x, z], i) => {
          let [a, b] = P[Math.max(0, i - 1)],
            [c, d] = P[Math.min(P.length - 1, i + 1)],
            l = hypot(c - a, d - b);
          return [x - ((d - b) / l) * w, z + ((c - a) / l) * w, x + ((d - b) / l) * w, z - ((c - a) / l) * w];
        });
      for (let i = 1; i < P.length; i++) {
        let l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]),
          n = Math.ceil(l / 4);
        for (let j = 0; j < n; j++) {
          let mix = (t) => at[i - 1].map((v, q) => v + (at[i][q] - v) * t),
            f = mix(j / n),
            e = mix((j + 1) / n),
            mid = (p, t) => [p[0] + (p[2] - p[0]) * t, y, p[1] + (p[3] - p[1]) * t],
            a = (s + (l * j) / n) / k,
            b = (s + (l * (j + 1)) / n) / k,
            U = m == teer ? 1 : (w * 2) / k,
            c = w > 3 ? 2 : 1;
          for (let q = 0; q < c; q++) {
            let A = q / c,
              B = (q + 1) / c;
            tri(m, mid(f, A), mid(e, A), mid(e, B), [A * U, a, A * U, b, B * U, b]);
            tri(m, mid(f, A), mid(e, B), mid(f, B), [A * U, a, B * U, b, B * U, a]);
          }
        }
        s += l;
      }
    }
    for (let [w, P] of [
      [
        7.2,
        [
          [-53.2, -137],
          [-51.2, -127.7],
          [-48.7, -112.9],
          [-50.3, -103.3],
          [-42.1, -73.3],
          [-39, -60],
          [-37.8, -55],
          [-34.1, -39.8],
        ],
      ], // Marktgasse
      [
        6,
        [
          [-34.1, -39.8],
          [-23.7, -5.5],
          [-21, 2.9],
          [-7.5, 42.3],
          [5, 70],
        ],
      ],
      [
        5,
        [
          [35.6, 26.8],
          [23.8, -13],
          [24, -36],
        ],
      ],
      [
        5,
        [
          [24, -48],
          [33.4, -91.6],
          [33.9, -106.1],
          [33.3, -120.9],
          [26.1, -148.3],
        ],
      ], // Kugelgasse
      [
        4.5,
        [
          [-21, 2.9],
          [23.8, -13],
          [42.8, -19.8],
          [60.2, -25.8],
        ],
      ], // Turmgasse
      [
        5,
        [
          [-7.5, 42.3],
          [35.6, 26.8],
          [65.3, 19],
          [79.5, 17.6],
          [106, 25.6],
          [150.3, 36.6],
          [161.7, 39.7],
        ],
      ],
      [
        5,
        [
          [161.7, 39.7],
          [169.4, 6.9],
        ],
      ], // Zeughausgasse
      [
        4.5,
        [
          [-21, 2.9],
          [-48.7, 23.4],
          [-77.5, 45.5],
          [-97, 61.3],
          [-101, 72.5],
        ],
      ],
      [
        4.5,
        [
          [-127.8, 99],
          [-139.4, 103.1],
          [-172.1, 111.5],
        ],
      ], // Schmiedgasse
      [
        5,
        [
          [-52.6, -135.4],
          [-66.7, -128.9],
          [-95.3, -115.9],
          [-120.7, -102.2],
          [-129.5, -90.7],
          [-146.3, -68.7],
          [-162.4, -42.2],
          [-167.2, -30.8],
          [-179.5, -1.1],
          [-190, 27],
        ],
      ], // Neugasse
      [
        4.5,
        [
          [-59, -49.9],
          [-70.5, -45.1],
          [-87.2, -36.3],
          [-122.8, -17],
          [-127, -14.4],
          [-134.6, -16.5],
          [-141.5, -22.3],
          [-165.1, -9],
          [-179.5, -1.1],
        ],
      ], // Hinterlauben
      [
        4.5,
        [
          [-186.6, 82.9],
          [-182.5, 91.1],
          [-172.1, 111.5],
          [-161.7, 140.6],
          [-138.8, 177.2],
          [-117.7, 211.1],
        ],
      ], // Webergasse
      [
        4.5,
        [
          [-84.4, -216.3],
          [-95.9, -230.6],
          [-114.2, -251.3],
          [-150.6, -294.3],
          [-174.6, -315.5],
        ],
      ],
      [
        4.5,
        [
          [-185.9, -164.6],
          [-190.9, -198.4],
          [-197, -233.1],
          [-201.4, -269.1],
        ],
      ],
      [
        4.5,
        [
          [-155.4, -176.8],
          [-170.1, -204.1],
          [-175.2, -219.1],
          [-186.2, -261.9],
          [-195, -276.7],
        ],
      ],
      [
        4.5,
        [
          [-66.6, -229.3],
          [-60.2, -264.6],
          [-51.3, -296.2],
        ],
      ], // Gassen nördlich des Marktplatzes
      [
        5,
        [
          [26.1, -148.3],
          [41.8, -149.7],
          [62, -131.1],
          [77.1, -115],
          [95.3, -96.4],
          [102.8, -87.8],
          [121.8, -74.9],
          [130.2, -66.5],
          [132.9, -53.7],
          [130.9, -20.5],
          [130.4, -6],
        ],
      ], // Brühlgasse
    ])
      band(P, w, reihen);
    band(
      [
        [-34.1, -39.8],
        [-46.1, -37],
        [-51.1, -34.2],
        [-62.9, -23.9],
        [-76.2, -9.6],
        [-90.3, 4.2],
        [-161.4, 63.5],
        [-168.8, 69.7],
        [-186.6, 82.9],
        [-199, 92.1],
      ],
      6.5,
      reihen,
    );
    band(
      [
        [-46.1, -37],
        [-51.1, -34.2],
        [-62.9, -23.9],
        [-76.2, -9.6],
        [-90.3, 4.2],
        [-161.4, 63.5],
        [-168.8, 69.7],
        [-186.6, 82.9],
        [-199, 92.1],
      ],
      2.7,
      teer,
      5.4,
    );

    // ---- Bärenplatz: Windrose im Boden, Bär auf dem Sockel, runde Bänke
    {
      const X = -40.2,
        Z = -48.6,
        rose = amBoden(
          mat(
            tex(1024, 1024, (g, f) => {
              f(0, 0, 1024, 1024, '#b9b7b0');
              let kreis = (r, c) => {
                g.fillStyle = c;
                g.beginPath();
                g.arc(512, 512, r, 0, 7);
                g.fill();
              };
              kreis(510, '#b9b7b0');
              for (let r = 505; r > 430; r -= 26)
                for (let a = 0; a < 7; a += 0.11) {
                  g.strokeStyle = '#8a877f';
                  g.lineWidth = 3;
                  g.beginPath();
                  g.arc(512, 512, r, a, a + 0.1);
                  g.stroke();
                }
              kreis(428, '#857c72');
              g.globalAlpha = 0.35;
              for (let r = 420; r > 60; r -= 17) {
                g.strokeStyle = '#6f675d';
                g.lineWidth = 2;
                g.beginPath();
                g.arc(512, 512, r, 0, 7);
                g.stroke();
              }
              g.globalAlpha = 1;
              g.translate(512, 512);
              for (let i = 0; i < 8; i++) {
                let L = i % 2 ? 250 : 330;
                g.fillStyle = '#5e4338';
                g.beginPath();
                g.moveTo(-13, 70);
                g.lineTo(-19, L - 60);
                g.lineTo(0, L);
                g.lineTo(19, L - 60);
                g.lineTo(13, 70);
                g.fill();
                g.rotate(PI / 4);
              }
              g.fillStyle = '#6b4438';
              g.font = 'bold 74px Georgia';
              g.textAlign = 'center';
              for (let n of 'NOSW') {
                g.fillText(n, 0, -350);
                g.rotate(PI / 2);
              }
              g.setTransform(1, 0, 0, 1, 0, 0);
              kreis(74, '#5e4338');
              kreis(62, '#4c443e');
              g.translate(512, 512);
              for (let i = 0; i < 8; i++) {
                f(-3, -60, 6, 120, '#5e4338');
                g.rotate(PI / 8);
              }
              g.setTransform(1, 0, 0, 1, 0, 0);
              grain(g, 20);
            }),
            0xe4e2de,
          ),
          -7,
        ),
        R = 6.2;
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 2; j++) {
          let a = (i / 24) * PI * 2,
            b = ((i + 1) / 24) * PI * 2,
            q = (r, t) => [X + r * R * cos(t), 0.06, Z + r * R * sin(t)],
            u = (r, t) => [0.5 + r * 0.5 * cos(t), 0.5 - r * 0.5 * sin(t)],
            r = j / 2,
            s = (j + 1) / 2;
          tri(rose, q(r, a), q(s, a), q(s, b), [...u(r, a), ...u(s, a), ...u(s, b)]);
          if (j) tri(rose, q(r, a), q(s, b), q(r, b), [...u(r, a), ...u(s, b), ...u(r, b)]);
        }
      const bx = -45.3,
        bz = -44,
        y = game.ground(bx, bz),
        W = new Werk(bx, y, bz, -0.35),
        F = 0x79756d,
        D = 0x6a665e,
        stein = 0xa9a59b;
      W.put('wuerfel', 0xb5b1a8, 0, 0.42, 0, 1.25, 0.84, 0.98).put(
        'wuerfel',
        0x8e897f,
        0,
        0.03,
        0,
        1.34,
        0.1,
        1.06,
      );
      W.at(bx - 0.05, y - 0.68, bz, -0.35, 1.42);
      // Bär: geht nach rechts, Kopf gesenkt
      W.put('kugel', F, -0.05, 1.72, 0, 1.25, 0.78, 0.72)
        .put('kugel', F, -0.42, 1.74, 0, 0.78, 0.82, 0.74)
        .put('kugel', F, 0.35, 1.8, 0, 0.78, 0.84, 0.68)
        .put('kugel', F, 0.68, 1.78, 0, 0.62, 0.56, 0.48, 0, 0, -0.4)
        .put('kugel', F, 0.9, 1.66, 0, 0.46, 0.42, 0.42)
        .put('kugel', D, 1.11, 1.58, 0, 0.32, 0.22, 0.24, 0, 0, -0.25);
      for (let s of [-1, 1]) {
        W.put('kugel', F, 0.84, 1.88, s * 0.16, 0.14, 0.16, 0.08);
        W.glied([-0.5, 1.6, s * 0.2], [-0.56 + s * 0.12, 1.14, s * 0.22], 0.17, F, 0.12).glied(
          [0.38, 1.6, s * 0.2],
          [0.4 - s * 0.13, 1.14, s * 0.2],
          0.15,
          F,
          0.11,
        );
        W.put('kugel', D, -0.48 + s * 0.12, 1.1, s * 0.22, 0.36, 0.16, 0.24).put(
          'kugel',
          D,
          0.5 - s * 0.13,
          1.1,
          s * 0.2,
          0.34,
          0.16,
          0.22,
        );
      }
      W.fertig();
      collisions.push([bx - 0.4, bz - 0.2, 0.75], [bx + 0.4, bz + 0.1, 0.75]);
      // Zwei gebogene Bänke auf dem Rand der Scheibe
      const B = new Werk();
      for (let [from, to] of [
        [-1.15, -0.35],
        [-0.05, 0.75],
      ]) {
        let n = 7;
        for (let i = 0; i < n; i++) {
          let a = from + ((to - from) * (i + 0.5)) / n,
            r = 7.1,
            x = X + r * cos(a),
            z = Z + r * sin(a);
          if (footprint(x, z)) continue;
          let g = game.ground(x, z),
            l = (r * (to - from)) / n;
          B.put('wuerfel', 0xb2aea5, x, g + 0.2, z, 0.5, 0.4, l * 1.03, -a).put(
            'wuerfel',
            0x8a6a4a,
            x,
            g + 0.44,
            z,
            0.54,
            0.07,
            l * 1.01,
            -a,
          );
          collisions.push([x, z, 0.4]);
        }
      }
      B.fertig();
    }

    // ---- Broderbrunnen: rosa Granit, Bronze von August Bösch, oben die Wasserspenderin
    const wegBrunnen = (x, z, r = 3) => {
      let i = measured.fountains.findIndex((f) => hypot(f[0] - x, f[1] - z) < r);
      if (i >= 0) measured.fountains.splice(i, 1);
    };
    wegBrunnen(-236.1, 65.5);
    {
      const X = -236.1,
        Z = 65.5,
        G = 0x9c7668,
        G2 = 0xae9184,
        br = 0x3f7462,
        br2 = 0x356355,
        w = new Werk(X, game.ground(X, Z), Z, -0.52);
      const um =
        (R, k = 0.42) =>
        (a) =>
          R + k * cos(3 * (a - PI / 2)) + k * 0.35 * Math.abs(cos(1.5 * (a - PI / 2)));
      w.ring(
        () => 6.75,
        () => 6.45,
        -0.5,
        0.72,
        0xaaa59a,
      ).ring(() => 6.45, um(4.75), -0.05, 0.22, 0x5f6a3f);
      w.ring(um(5.05), um(4.2), 0, 0.3, G)
        .ring(um(4.85), um(4.35), 0.3, 0.5, G2)
        .ring(um(5.05), um(4.28), 0.8, 0.18, G)
        .ring(um(4.4), null, 0.3, 0.38, 0x54777c);
      for (let i = 0; i < 46; i++) {
        let a = (i * PI * 2) / 46,
          r = 5.75 + dice(i + 40)() * 0.35;
        w.put(
          'kugel',
          [0x4d6b33, 0x66803c, 0x5a5f36, 0xa8a04e][i % 4],
          r * cos(a),
          0.3,
          r * sin(a),
          0.42 + dice(i)() * 0.25,
          0.3,
          0.42,
        );
      }
      // Mittelpfeiler und drei Sockel mit Wasserwesen
      w.dreh(
        [
          [1.5, 0.3],
          [1.5, 0.8],
          [1.15, 1],
          [0.95, 1.3],
          [0.9, 2.1],
          [1.15, 2.4],
          [1.35, 2.6],
        ],
        24,
        G,
      );
      for (let i = 0; i < 3; i++) {
        let a = PI / 2 + PI / 3 + (i * PI * 2) / 3,
          K = w.M.clone();
        w.M.multiply(new T.Matrix4().makeRotationY(PI / 2 - a)).multiply(
          new T.Matrix4().makeTranslation(0, 0, 2.15),
        );
        w.put('wuerfel', G, 0, 0.85, -0.25, 1.35, 1.1, 1.5)
          .put('wuerfel', G2, 0, 1.5, -0.25, 1.55, 0.22, 1.7)
          .put('wuerfel', G, 0, 0.45, -0.25, 1.6, 0.4, 1.75);
        // Gestalt mit Fischleib, Kopf und Arm zum Wasser
        w.put('kugel', br2, 0, 1.78, -0.2, 1.25, 0.45, 1.1)
          .glied([-0.1, 1.8, -0.3], [0.05, 2.55, -0.05], 0.25, br, 0.2)
          .put('kugel', br, 0.05, 2.55, -0.02, 0.58, 0.34, 0.34)
          .put('kugel', br, 0.08, 2.92, 0.06, 0.25, 0.3, 0.27)
          .put('kugel', br2, 0.06, 2.98, -0.02, 0.31, 0.27, 0.3);
        w.glied([-0.18, 2.55, 0], [-0.42, 2.2, 0.28], 0.08, br, 0.06)
          .glied([-0.42, 2.2, 0.28], [-0.3, 2, 0.55], 0.06, br, 0.05)
          .glied([0.3, 2.52, 0], [0.5, 2.15, 0.2], 0.08, br, 0.06)
          .glied([0.5, 2.15, 0.2], [0.42, 1.85, 0.5], 0.06, br, 0.05);
        w.glied([-0.15, 1.85, -0.2], [-0.55, 1.95, 0.35], 0.2, br, 0.13)
          .glied([-0.55, 1.95, 0.35], [-0.7, 1.6, 0.62], 0.13, br2, 0.08)
          .glied([0.1, 1.85, -0.2], [0.62, 1.9, 0.2], 0.2, br, 0.12)
          .glied([0.62, 1.9, 0.2], [0.78, 1.5, 0.45], 0.12, br2, 0.06)
          .put('kugel', br2, -0.74, 1.45, 0.7, 0.42, 0.1, 0.3, 0.6)
          .put('kugel', br2, 0.84, 1.38, 0.5, 0.42, 0.1, 0.3, -0.5);
        w.put('kugel', br2, 0, 1.8, 0.5, 0.5, 0.36, 0.55);
        w.glied([0, 1.75, 0.72], [0, 0.72, 1.25], 0.022, 0xcfe0e4, 0.03);
        w.M.copy(K);
      }
      // Muschelschale
      {
        let g = new T.LatheGeometry(
            [
              [0.3, 2.55],
              [1, 2.62],
              [1.55, 2.8],
              [1.85, 2.98],
              [1.9, 3.06],
              [1.78, 3.06],
              [1.4, 2.95],
              [0, 2.93],
            ].map((p) => new T.Vector2(...p)),
            60,
          ),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          let x = p.getX(i),
            z = p.getZ(i),
            r = hypot(x, z),
            a = atan2(z, x),
            k = 1 + 0.055 * Math.abs(cos(6 * a)) * (r > 1 ? 1 : 0);
          p.setX(i, x * k);
          p.setZ(i, z * k);
        }
        g.computeVertexNormals();
        w.put(g, G2, 0, 0, 0);
      }
      for (let i = 0; i < 9; i++) {
        let a = (i * PI * 2) / 9;
        w.glied([1.9 * cos(a), 3, 1.9 * sin(a)], [2 * cos(a), 0.72, 2 * sin(a)], 0.014, 0xcfe0e4, 0.022);
      }
      w.dreh(
        [
          [0.95, 2.95],
          [0.95, 3.1],
          [0.85, 3.2],
          [0.9, 3.4],
        ],
        4,
        br,
        0,
        0,
        0,
        PI / 4,
      ).dreh(
        [
          [1.02, 3.4],
          [0.98, 3.55],
          [0.8, 3.7],
          [0.74, 4.5],
          [0.95, 4.62],
          [1, 4.78],
          [0.1, 4.8],
        ],
        4,
        G,
        0,
        0,
        0,
        PI / 4,
      );
      for (let i = 0; i < 4; i++) {
        let a = (i * PI) / 2;
        w.put('kugel', br, 0.6 * sin(a), 4.08, 0.6 * cos(a), 0.55, 0.72, 0.16, a).put(
          'kugel',
          br2,
          0.68 * sin(a),
          4.1,
          0.68 * cos(a),
          0.3,
          0.4,
          0.14,
          a,
        );
      }
      // Kinder und Meertiere um den Felsen
      w.dreh(
        [
          [0.85, 4.78],
          [0.72, 5.1],
          [0.5, 5.5],
          [0.36, 5.75],
          [0.05, 5.8],
        ],
        9,
        br2,
      );
      for (let i = 0; i < 5; i++) {
        let a = i * PI * 0.4 + 0.3,
          c = cos(a),
          s = sin(a);
        w.put('kugel', br, 0.68 * c, 5.02, 0.68 * s, 0.44, 0.5, 0.44)
          .put('kugel', br, 0.72 * c, 5.36, 0.72 * s, 0.25, 0.28, 0.25)
          .glied([0.66 * c, 5.15, 0.66 * s], [0.5 * cos(a + 0.7), 5.62, 0.5 * sin(a + 0.7)], 0.07, br, 0.05)
          .glied(
            [0.75 * c, 4.9, 0.75 * s],
            [1.02 * cos(a + 0.3), 4.72, 1.02 * sin(a + 0.3)],
            0.11,
            br2,
            0.07,
          );
      }
      // Nymphe: rechter Arm zum Kopf, linker ausgestreckt
      w.figur(0, 5.68, 0, 2.05, br, {
        kleid: false,
        arme: [
          [-0.13, 0.95, 0.05],
          [0.42, 0.68, 0.1],
        ],
      });
      w.glied([0.1, 5.7, 0.1], [0.3, 6.5, -0.1], 0.13, br2, 0.05)
        .glied([0.3, 6.5, -0.1], [0.75, 7.02, 0.15], 0.06, br2, 0.03)
        .put('kugel', br2, 0, 7.6, -0.06, 0.27, 0.27, 0.27);
      w.fertig();
      collisions.push([X, Z, 5.3]);
    }

    // ---- Gallusbrunnen und Wiboradabrunnen
    wegBrunnen(-107.1, 83.4);
    {
      const X = -107.1,
        Z = 83.4,
        st = 0x9a9284,
        w = new Werk(X, game.ground(X, Z), Z, 0.9);
      w.put('acht', 0x8b857a, 0, 0.08, 0, 7.2, 0.22, 7.2)
        .put('acht', st, 0, 0.55, 0, 5.3, 0.85, 5.3)
        .put('acht', 0xa59d8f, 0, 1.02, 0, 5.6, 0.16, 5.6)
        .put('acht', 0x4f6f74, 0, 1.105, 0, 4.7, 0.02, 4.7);
      w.dreh(
        [
          [0.5, 1],
          [0.38, 1.3],
          [0.3, 2.5],
          [0.36, 2.9],
          [0.56, 3.1],
          [0.58, 3.3],
          [0.1, 3.32],
        ],
        8,
        st,
      );
      for (let i = 0; i < 4; i++) {
        let a = (i * PI) / 2;
        w.glied(
          [0.4 * sin(a), 2, 0.4 * cos(a)],
          [1.05 * sin(a), 1.95, 1.05 * cos(a)],
          0.04,
          0x5b5a50,
          0.03,
        ).glied(
          [1.05 * sin(a), 1.95, 1.05 * cos(a)],
          [1.3 * sin(a), 1.1, 1.3 * cos(a)],
          0.016,
          0xcfe0e4,
          0.022,
        );
      }
      w.figur(0, 3.3, 0, 2.3, 0xa89a80, {
        arme: [
          [-0.2, 0.52, 0.14],
          [0.19, 0.6, 0.16],
        ],
      });
      w.glied([-0.46, 3.3, 0.34], [-0.46, 5.75, 0.3], 0.035, 0x8d8068, 0.03).put(
        'wuerfel',
        0x9c8e74,
        0.36,
        4.7,
        0.38,
        0.3,
        0.36,
        0.12,
      );
      w.fertig();
      collisions.push([X, Z, 3]);
    }
    wegBrunnen(-57.3, -328.3);
    {
      const X = -57.3,
        Z = -328.3,
        st = 0xa3695d,
        w = new Werk(X, game.ground(X, Z), Z, 2.4);
      w.put('acht', 0x9c978c, 0, 0.05, 0, 4, 0.16, 4)
        .put('acht', st, 0, 0.5, 0, 3.1, 0.85, 3.1)
        .put('acht', 0xb07a6c, 0, 0.9, 0, 3.3, 0.14, 3.3)
        .put('acht', 0x4f6f74, 0, 0.98, 0, 2.8, 0.02, 2.8);
      w.put('wuerfel', st, 0, 2.2, 0, 0.44, 2.6, 0.44)
        .put('wuerfel', 0xb07a6c, 0, 3.5, 0, 0.66, 0.16, 0.66)
        .put('wuerfel', st, 0, 3.65, 0, 0.54, 0.16, 0.54)
        .figur(0, 3.73, 0, 1.75, st, {
          arme: [
            [-0.12, 0.6, 0.17],
            [0.14, 0.56, 0.17],
          ],
        })
        .put('wuerfel', 0xb98a7c, 0, 4.78, 0.33, 0.24, 0.32, 0.07);
      w.fertig();
      collisions.push([X, Z, 1.9]);
    }

    // ---- St. Mangen: weisser Turm, rote Zifferblätter, Vordach am Westgiebel
    {
      const uhr = placed(
        tex(512, 512, (g, f) => {
          g.clearRect(0, 0, 512, 512);
          g.translate(256, 256);
          let kreis = (r, c) => {
            g.fillStyle = c;
            g.beginPath();
            g.arc(0, 0, r, 0, 7);
            g.fill();
          };
          kreis(254, '#d8b45a');
          kreis(244, '#a8392b');
          g.lineWidth = 5;
          g.strokeStyle = '#d8b45a';
          g.beginPath();
          g.arc(0, 0, 150, 0, 7);
          g.stroke();
          g.globalCompositeOperation = 'destination-out';
          kreis(146, '#000');
          g.globalCompositeOperation = 'source-over';
          g.fillStyle = '#f0d27c';
          g.font = 'bold 62px Georgia';
          g.textAlign = 'center';
          'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((n) => {
            g.fillText(n, 0, -175, 64);
            g.rotate(PI / 6);
          });
        }),
      );
      uhr.alphaTest = 0.5;
      const zeiger = 0xe2bd5c,
        l0 = (x, z, u, v) => hypot(x - u, z - v);
      for (let [x, z, u, v, b, e, r, , up] of wallsOf('109648925')) {
        let f = wandRahmen(x, z, u, v, b, e);
        if (e > 30) {
          let Y = (y) => y - b;
          f.flaeche(uhr, -1.95, 1.95, Y(26.55), Y(30.45), 0.12);
          f.add('rund', 0, Y(28.5), 0.08, 1.3, 1.2, 1, 0xb9b2a4);
          f.add('laden', 0, Y(28.5), 0.1, 1.3, 1.2, 1, 0x6f726c);
          f.add('part', 0.22, Y(28.95), 0.24, 0.14, 1.5, 0.05, zeiger, -0.5);
          f.add('part', -0.42, Y(28.2), 0.24, 0.17, 1, 0.05, zeiger, 1);
          f.add('part', 0, Y(28.5), 0.26, 0.3, 0.3, 0.06, zeiger);
          f.add('part', 0, Y(25.6), 0.14, f.l + 0.26, 0.34, 0.3, 0x8b877c);
          f.add('part', 0, Y(21.2), 0.05, f.l + 0.1, 0.14, 0.12, 0xcfcabd);
          f.add('rund', 0, Y(31.95), 0.05, 0.62, 0.62, 1, 0xa9a294);
          f.add('laden', 0, Y(31.95), 0.07, 0.62, 0.62, 1, 0x6c6f6a);
          for (let s of [-1, 1]) {
            f.add(
              'part',
              s * f.l * 0.26,
              Y(32.35),
              0.3,
              ((f.l * 0.5) / cos(0.72)) * 0.98,
              0.24,
              0.55,
              0x5a6159,
              -s * 0.72,
            );
            f.add('part', s * (f.l / 2 - 0.05), Y(30.75), 0.34, 0.6, 0.22, 0.6, 0x5a6159);
          }
          if (!up) f.add('arch', 0, Y(17), 0.05, 0.55, 0.9, 1, 0x3a3f42);
        } else {
          // Schiff: schlanke Rundbogenfenster ohne Wandpfeiler
          let giebel = l0(x, z, u, v) > 10 && x < -80,
            n = giebel ? 2 : Math.max(1, Math.round(f.l / 5)),
            s = f.l / n,
            h = Math.min(2.1, f.H * 0.2);
          if (f.l > 3 && f.H > 6.5 && !up)
            for (let i = 0; i < n; i++) {
              let m = (i + 0.5) * s - f.l / 2,
                y = giebel ? 4.9 : f.H * 0.5;
              f.add('rund', m, y, 0.05, 1.35, h, 1.2, 0xb0a999);
              f.add('arch', m, y, 0.07, 1.3, h, 1, 0xaab4b8);
              for (let t of [-0.22, 0.22]) f.add('trim', m + t, y - 0.1, 0.1, 0.05, h * 1.75, 0.05, 0xefece2);
              for (let t of [-0.5, -0.1, 0.3]) f.add('trim', m, y + t * h, 0.1, 1.25, 0.05, 0.05, 0xefece2);
            }
          if (f.l > 2) f.add('part', 0, 0.25, 0.1, f.l + 0.05, 0.9, 0.16, 0xb7b1a4);
          if (f.l > 2 && r - e < 3) f.add('part', 0, f.H - 0.15, 0.25, f.l + 0.2, 0.3, 0.35, 0xd6d1c4);
          if (giebel) {
            for (let s of [-1, 1]) {
              f.add('part', s * 1.45, 1.75, 1.75, 0.26, 3.1, 0.26, 0xbcb5a5);
              f.add('part', s * 1.45, 3.25, 1.8, 0.4, 0.2, 0.4, 0xa9a294);
            }
            f.add('part', 0, 3.5, 1.9, 3.7, 0.3, 1.95, 0xc9c2b2);
            f.add('part', 0, 0.08, 2.2, 4, 0.24, 2.2, 0x9b968b);
            tri(whiteWall, f.pt(-1.85, 3.65, 1.85), f.pt(1.85, 3.65, 1.85), f.pt(0, 4.6, 1.85));
            for (let s of [-1, 1]) {
              f.add('part', s * 0.95, 4.2, 2, 2.2, 0.14, 2.05, 0x6b5a50, -s * 0.475);
            }
            f.add('tor', 0, 1.6, 0.1, 1.7, 2.6, 1, 0x5d4634);
            f.add('rund', 0, 9.6, 0.05, 1, 1.1, 1, 0xb0a999);
            f.add('arch', 0, 9.6, 0.07, 1, 1.1, 1, 0xaab4b8);
          }
        }
      }
      // Kugel und Hahn auf der Spitze
      let cx = -68.2,
        cz = -344.8,
        w = new Werk(cx, 0, cz, 0.6),
        gold = 0xd9b04e;
      w.glied([0, 46.6, 0], [0, 49.4, 0], 0.06, 0x6b6a5c, 0.03)
        .put('kugel', gold, 0, 47.4, 0, 0.62)
        .put('kugel', gold, 0, 48.2, 0, 0.3)
        .put('kugel', gold, 0.05, 49.5, 0, 0.8, 0.34, 0.08)
        .put('kugel', gold, 0.42, 49.75, 0, 0.24, 0.26, 0.08)
        .put('kegel', gold, -0.45, 49.75, 0, 0.4, 0.6, 0.06, 0, 0, 0.7);
      for (let [x, z, u, v, , e, r] of wallsOf('109648925'))
        if (e > 30) w.at(0, 0, 0).put('kugel', gold, (x + u) / 2, 34.2, (z + v) / 2, 0.34);
      w.fertig();
    }

    // ---- UBS-Palast am Multertor: Sandstein, Portikus, Kupfergruppen
    const kupfer = 0x5d9a84,
      kupfer2 = 0x4a8271,
      sand = 0xb3ab9b,
      sand2 = 0xa39b8b;
    function gruppe(w, x, y, z, rot, k = 1) {
      let K = w.M.clone();
      w.M.multiply(new T.Matrix4().makeRotationY(0));
      w.at(x, y, z, rot, k);
      w.put('wuerfel', sand, 0, 0.15, 0, 2.6, 0.3, 1);
      w.put('kugel', kupfer2, 0, 0.9, 0, 1, 1.3, 0.5).put('kugel', kupfer, 0, 1, 0.2, 0.7, 0.9, 0.3);
      for (let s of [-1, 1]) {
        w.glied([s * 0.7, 0.5, 0.1], [s * 0.62, 1.5, 0], 0.26, kupfer, 0.2)
          .put('kugel', kupfer, s * 0.6, 1.95, 0.05, 0.3, 0.36, 0.32)
          .glied([s * 0.7, 0.6, 0.1], [s * 1.2, 0.45, 0.45], 0.2, kupfer2, 0.13)
          .glied([s * 0.8, 1.5, 0], [s * 1.25, 1.9, 0.1], 0.09, kupfer, 0.06)
          .glied([s * 0.5, 1.5, 0.05], [s * 0.2, 1.6, 0.3], 0.08, kupfer, 0.06);
      }
      w.put('kugel', kupfer2, 0, 1.75, 0, 0.5, 0.5, 0.35);
      w.M.copy(K);
    }
    {
      const w = new Werk(),
        dach = schiefer;
      let ecke = 0;
      for (let [x, z, u, v, b, e, r, , up] of wallsOf('290512542')) {
        let f = wandRahmen(x, z, u, v, 2.9, e),
          { l, H, add } = f,
          mitte = Math.abs(l - 14) < 0.1,
          n = Math.max(1, Math.round(l / (mitte ? 4.4 : 3.3))),
          s = l / n;
        if (up) continue;
        add('part', 0, 0.3, 0.22, l + 0.1, 1.4, 0.34, 0x8e877a);
        add('part', 0, 5.35, 0.34, l + 0.2, 0.5, 0.5, sand2);
        add('part', 0, 14.4, 0.75, l + 0.5, 0.55, 0.9, sand2);
        add('part', 0, 13.9, 0.35, l + 0.2, 0.5, 0.45, sand);
        for (let y = 1.4; y < 5; y += 0.58) add('trim', 0, y, 0.03, l, 0.06, 0.06, 0x857e70);
        if (l < 2.5) {
          ecke += l;
          if (l > 0.6 && ecke > 2.4) {
            ecke = 0;
            for (let [y, h] of [
              [2.9, 1.6],
              [8.2, 1.7],
            ]) {
              add('arch', 0, y, 0.07, 1, h, 1, 0xaab4ba);
              add('ring', 0, y, 0.04, 1.03, h, 1.3, sand2);
            }
            add('pane', 0, 12.1, 0.06, 0.95, 2.1, 1, 0xb6c0c6);
            add('frame', 0, 12.1, 0.05, 0.95, 2.1, 1, sand2);
          }
          continue;
        }
        if (!mitte) f.flaeche(dach, -l / 2, l / 2, 14.7, H - 0.1, 0.2, l / 2.2, 1.5);
        add('part', 0, H, 0.45, l + 0.3, 0.34, 0.7, mitte ? sand2 : 0x5d6a62);
        for (let i = 0; i <= n; i++) {
          let m = Math.max(-l / 2 + 0.35, Math.min(l / 2 - 0.35, i * s - l / 2));
          add('part', m, 9.75, 0.24, 0.56, 8.3, 0.3, sand);
          add('part', m, 13.4, 0.34, 0.74, 0.45, 0.42, sand2);
          add('part', m, 5.85, 0.34, 0.74, 0.5, 0.42, sand2);
          if (mitte) add('part', m, 16.4, 0.24, 0.6, 3.2, 0.3, sand);
        }
        for (let i = 0; i < n; i++) {
          let m = (i + 0.5) * s - l / 2;
          add('arch', m, 2.9, 0.07, 1.6, 1.68, 1, 0xaab4ba);
          add('ring', m, 2.9, 0.03, 1.64, 1.68, 1.3, sand2);
          add('trim', m, 2.9, 0.1, 0.08, 3.1, 0.06, 0x4a4642);
          add('trim', m, 3.4, 0.1, 1.55, 0.08, 0.06, 0x4a4642);
          add('arch', m, 8.2, 0.07, 1.55, 1.78, 1, 0xb6c0c6);
          add('ring', m, 8.2, 0.05, 1.6, 1.78, 1.6, sand2);
          add('trim', m, 8.2, 0.1, 0.08, 3.3, 0.06, 0xe9e5da);
          add('trim', m, 8.9, 0.1, 1.5, 0.08, 0.06, 0xe9e5da);
          add('part', m, 6.35, 0.5, 1.9, 0.5, 0.3, sand2);
          add('part', m, 10.15, 0.3, 0.4, 0.6, 0.2, sand);
          add('pane', m, 12.1, 0.06, 1.45, 2.1, 1, 0xb6c0c6);
          add('frame', m, 12.1, 0.05, 1.45, 2.1, 1, sand2);
          add('sash', m, 12.1, 0.05, 1.45, 2.1);
          add('hood', m, 13.35, 0.05, 1.5, 1.3, 1.2, sand2);
          if (mitte) {
            add('arch', m, 16.7, 0.08, 1.7, 1.5, 1, 0xb6c0c6);
            add('ring', m, 16.7, 0.06, 1.75, 1.5, 1.5, sand2);
          } else {
            add('part', m, 16, 1, 1.9, 2.5, 1.1, sand);
            add('pane', m, 16.1, 1.04, 1.1, 1.7, 1, 0xaab4ba);
            add('sash', m, 16.1, 1.03, 1.1, 1.7);
            add('part', m, 17.4, 1.15, 2.3, 0.25, 1.3, sand2);
            add('part', m, 17.7, 1, 1.4, 0.4, 1.1, 0x5d6a62);
          }
        }
        if (mitte) {
          let q = (m, y, d) => f.pt(m, y, d),
            c = 0x9a6c5e;
          // Portikus mit vier Säulenpaaren
          for (let k of [-5.6, -1.95, 1.95, 5.6]) {
            w.at(...q(k, 0, 4.55), f.rot);
            w.put('wuerfel', sand2, 0, 0.65, 0, 1.95, 1.5, 1.05);
            for (let t of [-0.48, 0.48])
              w.put('stab', sand, t, 1.52, 0, 0.84, 0.26, 0.84)
                .put('stab', c, t, 3.15, 0, 0.62, 3.2, 0.62)
                .put('wuerfel', sand, t, 4.85, 0, 0.86, 0.3, 0.86);
          }
          w.at(...q(0, 0, 0), f.rot);
          w.put('wuerfel', sand, 0, 5.35, 2.7, 13.4, 0.75, 5)
            .put('wuerfel', sand2, 0, 5.83, 2.75, 13.9, 0.22, 5.4)
            .put('wuerfel', sand, 0, 6.85, 5.1, 13.3, 0.16, 0.36)
            .put('wuerfel', sand, 0, 6.02, 5.1, 13.3, 0.16, 0.36);
          for (let i = 0; i < 40; i++) {
            let m = -6.4 + i * 0.33;
            w.put('stab', sand2, m, 6.43, 5.1, 0.16, 0.7, 0.16);
          }
          for (let k of [-6.5, -1.95, 1.95, 6.5]) w.put('wuerfel', sand, k, 6.5, 5.1, 0.55, 1.1, 0.5);
          for (let j = 0; j < 3; j++)
            w.put('wuerfel', 0xa8a295, 0, 0.1 + j * 0.16, 5.9 - j * 0.35, 9.5, 0.16, 1);
          for (let k of [-5.6, -1.95, 1.95, 5.6]) collisions.push([q(k, 0, 4.55)[0], q(k, 0, 4.55)[2], 0.9]);
          // Giebelstück, Kupfergruppen und Kranz auf dem Turm
          w.put('wuerfel', sand, 0, H + 0.9, -0.3, 5, 1.8, 1.2).put(
            'rund',
            sand2,
            0,
            H + 1.8,
            -0.3,
            5.2,
            1.2,
            2.4,
            0,
            PI / 2,
          );
          gruppe(w, ...q(0, H + 2.3, 0.1), f.rot, 1.5);
          for (let k of [-6, 6]) gruppe(w, ...q(k, H + 0.15, 0.15), f.rot, 1.05);
        }
      }
      let T4 = [
        [-203, 54.8],
        [-202.5, 62.3],
        [-199.1, 62.1],
        [-199.6, 54.6],
      ];
      w.at(0, 0, 0);
      T4.forEach((a, i) => {
        let b = T4[(i + 1) % 4];
        w.glied([a[0], 30.9, a[1]], [a[0], 32.6, a[1]], 0.1, 0x3f4a46, 0.04)
          .put('kugel', kupfer2, a[0], 32.5, a[1], 0.3)
          .glied([a[0], 31.6, a[1]], [b[0], 31.6, b[1]], 0.05, 0x3f4a46)
          .glied([a[0], 30.95, a[1]], [b[0], 30.95, b[1]], 0.16, 0x3f4a46);
        let n = Math.round(hypot(a[0] - b[0], a[1] - b[1]) / 0.5);
        for (let k = 1; k < n; k++) {
          let x = a[0] + ((b[0] - a[0]) * k) / n,
            z = a[1] + ((b[1] - a[1]) * k) / n;
          w.glied([x, 30.9, z], [x, 31.9, z], 0.03, 0x3f4a46, 0.015);
        }
      });
      w.fertig();
    }

    // ---- Geschäftshaus am Broderbrunnen: dunkles Erdgeschoss, Fensterbänder, blaue Brüstungen
    for (let [x, z, u, v, b, e, r, , up] of wallsOf('295062461')) {
      let f = wandRahmen(x, z, u, v, b, e),
        { l, H, add } = f;
      if (up || l < 1.2) continue;
      let n = Math.max(1, Math.round(l / 1.7)),
        s = l / n,
        fl = (H - 4.9) / 5,
        weiss = 0xe6e8e8;
      add('part', 0, 2.3, 0.02, l, 4.6, 0.1, 0x23272a);
      for (let i = 0; i < n; i += 1) {
        let m = (i + 0.5) * s - l / 2;
        add('pane', m, 2.35, 0.05, s * 0.9, 3.9, 1, 0x8d989e);
        add('trim', m - s / 2, 2.3, 0.12, 0.1, 4.5, 0.12, 0x15181a);
      }
      add('part', 0, 4.75, 0.4, l + 0.3, 0.5, 0.5, weiss);
      add('part', 0, H - 0.2, 0.5, l + 0.5, 0.5, 0.6, weiss);
      for (let k = 0; k < 5; k++) {
        let y = 5 + k * fl;
        add('part', 0, y + 0.55, 0.1, l, 0.95, 0.16, 0x34486b);
        add('part', 0, y + 1.1, 0.2, l, 0.14, 0.24, weiss);
        add('part', 0, y + fl - 0.05, 0.2, l, 0.16, 0.24, weiss);
        for (let i = 0; i < n; i++) {
          let m = (i + 0.5) * s - l / 2;
          add('pane', m, y + 1.15 + (fl - 1.2) / 2, 0.06, s * 0.94, fl - 1.25, 1, 0xb9c6d0);
        }
      }
      for (let i = 0; i <= n; i++)
        add('part', i * s - l / 2, 5 + (H - 5) / 2, 0.26, 0.14, H - 5, 0.24, weiss);
    }

    // ---- Textilmuseum «Palazzo Rosso»: Ziegelrot mit grauem Stein, heller Dachstock, Portal
    {
      const grau = 0x918a7c,
        hell = placed(plasterTex(16), 0xd8cdb4),
        w = new Werk();
      for (let [x, z, u, v, b, e, r, , up] of wallsOf('295062463')) {
        let f = wandRahmen(x, z, u, v, 3, e),
          { l, H, add } = f;
        if (up || l < 2.4) continue;
        let n = Math.max(1, Math.round(l / 3.15)),
          s = l / n,
          tuer = Math.abs(l - 4) < 0.1 && Math.abs((x + u) / 2 + 252.9) < 1;
        add('part', 0, 0.6, 0.3, l + 0.1, 2.4, 0.4, 0x8a8376);
        add('part', 0, 1.85, 0.4, l + 0.2, 0.2, 0.5, grau);
        for (let y of [0.5, 1.05]) add('trim', 0, y - 0.2, 0.5, l, 0.05, 0.05, 0x67624f);
        add('part', 0, 6.3, 0.28, l + 0.2, 0.42, 0.4, grau);
        add('part', 0, 11.2, 0.24, l + 0.16, 0.34, 0.36, grau);
        f.flaeche(hell, -l / 2, l / 2, 15.4, Math.max(15.8, H), 0.1, l / 3, 1.3);
        add('part', 0, 14.55, 0.2, l + 0.1, 0.5, 0.3, grau);
        add('part', 0, 15.25, 0.95, l + 0.9, 0.42, 1.1, grau);
        let k = Math.round(l / 0.75);
        for (let i = 0; i < k; i++)
          add('part', ((i + 0.5) * l) / k - l / 2, 14.85, 0.75, 0.24, 0.42, 0.7, 0xa59e8f);
        add('part', 0, H - 0.15, 0.5, l + 0.5, 0.4, 0.7, 0xb5ab95);
        for (let i = 0; i < n; i++) {
          let m = (i + 0.5) * s - l / 2;
          if (!tuer) {
            add('pane', m, 0.95, 0.53, 1.1, 0.6, 1, 0x555c60);
            add('pane', m, 3.95, 0.07, 1.4, 2.4, 1, 0xb5bfc4);
            add('frame', m, 3.95, 0.06, 1.4, 2.4, 1.3, grau);
            add('sash', m, 3.95, 0.06, 1.4, 2.4, 1, 0x6b5a4a);
            add('part', m, 5.5, 0.3, 1.9, 0.24, 0.34, grau);
          }
          add('arch', m, 8.75, 0.07, 1.9, 2.05, 1, 0xb5bfc4);
          add('ring', m, 8.75, 0.05, 1.95, 2.05, 1.5, grau);
          for (let t of [-0.48, 0, 0.48]) add('trim', m + t, 8.6, 0.1, 0.08, 3.5, 0.06, 0x6b5a4a);
          add('trim', m, 9.5, 0.1, 1.85, 0.12, 0.06, 0x6b5a4a);
          add('part', m, 10.75, 0.36, 0.45, 0.7, 0.3, 0xa59e8f);
          add('part', m, 6.85, 0.34, 2.3, 0.24, 0.34, grau);
          for (let t of [-0.55, 0.55]) {
            add('pane', m + t, 12.85, 0.07, 0.8, 1.9, 1, 0xb5bfc4);
            add('frame', m + t, 12.85, 0.06, 0.8, 1.9, 1.2, grau);
            add('sash', m + t, 12.85, 0.06, 0.8, 1.9, 1, 0x6b5a4a);
          }
          if (H > 17.2)
            for (let t of [-0.55, 0.55]) {
              add('pane', m + t, 16.9, 0.14, 0.75, 1.2, 1, 0xa5afb4);
              add('frame', m + t, 16.9, 0.13, 0.75, 1.2, 1, 0xb9ae98);
            }
        }
        if (tuer) {
          w.at(...f.pt(0, 0, 0), f.rot);
          for (let q of [-1, 1])
            w.put('wuerfel', grau, q * 1.6, 0.75, 0.45, 0.95, 1.9, 0.9)
              .put('stab', 0xa39c8e, q * 1.6, 3.3, 0.45, 0.55, 3.2, 0.55)
              .put('wuerfel', grau, q * 1.6, 5, 0.45, 0.8, 0.3, 0.8);
          w.put('wuerfel', grau, 0, 5.45, 0.45, 4.5, 0.55, 1).put(
            'wuerfel',
            0xa39c8e,
            0,
            5.85,
            0.5,
            4.9,
            0.24,
            1.25,
          );
          for (let j = 0; j < 4; j++)
            w.put('wuerfel', 0xa8a295, 0, 0.1 + j * 0.17, 1.5 - j * 0.3, 2.6, 0.18, 0.9);
          add('arch', 0, 2.75, 0.12, 2.1, 2.15, 1, 0xd9b25a);
          add('ring', 0, 2.75, 0.08, 2.15, 2.15, 2, 0xa39c8e);
          add('part', 0, 2.1, 0.16, 0.1, 2.8, 0.06, 0x3a3632);
          add('part', 0, 3.45, 0.16, 2.1, 0.14, 0.08, 0x3a3632);
          // Weisse Spitzen-Skulptur über dem Portal
          for (let i = 0; i < 5; i++) {
            let a = i * 0.55 - 1.1;
            w.put(
              new T.TorusGeometry(0.5, 0.07, 4, 14),
              0xf2f1ec,
              a * 1.1,
              6.75 + 0.25 * cos(a * 2),
              0.55 + 0.1 * (i % 2),
              1,
              0.85,
              1,
              a * 0.3,
              0.25,
            );
            w.put(
              new T.TorusGeometry(0.24, 0.06, 4, 10),
              0xf2f1ec,
              a * 1.1,
              6.75 + 0.25 * cos(a * 2),
              0.6 + 0.1 * (i % 2),
              1,
              0.85,
              1,
              a * 0.3,
              0.25,
            );
          }
        }
      }
      w.fertig();
    }
  }
  alongWalls(
    (X, Z) => X < -49 && X > -178 && Math.abs(Z + 0.85 * X + 72) < 12,
    11,
    (p) => {
      p(1.05, 6, 0.07, 0.07, 2.1, 0x43413d);
      p(1.15, 5.1, 0.05, 1.7, 1.7, 0xb01620);
      p(1.15, 5.1, 0.07, 1.06, 0.33, 0xfffdf0);
      p(1.15, 5.1, 0.07, 0.33, 1.06, 0xfffdf0);
    },
  );
  alongWalls(
    (X, Z) => X > 0 && X < 130 && Math.abs(Z + 40) < 14,
    15,
    (p) => {
      p(0.5, 4.5, 0.07, 0.07, 1, 0x232829);
      p(0.95, 4.1, 0.36, 0.62, 0.36, 0x30302e);
      p(0.95, 4.08, 0.38, 0.44, 0.38, 0xffe3a6);
    },
  );
}
