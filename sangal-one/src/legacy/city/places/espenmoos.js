// SANGAL ONE · Espenmoos: früheres Stadion, heute Sportanlage. Haupttribüne mit Bogendach, Rasen, Kunstrasen, Flutlicht, Netze
import * as T from 'three';
import { game } from '../../core/state.js';
import { QUARTER_HOUSES, landmark } from '../district-build.js';
import { PI, atan2, box, cos, grain, hypot, mat, mesh, quad, rand, sin, tex } from '../../core/renderer.js';
import { plasterTex, put } from '../facades.js';
import { DETAIL } from '../../core/quality/levels.js';
import { tileHeight } from '../districts.js';
import { slat } from '../../core/parts.js';
import { trainingObstacles } from '../../../app/football/training-feature';
import { content } from '../../core/loaded-data.js';

export function setup() {
  {
    Object.assign(QUARTER_HOUSES, { 1243154405: { hide: true }, 1496209763: { hide: true } });
    // Vorderkante der Tribüne: m entlang, d nach hinten; Traufhöhen vorne und Umriss hinten sind vermessen
    const F0 = [1433.1, -1486.7],
      E = [0.857, 0.5153],
      L = 93.6,
      BODEN = -17.05;
    const punkt = (m, d, y) => [F0[0] + E[0] * m - E[1] * d, y, F0[1] + E[1] * m + E[0] * d],
      ROT = -atan2(E[1], E[0]) + PI;
    const mix = (t, v) => {
      for (let i = 1; i < t.length; i++)
        if (v <= t[i][0]) {
          let k = (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0]);
          return t[i - 1].map((a, n) => a + (t[i][n] - a) * k);
        }
      return t.at(-1);
    };
    const VORNE = [
      [0, -13.8],
      [4.5, -11.6],
      [7.6, -10.85],
      [17.7, -7.9],
      [20.5, -7.1],
      [31.5, -5.4],
      [42.8, -4.6],
      [44.4, -4.5],
      [58.3, -4.95],
      [72.2, -6.9],
      [83.6, -10.4],
      [93.6, -13.8],
    ];
    const HINTEN = [
      [1433.8, -1485, -13.43],
      [1435.4, -1481.4, -12.22],
      [1438.7, -1475.4, -10.3],
      [1441.7, -1470.8, -9.18],
      [1445.7, -1465.5, -7.88],
      [1449.1, -1461.8, -7.16],
      [1455, -1456.2, -6.27],
      [1458.4, -1453.4, -5.97],
      [1462.9, -1450.2, -5.72],
      [1471.1, -1445.6, -5.9],
      [1480.2, -1442, -6.8],
      [1491.5, -1439.1, -8.5],
      [1498.9, -1438.3, -10.15],
      [1506.1, -1438.1, -12.03],
      [1511.8, -1438.4, -13.5],
    ].map(([X, Z, y]) => {
      let a = X - F0[0],
        b = Z - F0[1];
      return [a * E[0] + b * E[1], -a * E[1] + b * E[0], y];
    });
    HINTEN.unshift([0, 0, -13.8]);
    HINTEN.push([L, 0, -13.8]);
    // Gleich lange Felder: Ort hinten zu jedem Ort vorne
    const feld = (u) => {
      let m = u * L,
        [, vy] = mix(VORNE, m),
        k = 1e-3 + u * 0.998,
        h = mix(HINTEN, HINTEN[0][0] + k * (HINTEN.at(-1)[0] - HINTEN[0][0]));
      return [m, vy, h[0], h[1], h[2]];
    };
    const tiefe = (m) => mix(HINTEN, Math.max(HINTEN[0][0], Math.min(HINTEN.at(-1)[0], m)))[1];
    const blechdach = mat(
        tex(64, 64, (g, f) => {
          f(0, 0, 64, 64, '#9aa09f');
          for (let x = 0; x < 64; x += 16) {
            f(x, 0, 3, 64, '#767d7c');
            f(x + 3, 0, 3, 64, '#b9bfbd');
          }
          grain(g, 10);
        }),
      ),
      unten = mat(
        tex(64, 64, (g, f) => {
          f(0, 0, 64, 64, '#4b4c49');
          for (let x = 0; x < 64; x += 8) {
            f(x, 0, 3, 64, '#353634');
            f(x + 4, 0, 1, 64, '#5d5e5a');
          }
        }),
      ),
      blende = mat(null, 0xe7e9e8),
      grau = mat(plasterTex(16), 0xb9b7b0),
      glasband = mat(
        tex(128, 64, (g, f) => {
          f(0, 0, 128, 64, '#c9d3d2');
          f(0, 0, 128, 26, '#dfe6e4');
          for (let x = 0; x < 128; x += 32) f(x, 0, 3, 64, '#4a4f4f');
        }),
      );
    const sitze = mat(
      tex(128, 64, (g, f) => {
        f(0, 0, 128, 64, '#77756f');
        for (let i = 0; i < 4; i++) {
          f(i * 32 + 3, 8, 26, 44, '#1f7d45');
          f(i * 32 + 5, 10, 22, 12, '#37a060');
          f(i * 32 + 3, 48, 26, 6, '#135a30');
        }
      }),
    );
    const netz = new T.MeshStandardMaterial({
        map: tex(64, 64, (g) => {
          g.clearRect(0, 0, 64, 64);
          g.strokeStyle = '#eef0ee';
          g.lineWidth = 2.4;
          for (let i = 0; i <= 64; i += 16) {
            g.beginPath();
            g.moveTo(i, 0);
            g.lineTo(i, 64);
            g.moveTo(0, i);
            g.lineTo(64, i);
            g.stroke();
          }
        }),
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      zaun = new T.MeshStandardMaterial({
        map: tex(64, 64, (g) => {
          g.clearRect(0, 0, 64, 64);
          g.strokeStyle = '#5d6a62';
          g.lineWidth = 3;
          for (let i = -64; i <= 64; i += 16) {
            g.beginPath();
            g.moveTo(i, 0);
            g.lineTo(i + 64, 64);
            g.moveTo(i + 64, 0);
            g.lineTo(i, 64);
            g.stroke();
          }
        }),
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      });
    // Spielfeld als Bild: Streifen und alle Linien, Masse in Metern
    function spielfeld(W, H, rand0, farben) {
      let w = DETAIL.big ? 2048 : 1024,
        k = w / (W + 2 * rand0),
        h = Math.round((H + 2 * rand0) * k),
        m = mat(
          tex(w, h, (g, f) => {
            f(0, 0, w, h, farben[0]);
            for (let i = 0; i < 18; i += 2)
              f(rand0 * k + (i * W * k) / 18, 0, (W * k) / 18 + 1, h, farben[1]);
            if (farben[2])
              for (let i = 0; i < 260; i++) {
                let r = (1 + rand() * 5) * k,
                  X = rand() * w,
                  Y = rand() * h,
                  l = g.createRadialGradient(X, Y, 0, X, Y, r);
                l.addColorStop(0, farben[2]);
                l.addColorStop(1, '#00000000');
                f(X - r, Y - r, 2 * r, 2 * r, l);
              }
            grain(g, 22);
            g.translate(rand0 * k, rand0 * k);
            g.scale(k, k);
            g.strokeStyle = '#f4f6ef';
            g.lineWidth = 0.13;
            let R = (x, y, a, b) => g.strokeRect(x, y, a, b),
              B = (x, y, r, s, e) => {
                g.beginPath();
                g.arc(x, y, r, s, e);
                g.stroke();
              };
            R(0, 0, W, H);
            R(0, 0, W / 2, H);
            B(W / 2, H / 2, 9.15, 0, 7);
            for (let s of [0, 1]) {
              let X = (a) => (s ? W - a : a);
              for (let [a, b] of [
                [16.5, 40.3],
                [5.5, 18.3],
              ])
                R(s ? W - a : 0, H / 2 - b / 2, a, b);
              g.beginPath();
              g.rect(s ? 0 : 16.5, 0, W - 16.5, H);
              g.save();
              g.clip();
              B(X(11), H / 2, 9.15, 0, 7);
              g.restore();
              for (let y of [0, H]) B(X(0), y, 1, 0, 7);
            }
            g.fillStyle = '#f4f6ef';
            for (let x of [11, W / 2, W - 11]) {
              g.beginPath();
              g.arc(x, H / 2, 0.2, 0, 7);
              g.fill();
            }
          }),
        );
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = -6;
      m.roughness = 0.95;
      return m;
    }
    let rasen = null,
      kunst = null;
    // Mitte, Achse, Masse der beiden Felder
    const FELDER = [
      { c: [1492.8, -1495], a: [0.8612, 0.5083], W: 102, H: 65, r: 2.5 },
      { c: [1539.2, -1549], a: [0.8594, 0.5113], W: 91, H: 57, r: 2.3 },
    ];
    const ort = (f, u, v) => [f.c[0] + f.a[0] * u - f.a[1] * v, f.c[1] + f.a[1] * u + f.a[0] * v];
    // Teil einer Fläche, der in dieser Kachel liegt, auf das Gelände legen
    function auflegen(t, f, m) {
      let P = [],
        U = [],
        nx = 26,
        nz = 17,
        A = f.W + 2 * f.r,
        B = f.H + 2 * f.r;
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          let q = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ].map(([a, b]) => [...ort(f, (a / nx - 0.5) * A, (b / nz - 0.5) * B), a / nx, 1 - b / nz]);
          for (let [ax, l, s] of [
            [0, t.x0, 1],
            [0, t.x0 + 200, -1],
          ]) {
            let o = [];
            for (let n = 0; n < q.length; n++) {
              let p = q[n],
                r = q[(n + 1) % q.length],
                a = (p[ax] - l) * s >= 0,
                b = (r[ax] - l) * s >= 0;
              if (a) o.push(p);
              if (a != b) {
                let k = (l - p[ax]) / (r[ax] - p[ax]);
                o.push(p.map((v, z) => v + (r[z] - v) * k));
              }
            }
            q = o;
          }
          for (let n = 1; n < q.length - 1; n++)
            for (let p of [q[0], q[n + 1], q[n]]) {
              P.push(p[0], tileHeight(t, p[0], p[1]) + 0.05, p[1]);
              U.push(p[2], p[3]);
            }
        }
      if (!P.length) return;
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.computeVertexNormals();
      let o = mesh(g, m, 0, 0, 0, t.group);
      o.castShadow = false;
    }
    for (let k of ['8,-6', '9,-6'])
      landmark(k, (t) => {
        rasen ||= spielfeld(102, 65, 2.5, ['#64913c', '#70a046', '#8a8a4a22']);
        kunst ||= spielfeld(91, 57, 2.3, ['#3f8a3c', '#47954a']);
        auflegen(t, FELDER[0], rasen);
        auflegen(t, FELDER[1], kunst);
      });

    landmark('9,-6', (t, group) => {
      let fest = (X, Z, r) => t.trunks.push([X, Z, r]),
        hoch = (X, Z) => (X < 1455 ? -16.9 : tileHeight(t, X, Z)),
        teil = (m, d, y, w, h, tt, c, tilt, art = 'part') =>
          put(art, ...punkt(m, d, y), ROT, w, h, tt, c, tilt);
      // Dach aus Streifen, Unterseite dunkel, helle Blende im Bogen
      let n = 40,
        D = Array.from({ length: n + 1 }, (_, i) => feld(i / n));
      for (let i = 0; i < n; i++) {
        let a = D[i],
          b = D[i + 1],
          v = (q, h) => punkt(q[0], -0.9, q[1] + h + 0.05),
          r = (q, h) => punkt(q[2], q[3] + 0.3, q[4] + h);
        quad(blechdach, v(a, 0), v(b, 0), r(b, 0), r(a, 0), 2.4, 9);
        quad(unten, v(a, -0.28), v(b, -0.28), r(b, -0.28), r(a, -0.28), 2.4, 9);
        quad(blende, v(a, -0.95), v(b, -0.95), v(b, 0.08), v(a, 0.08), 1, 1);
        // Rückwand: Mauer, Glasband, Blech unter dem Dach
        let w = (q, y) => punkt(q[2], q[3], y),
          g = (q) => BODEN - 2.4,
          top = (q) => q[4] - 0.25;
        quad(
          grau,
          w(a, g(a)),
          w(b, g(b)),
          w(b, Math.min(top(b), -13.4)),
          w(a, Math.min(top(a), -13.4)),
          0.9,
          1.4,
        );
        if (a[4] > -10 && b[4] > -10) {
          quad(unten, w(a, -13.4), w(b, -13.4), w(b, top(b) - 2.1), w(a, top(a) - 2.1), 1, 1);
          quad(glasband, w(a, top(a) - 2.1), w(b, top(b) - 2.1), w(b, top(b)), w(a, top(a)), 1, 1);
        } else
          quad(
            unten,
            w(a, Math.min(top(a), -13.4)),
            w(b, Math.min(top(b), -13.4)),
            w(b, top(b)),
            w(a, top(a)),
            1,
            1,
          );
      }
      // Sitzreihen auf ansteigenden Stufen, mit Treppenläufen
      let reihen = 0;
      for (let k = 0; k < 17; k++) {
        let d = 1.9 + k * 0.78,
          y = BODEN + 1 + k * 0.4,
          lo = null,
          hi = null;
        for (let m = 2; m < L - 2; m += 0.5)
          if (tiefe(m) > d + 1 && mix(VORNE, m)[1] > y + 2.4) {
            lo ??= m;
            hi = m;
          }
        if (lo === null || hi - lo < 4) break;
        reihen = k;
        let c = (lo + hi) / 2;
        teil(c, d + 0.5, y - 0.5, hi - lo, 1, 0.86, 0x8f8d86);
        for (let m = lo; m < hi - 0.5; m += 10.5) {
          let e = Math.min(hi, m + 9.4),
            q = (u, dd, h) => punkt(u, dd, y + h);
          quad(
            sitze,
            q(m, d + 0.2, 0.38),
            q(e, d + 0.2, 0.38),
            q(e, d + 0.62, 0.42),
            q(m, d + 0.62, 0.42),
            (e - m) / 2.1,
            0.5,
          );
          quad(
            sitze,
            q(m, d + 0.6, 0.4),
            q(e, d + 0.6, 0.4),
            q(e, d + 0.74, 0.84),
            q(m, d + 0.74, 0.84),
            (e - m) / 2.1,
            1,
          );
          if (e < hi) teil((e + Math.min(hi, m + 10.5)) / 2, d + 0.1, y - 0.2, 0.9, 0.4, 0.45, 0xb9b6ad);
        }
      }
      // Brüstung, Spielerbänke, Binder und schräge Stützen
      teil(L / 2, 0.3, BODEN + 0.65, L - 3, 1.3, 0.16, 0xe9eae8);
      teil(L / 2, 0.3, BODEN + 1.36, L - 3, 0.07, 0.26, 0x8f9492);
      for (let i = 1; i < 12; i++) {
        let [m, vy, hm, hd, hy] = feld(i / 12);
        if (hd < 4) continue;
        let a = punkt(m, -0.5, vy - 0.55),
          b = punkt(hm, hd, hy - 0.75),
          l = hypot(a[0] - b[0], a[2] - b[2]);
        put(
          'part',
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          (a[2] + b[2]) / 2,
          atan2(-(b[2] - a[2]), b[0] - a[0]),
          hypot(l, b[1] - a[1]),
          0.62,
          0.24,
          0x34352f,
          atan2(b[1] - a[1], l),
        );
        let k = 0.62,
          dm = m + (hm - m) * k,
          fy = BODEN + 1 + Math.max(0, Math.min(reihen, Math.round((hd * k - 3.6) / 0.78))) * 0.4,
          p = punkt(dm, hd * k - 1.8, fy),
          s = punkt(dm, hd * k + 0.3, vy + (hy - vy) * k - 0.9),
          q = hypot(p[0] - s[0], p[2] - s[2]);
        if (s[1] - p[1] > 2)
          put(
            'part',
            (p[0] + s[0]) / 2,
            (p[1] + s[1]) / 2,
            (p[2] + s[2]) / 2,
            atan2(-(s[2] - p[2]), s[0] - p[0]),
            hypot(q, s[1] - p[1]),
            0.2,
            0.2,
            0x6e716c,
            atan2(s[1] - p[1], q),
          );
        put('part', ...punkt(hm, hd - 0.1, (BODEN + hy) / 2), ROT, 0.3, hy - BODEN - 0.4, 0.3, 0x44463f);
      }
      // Strahler auf der Dachkante
      for (let i = 0; i < 14; i++) {
        let m = L * (0.24 + i * 0.04),
          y = mix(VORNE, m)[1];
        teil(m, -1.3, y + 0.5, 0.06, 0.9, 0.06, 0x8e9492);
        teil(m, -1.75, y + 0.95, 0.5, 0.42, 0.34, 0xd9dcda);
        teil(m, -1.95, y + 0.93, 0.42, 0.34, 0.03, 0xfff7dd, 0, 'trim');
      }
      for (let m of [37, 55]) {
        teil(m, -3.4, BODEN + 1.15, 6, 2.1, 0.08, 0x9fb0ad);
        teil(m, -3.9, BODEN + 2.2, 6.2, 0.08, 1.3, 0xe6e9e8);
        teil(m, -3.7, BODEN + 0.45, 5.6, 0.12, 0.45, 0x1f7d45);
        for (let s of [-1, 1]) teil(m + s * 3, -3.9, BODEN + 1.15, 0.08, 2.1, 1, 0x9fb0ad);
        for (let s = -2; s < 3; s++) fest(...[0, 2].map((k) => punkt(m + s * 1.3, -3.7, 0)[k]), 0.7);
      }
      for (const { x, z, radius } of trainingObstacles(content.football)) fest(x, z, radius);
      // Tore mit Netz
      for (let f of FELDER)
        for (let s of [-1, 1]) {
          let P = (v, y, d = 0) => {
              let [X, Z] = ort(f, s * (f.W / 2 + d), v);
              return [X, hoch(X, Z) + y, Z];
            },
            a = -atan2(f.a[1], f.a[0]) + PI / 2,
            st = (p, w, h, tt) => put('part', ...p, a, w, h, tt, 0xf7f8f6);
          for (let v of [-3.66, 3.66]) {
            st(P(v, 1.25), 0.12, 2.5, 0.12);
            st(P(v, 0.9, 1.9), 0.05, 1.8, 0.05);
            fest(P(v, 0)[0], P(v, 0)[2], 0.18);
            let q = [P(v, 0), P(v, 0, 1.9), P(v, 1.8, 1.9), P(v, 2.44)];
            quad(netz, ...q, 3.8, 4);
          }
          st(P(0, 2.48), 7.44, 0.12, 0.12);
          quad(netz, P(-3.66, 0, 1.9), P(3.66, 0, 1.9), P(3.66, 1.8, 1.9), P(-3.66, 1.8, 1.9), 14, 3.6);
          quad(netz, P(-3.66, 1.8, 1.9), P(3.66, 1.8, 1.9), P(3.66, 2.44), P(-3.66, 2.44), 14, 4);
          for (let u of [-1, 1])
            for (let e of [1]) {
              let [X, Z] = ort(f, (s * f.W) / 2, (u * f.H) / 2),
                y = hoch(X, Z);
              put('part', X, y + 0.75, Z, 0, 0.04, 1.5, 0.04, 0xe9e6d8);
              put('part', X + 0.18, y + 1.35, Z, 0, 0.34, 0.26, 0.02, 0xe2b53a);
            }
        }
      // Geländer und Netze entlang einer Linie; Zäune sind Hindernisse
      let linie = (a, b, h, m, art, tor = []) => {
        let l = hypot(b[0] - a[0], b[1] - a[1]),
          k = Math.max(1, Math.round(l / 3)),
          w = -atan2(b[1] - a[1], b[0] - a[0]);
        for (let i = 0; i <= k; i++) {
          let X = a[0] + ((b[0] - a[0]) * i) / k,
            Z = a[1] + ((b[1] - a[1]) * i) / k,
            g = hoch(X, Z);
          if (art == 'netz' && i % 3) continue;
          put(
            'part',
            X,
            g + h / 2,
            Z,
            w,
            art == 'netz' ? 0.12 : 0.055,
            h,
            art == 'netz' ? 0.12 : 0.055,
            art == 'rohr' ? 0xe4e7e5 : 0x4f6a58,
          );
        }
        for (let i = 0; i < k; i++) {
          if (tor.includes(i)) continue;
          let p = [i, i + 1].map((j) => {
            let X = a[0] + ((b[0] - a[0]) * j) / k,
              Z = a[1] + ((b[1] - a[1]) * j) / k;
            return [X, hoch(X, Z), Z];
          });
          if (m)
            quad(
              m,
              [p[0][0], p[0][1] + 0.05, p[0][2]],
              [p[1][0], p[1][1] + 0.05, p[1][2]],
              [p[1][0], p[1][1] + h, p[1][2]],
              [p[0][0], p[0][1] + h, p[0][2]],
              art == 'netz' ? 15 : 11,
              art == 'netz' ? h * 5 : h * 3.6,
            );
          if (art != 'netz')
            put(
              'part',
              (p[0][0] + p[1][0]) / 2,
              (p[0][1] + p[1][1]) / 2 + h,
              (p[0][2] + p[1][2]) / 2,
              w,
              l / k,
              0.055,
              0.055,
              art == 'rohr' ? 0xe4e7e5 : 0x4f6a58,
              atan2(p[1][1] - p[0][1], l / k),
            );
          for (let j = 0; j < 6; j++)
            fest(p[0][0] + ((p[1][0] - p[0][0]) * j) / 6, p[0][2] + ((p[1][2] - p[0][2]) * j) / 6, 0.16);
        }
      };
      {
        let f = FELDER[0],
          r = 3.1,
          e = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => ort(f, u * (f.W / 2 + r), v * (f.H / 2 + r - (v > 0 ? 0.6 : 0))));
        linie(e[0], e[1], 1.05, null, 'rohr', [8, 17, 26]);
        linie(e[1], e[2], 1.05, null, 'rohr', [11]);
        linie(e[3], e[0], 1.05, null, 'rohr', [11]);
      }
      {
        let f = FELDER[1],
          r = 2.9,
          e = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => ort(f, u * (f.W / 2 + r), v * (f.H / 2 + r - 0.3)));
        linie(e[0], e[1], 5, netz, 'netz');
        linie(e[1], e[2], 5, netz, 'netz', [2, 3]);
        linie(e[3], e[0], 5, netz, 'netz', [2, 3]);
        linie(e[3], e[2], 1.05, null, 'rohr', [7, 8, 22, 23]);
      }
      linie([1572.5, -1501], [1603, -1552], 1.9, zaun, 'zaun', [0, 8]);
      linie([1603, -1552], [1513, -1605], 1.9, zaun, 'zaun');
      // Flutlichtmasten: vier hohe am alten Spielfeld, zwei kleinere am Kunstrasen
      let mast = (X, Z, H, zx, zz, reihenZ) => {
        let g = hoch(X, Z),
          a = atan2(zx - X, zz - Z);
        put('part', X, g + 0.3, Z, a, 1.1, 0.7, 1.1, 0xa9a7a0);
        box(X, g + H / 2 - hoeheBei(t, X, Z), Z, 0.42, H, 0.42, 0xa6adad, 0, slat);
        box(X, g + H * 0.28 - hoeheBei(t, X, Z), Z, 0.56, H * 0.56, 0.56, 0xa6adad, 0, slat);
        for (let r = 0; r < reihenZ; r++) {
          put(
            'part',
            X + 0.25 * sin(a),
            g + H - 0.4 - r * 0.95,
            Z + 0.25 * cos(a),
            a,
            3.4,
            0.1,
            0.16,
            0x80878a,
          );
          for (let i = 0; i < 5; i++) {
            let u = (i - 2) * 0.72,
              o = 0.5;
            put(
              'part',
              X + u * cos(a) + o * sin(a),
              g + H - 0.1 - r * 0.95,
              Z - u * sin(a) + o * cos(a),
              a,
              0.58,
              0.56,
              0.34,
              0x6f777a,
            );
            put(
              'trim',
              X + u * cos(a) + (o + 0.19) * sin(a),
              g + H - 0.1 - r * 0.95,
              Z - u * sin(a) + (o + 0.19) * cos(a),
              a,
              0.5,
              0.48,
              0.02,
              0xf6f3e2,
            );
          }
        }
        fest(X, Z, 0.6);
      };
      let c0 = FELDER[0].c,
        c1 = FELDER[1].c;
      for (let [X, Z] of [
        [1456.5, -1558.5],
        [1566.5, -1496.3],
        [1529, -1431.6],
      ])
        mast(X, Z, 29, ...c0, 3);
      mast(1425.5, -1493, 29, ...c0, 3);
      mast(1512.6, -1607, 16, ...c1, 1);
      mast(1600.6, -1555.5, 16, ...c1, 1);
      // Garderobe und Kiosk am Ostende, Anzeigetafel
      {
        let X = 1533.3,
          Z = -1444.6,
          a = -1.028,
          g = hoch(X, Z),
          at = (m, d) => [X + m * cos(a) + d * sin(a), Z - m * sin(a) + d * cos(a)],
          s = (m, d, y, w, h, tt, c, k = 'part') => {
            let [u, v] = at(m, d);
            put(k, u, g + y, v, a + (d < 0 ? PI : 0), w, h, tt, c);
          };
        s(0, 0, 1.5, 17.6, 3.2, 4, 0xd8cfb9);
        s(0, 0, 3.2, 18.6, 0.22, 5.4, 0x6a6a66);
        s(0, 0, 0.15, 17.8, 0.4, 4.2, 0x8f8b82);
        for (let side of [-1, 1]) {
          s(-4.6 * side, -2.02, 1.6, 3.4, 1.3, 0.06, 0x35544a);
          s(-4.6 * side, -2.1, 0.98, 3.6, 0.1, 0.4, 0xa7805a);
          for (let m of [-0.6, 1.6]) s(m * side, -2.04, 1.15, 1, 2.2, 0.08, 0x2f6a4a);
        }
        for (let m of [-6.8, 6.9]) s(m, -2.02, 1.9, 1.5, 0.8, 1, 0xdfe6e8, 'pane');
        for (let m of [-5.5, -2.5, 0.8]) {
          let [u, v] = at(m, -5.4);
          box(u, 0.72, v, 1.9, 0.06, 0.7, 0xa7805a, a);
          for (let q of [-0.62, 0.62]) {
            let [p, r] = at(m, -5.4 + q);
            box(p, 0.44, r, 1.9, 0.05, 0.28, 0xa7805a, a);
          }
          for (let q of [-0.7, 0.7]) {
            let [p, r] = at(m + q, -5.4);
            box(p, 0.36, r, 0.08, 0.7, 1.3, 0x50554f, a);
          }
          fest(u, v, 0.9);
        }
      }
      {
        let [X, Z] = ort(FELDER[0], -57, 18),
          a = atan2(c0[0] - X, c0[1] - Z),
          g = hoch(X, Z);
        for (let s of [-1.5, 1.5])
          put('part', X + s * cos(a), g + 1.7, Z - s * sin(a), a, 0.12, 3.4, 0.12, 0x6f7674);
        put('part', X, g + 3, Z, a, 4, 1.8, 0.18, 0x1f2b26);
        let T0 = (anzeige.m ||= mat(
            tex(256, 112, (g, f) => {
              f(0, 0, 256, 112, '#1b2723');
              g.fillStyle = '#f0ede0';
              g.font = 'bold 20px Arial';
              g.fillText('HEIM', 22, 28);
              g.fillText('GAST', 170, 28);
              g.font = 'bold 62px Arial';
              g.fillStyle = '#ffd34a';
              g.fillText('0 : 0', 58, 92);
            }),
          )),
          q = (u, v) => [
            X + u * 1.9 * cos(a) + 0.12 * sin(a),
            g + 3 + v * 0.82,
            Z - u * 1.9 * sin(a) + 0.12 * cos(a),
          ];
        quad(T0, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), 1, 1);
        fest(X, Z, 1.6);
      }
    });
    const anzeige = {};
    // box zählt ab Geländehöhe; westlich der Kachel ist sie womöglich noch nicht geladen
    const hoeheBei = (t, X, Z) => game.ground(X, Z);
  }
}
