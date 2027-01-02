// SANGAL ONE · Klosterviertel von Hand: Kathedrale und St. Laurenzen in der vermessenen Stadt
import * as T from 'three';
import { game } from '../../core/state.js';
import { KIT, archShape, dice, flatColor, paneMat, placed, plasterTex, put } from '../facades.js';
import { PI, atan2, cos, hypot, mesh, pick, quad, rand, sin, tex, tri } from '../../core/renderer.js';
import { measured } from '../../core/loaded-data.js';
import { TILE_TINTS, flatRoof, shapeTris } from '../measured.js';
import { collisions } from '../trees.js';

export function setup() {
  {
    // Sammler für gemauerte und geformte Teile: ein Netz je Material, Farbe je Ecke
    const lots = new Map(),
      hue = {},
      rgb = (c) => (hue[c] ||= new T.Color(c));
    const shaped = (map, more = {}) =>
      new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.9, ...more });
    const stein = shaped(plasterTex(18, true)),
      putz = shaped(plasterTex(14)),
      blech = shaped(
        tex(128, 64, (g, f) => {
          f(0, 0, 128, 64, '#e6ebe6');
          for (let i = 0; i < 60; i++)
            f(
              rand() * 128,
              rand() * 64,
              1 + rand() * 3,
              8 + rand() * 30,
              rand() < 0.5 ? '#ffffff44' : '#5a6a6030',
            );
          for (let i = 0; i < 4; i++) {
            f(i * 32, 0, 3, 64, '#6d7a72');
            f(i * 32 + 3, 0, 2, 64, '#ffffff88');
          }
        }),
        { roughness: 0.6 },
      ),
      goldblech = shaped(null, { roughness: 0.35, metalness: 0.35 });
    const SAND = 0xbdb39d,
      HELL = 0xcdc4b0,
      DUNKEL = 0xa49a86,
      WEISS = 0xf1efe9,
      GRAU = 0xd3d1c9,
      PATINA = 0x6f8f80,
      ALTPATINA = 0x54695f,
      GOLD = 0xe2b23c,
      ROT = 0xa8322c,
      GRUEN = 0x83bba0;
    function lot(M) {
      if (!lots.has(M)) lots.set(M, { p: [], n: [], u: [], c: [] });
      return lots.get(M);
    }
    function poly(M, c, ...P) {
      let L = lot(M),
        [a, b, d] = P,
        e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        l = hypot(...n);
      if (l < 1e-6) return;
      n = n.map((v) => v / l);
      let h = hypot(n[0], n[2]),
        { r, g, b: B } = rgb(c);
      for (let i = 1; i < P.length - 1; i++)
        for (let q of [P[0], P[i], P[i + 1]]) {
          L.p.push(...q);
          L.n.push(...n);
          L.c.push(r, g, B);
          L.u.push(...(h > 0.5 ? [(q[0] * n[2] - q[2] * n[0]) / h / 3, q[1] / 3] : [q[0] / 3, q[2] / 3]));
        }
    }
    // Ortsrahmen: m nach rechts an der Wand, y Höhe, d nach aussen
    function rahmen(X, Z, rot) {
      let at = (m, y, d = 0) => [X + m * cos(rot) + d * sin(rot), y, Z - m * sin(rot) + d * cos(rot)];
      return {
        at,
        rot,
        put: (k, m, y, d, w, h, t, c, tilt) => put(k, ...at(m, y, d), rot, w, h, t, c, tilt),
        poly: (M, c, ...P) => poly(M, c, ...P.map((p) => at(...p))),
        sub: (m, d, r = 0) => {
          let p = at(m, 0, d);
          return rahmen(p[0], p[2], rot + r);
        },
      };
    }
    // Profil [aus, Höhe, Farbe] entlang eines Grundrisses ziehen; innen: Punkt auf der Innenseite
    function zug(F, path, prof, c, { zu = true, innen = [0, 0], M = stein } = {}) {
      let n = path.length,
        E = [],
        N = [];
      for (let i = 0; i < (zu ? n : n - 1); i++) {
        let [a, b] = path[i],
          [e, f] = path[(i + 1) % n],
          l = hypot(e - a, f - b),
          v = [(f - b) / l, (a - e) / l];
        if (v[0] * ((a + e) / 2 - innen[0]) + v[1] * ((b + f) / 2 - innen[1]) < 0) v = v.map((w) => -w);
        E.push(v);
      }
      for (let i = 0; i < n; i++) {
        let a = E[i - 1] || (zu ? E[n - 1] : E[0]),
          b = E[i] || E[i - 1],
          k = 1 + a[0] * b[0] + a[1] * b[1];
        N.push([(a[0] + b[0]) / k, (a[1] + b[1]) / k]);
      }
      for (let j = 1; j < prof.length; j++) {
        let [o, y] = prof[j - 1],
          [p, Y, col] = prof[j];
        for (let i = 0; i < E.length; i++) {
          let k = (i + 1) % n,
            q = (i, o, y) => [path[i][0] + N[i][0] * o, y, path[i][1] + N[i][1] * o];
          F.poly(M, col || c, q(i, o, y), q(k, o, y), q(k, p, Y), q(i, p, Y));
        }
      }
    }
    // Runde bis quadratische Körper aus Ringen [Höhe, Radius], weich schattiert
    function ringe(F, m, d, R, n, ex, c, M = blech, spin = 0) {
      let L = lot(M),
        { r, g, b } = rgb(c),
        G = R.map(([y, q, col]) =>
          Array.from({ length: n + 1 }, (_, i) => {
            let t = (i / n) * 2 * PI + spin,
              a = cos(t),
              s = sin(t),
              k = q / (Math.abs(a) ** ex + Math.abs(s) ** ex) ** (1 / ex);
            return F.at(m + k * a, y, d + k * s);
          }),
        );
      let nor = (j, i) => {
          let A = G[j][(i + 1) % n],
            B = G[j][(i + n - 1) % n],
            U = G[Math.min(R.length - 1, j + 1)][i],
            V = G[Math.max(0, j - 1)][i],
            e = A.map((v, k) => v - B[k]),
            f = U.map((v, k) => v - V[k]),
            q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
            l = hypot(...q) || 1;
          return q.map((v) => v / l);
        },
        V = G.map((g, j) => g.map((_, i) => nor(j, i)));
      for (let j = 1; j < R.length; j++) {
        let w = R[j][2] ? rgb(R[j][2]) : { r, g, b };
        for (let i = 0; i < n; i++)
          for (let [a, e] of [
            [j - 1, i],
            [j - 1, i + 1],
            [j, i + 1],
            [j - 1, i],
            [j, i + 1],
            [j, i],
          ]) {
            L.p.push(...G[a][e]);
            L.n.push(...V[a][e]);
            L.c.push(w.r, w.g, w.b);
            L.u.push((e / n) * (n > 12 ? 5 : 2), R[a][0] / 3);
          }
      }
    }
    function klumpen(F, m, y, d, a, b, c, col, M = stein, w = 0) {
      let R = [];
      for (let i = 0; i <= 4; i++) {
        let t = -PI / 2 + (i * PI) / 4;
        R.push([y + b * sin(t), Math.max(0.01, a * cos(t))]);
      }
      let G = F.sub(m, d),
        q = c / a;
      ringe(
        { at: (x, Y, z) => G.at(x * cos(w) - (Y - y) * sin(w), y + x * sin(w) + (Y - y) * cos(w), z * q) },
        0,
        0,
        R,
        6,
        2,
        col,
        M,
      );
    }
    const kugel = (F, m, y, d, r, c = GOLD, M = goldblech) =>
      ringe(
        F,
        m,
        d,
        Array.from({ length: 8 }, (_, i) => {
          let t = -PI / 2 + (i * PI) / 7;
          return [y + r * sin(t), Math.max(0.01, r * cos(t))];
        }),
        12,
        2,
        c,
        M,
      );
    // Heiligenfigur mit Gewand, Kopf und Armen
    function figur(F, m, y, d, h, c = 0x9c9484, hut = false) {
      let k = h / 2.6;
      ringe(
        F,
        m,
        d,
        [
          [y, 0.5 * k],
          [y + 0.3 * k, 0.46 * k],
          [y + 1.1 * k, 0.36 * k],
          [y + 1.6 * k, 0.44 * k],
          [y + 2.02 * k, 0.38 * k],
          [y + 2.14 * k, 0.13 * k],
        ],
        8,
        2,
        c,
        stein,
      );
      klumpen(F, m, y + 2.34 * k, d, 0.18 * k, 0.24 * k, 0.19 * k, c);
      klumpen(F, m - 0.36 * k, y + 1.5 * k, d + 0.16 * k, 0.15 * k, 0.42 * k, 0.24 * k, c);
      klumpen(F, m + 0.34 * k, y + 1.72 * k, d + 0.2 * k, 0.16 * k, 0.34 * k, 0.28 * k, c);
      if (hut)
        ringe(
          F,
          m,
          d,
          [
            [y + 2.44 * k, 0.19 * k],
            [y + 2.66 * k, 0.2 * k],
            [y + 2.95 * k, 0.02],
          ],
          6,
          2,
          c,
          stein,
        );
    }
    // Giebeldreieck mit Rahmen
    function giebelfeld(F, m, y, d, w, h, c = HELL) {
      F.poly(stein, SAND, [m - w / 2, y, d], [m + w / 2, y, d], [m, y + h, d]);
      let l = hypot(w / 2, h),
        t = atan2(h, w / 2);
      F.put('part', m, y, d, w + 0.25, 0.16, 0.5, c);
      for (let s of [-1, 1])
        F.put('part', m + (s * w) / 4, y + h / 2 + 0.06, d, l + 0.12, 0.16, 0.46, c, -s * t);
    }
    // Platte mit geschwungenem Umriss oben, folgt dem Grundriss tief(m)
    function schild(F, half, y, oben, tief, dick, c, n = 36) {
      for (let i = 0; i < n; i++) {
        let a = -half + (i * 2 * half) / n,
          b = a + (2 * half) / n,
          A = oben(a),
          B = oben(b),
          p = tief(a),
          q = tief(b);
        F.poly(stein, c, [a, y, p], [b, y, q], [b, B, q], [a, A, p]);
        F.poly(stein, DUNKEL, [b, y, q - dick], [a, y, p - dick], [a, A, p - dick], [b, B, q - dick]);
        let o = 0.16;
        F.poly(
          stein,
          HELL,
          [a, A - 0.05, p + o],
          [b, B - 0.05, q + o],
          [b, B + 0.2, q + o],
          [a, A + 0.2, p + o],
        );
        F.poly(
          blech,
          PATINA,
          [a, A + 0.2, p + o],
          [b, B + 0.2, q + o],
          [b, B + 0.2, q - dick - o],
          [a, A + 0.2, p - dick - o],
        );
        F.poly(stein, DUNKEL, [a, A - 0.05, p + o], [b, B - 0.05, q + o], [b, B - 0.05, q], [a, A - 0.05, p]);
      }
      for (let s of [-1, 1])
        F.poly(
          stein,
          c,
          [s * half, y, tief(half)],
          [s * half, y, tief(half) - dick],
          [s * half, oben(half) + 0.2, tief(half) - dick],
          [s * half, oben(half) + 0.2, tief(half)],
        );
    }
    // Eigene Fensterformen für den Baukasten
    function form(s, w, h) {
      let g = new T.ShapeGeometry(s, 8),
        p = g.attributes.position,
        u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
      return g;
    }
    function spitz(w, h, s = new T.Shape()) {
      let y = h / 2 - w * 0.866;
      s.moveTo(-w / 2, -h / 2);
      s.lineTo(w / 2, -h / 2);
      s.lineTo(w / 2, y);
      s.absarc(-w / 2, y, w, 0, PI / 3, false);
      s.absarc(w / 2, y, w, (PI * 2) / 3, PI, false);
      s.lineTo(-w / 2, -h / 2);
      return s;
    }
    // Rahmen nur mit Vorderseite, Laibung und Aussenkante
    const leiste = (aussen, loch, t, n = 4) => {
      let A = aussen.getPoints(n),
        B = loch.getPoints(n),
        p = [],
        q = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 1; i < A.length; i++) {
        let [a, b, c, d] = [A[i - 1], A[i], B[i], B[i - 1]].map((v) => [v.x, v.y]);
        q([...a, t], [...b, t], [...c, t], [...d, t]);
        q([...a, 0], [...b, 0], [...b, t], [...a, t]);
        q([...d, t], [...c, t], [...c, 0], [...d, 0]);
      }
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.computeVertexNormals();
      return g;
    };
    const glas = (w, h, fn) =>
      new T.MeshStandardMaterial({
        roughness: 0.4,
        map: tex(w, h, (g, f) => {
          let l = g.createLinearGradient(0, 0, w * 0.4, h);
          l.addColorStop(0, '#62788a');
          l.addColorStop(0.45, '#33434f');
          l.addColorStop(1, '#1f2a33');
          f(0, 0, w, h, l);
          fn(g, f, w, h);
        }),
      });
    const masswerk = (n) => (g, f, w, h) => {
      g.strokeStyle = '#10161c66';
      g.lineWidth = 1;
      for (let i = -h; i < w; i += 11) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i + h, h);
        g.moveTo(i + h, 0);
        g.lineTo(i, h);
        g.stroke();
      }
      g.strokeStyle = '#c9c0ac';
      g.lineWidth = 7;
      let y = h * 0.44,
        b = w / n;
      for (let i = 1; i < n; i++) f(i * b - 3.5, y - b * 0.2, 7, h, '#c9c0ac');
      for (let i = 0; i < n; i++) {
        g.beginPath();
        g.moveTo(i * b, y);
        g.quadraticCurveTo(i * b + b * 0.1, y - b * 0.5, i * b + b / 2, y - b * 0.8);
        g.quadraticCurveTo((i + 1) * b - b * 0.1, y - b * 0.5, (i + 1) * b, y);
        g.stroke();
      }
      let kreis = (x, Y, r) => {
        g.beginPath();
        g.arc(x, Y, r, 0, 7);
        g.stroke();
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          g.arc(x + r * 0.45 * cos((k * PI) / 2), Y + r * 0.45 * sin((k * PI) / 2), r * 0.42, 0, 7);
          g.lineWidth = 4;
          g.stroke();
          g.lineWidth = 7;
        }
      };
      if (n > 2) for (let s of [-1, 1]) kreis(w / 2 + s * w * 0.24, y - b * 1.25, w * 0.15);
      kreis(w / 2, n > 2 ? h * 0.17 : h * 0.22, w * (n > 2 ? 0.17 : 0.22));
      g.fillStyle = '#8f897a';
      for (let k = y + 30; k < h; k += h * 0.13) g.fillRect(0, k, w, 2);
    };
    const latten = new T.MeshStandardMaterial({
      roughness: 0.8,
      map: tex(32, 64, (g, f) => {
        f(0, 0, 32, 64, '#c8c8c8');
        for (let y = 0; y < 64; y += 4) f(0, y, 32, 1.5, '#4a4a4a');
        f(15, 0, 2, 64, '#777');
      }),
    });
    const holz = new T.MeshStandardMaterial({
      roughness: 0.7,
      map: tex(128, 256, (g, f) => {
        f(0, 0, 128, 256, '#a8692c');
        for (let i = 0; i < 60; i++) f(rand() * 128, 0, 1, 256, '#7a461822');
        g.strokeStyle = '#5c3413';
        g.lineWidth = 4;
        for (let x of [8, 70])
          for (let [y, h] of [
            [36, 54],
            [100, 44],
            [154, 90],
          ]) {
            g.strokeRect(x, y, 50, h);
            g.beginPath();
            g.arc(x + 25, y + h / 2, 14, 0, 7);
            g.stroke();
          }
        f(62, 0, 4, 256, '#3e2410');
      }),
    });
    Object.assign(KIT, {
      hochfenster: [
        form(archShape(1, 5.3), 1, 5.3),
        glas(96, 512, (g, f) => {
          for (let x = 0; x <= 96; x += 16) f(x - 1, 0, 2.5, 512, '#9aa3a6');
          for (let y = 0; y < 512; y += 22) f(0, y, 96, 2, '#9aa3a6');
          for (let y = 0; y < 512; y += 88) f(0, y, 96, 5, '#767d80');
        }),
      ],
      hochrahmen: [leiste(archShape(1.5, 5.8), archShape(1, 5.3, new T.Path()), 0.2), flatColor],
      spitzfenster: [form(spitz(1, 2.7), 1, 2.7), glas(128, 346, masswerk(2))],
      spitzrahmen: [leiste(spitz(1.44, 3.14), spitz(1, 2.7, new T.Path()), 0.16, 3), flatColor],
      spitzgross: [form(spitz(1, 2.7), 1, 2.7), glas(256, 691, masswerk(4))],
      laden: [form(archShape(1, 1.9), 1, 1.9), latten],
      ladenrund: [new T.CircleGeometry(0.5, 24), latten],
      sturz: [
        (() => {
          let s = new T.Shape();
          s.absarc(0, 0, 0.62, 0, PI, false);
          s.absarc(0, 0, 0.5, PI, 0, true);
          return new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 12 });
        })(),
        flatColor,
      ],
      rund: [leiste(archShape(1.3, 2.2), archShape(1, 1.9, new T.Path()), 0.16), flatColor],
      nische: [form(archShape(1, 1.9), 1, 1.9), flatColor],
      auge: [new T.CircleGeometry(0.5, 20), paneMat],
      augenring: [new T.TorusGeometry(0.55, 0.09, 3, 16), flatColor],
      tor: [form(archShape(1, 1.9), 1, 1.9), holz],
      spitztor: [form(spitz(1, 1.9), 1, 1.9), holz],
      gitter: [
        form(archShape(1, 1.9), 1, 1.9),
        new T.MeshStandardMaterial({
          roughness: 0.5,
          metalness: 0.2,
          map: tex(128, 256, (g, f) => {
            f(0, 0, 128, 256, '#191a1a');
            g.strokeStyle = '#caa03e';
            g.lineWidth = 5;
            for (let y = 0; y < 256; y += 32)
              for (let x = 0; x < 128; x += 32) {
                g.beginPath();
                g.arc(x + 16, y + 16, 15, 0, 7);
                g.stroke();
              }
            for (let x = 16; x < 128; x += 32) f(x - 1, 0, 3, 256, '#77766f');
          }),
        }),
      ],
    });
    const bogen = (F, k, m, y, d, w, h, c = HELL, tint = 0xffffff) => {
      F.put(k, m, y, d + 0.03, w, h / 1.9, 1, tint);
      F.put('rund', m, y, d, w, h / 1.9, 1.2, c);
    };
    const spitzf = (F, m, y, d, w, h, c = DUNKEL, k = 'spitzfenster') => {
      F.put(k, m, y, d + 0.04, w, h / 2.7, 1);
      F.put('spitzrahmen', m, y, d, w, h / 2.7, 1, c);
      F.put('part', m, y - h / 2 - 0.12, d + 0.1, w * 1.35, 0.2, 0.5, c);
    };
    const auge = (F, m, y, d, w, h, c = HELL, k = 'auge', tint = 0xffffff) => {
      F.put(k, m, y, d + 0.04, w, h, 1, tint);
      F.put('augenring', m, y, d + 0.03, w, h, 1.6, c);
    };
    // Vermessene Dreiecke der beiden Kirchen holen; was neu gebaut wird, fällt weg
    function vermessen(id, roofFn, wallFn) {
      let r = 0,
        w = measured.roofs;
      for (let h of measured.houses) {
        if (h[0] == id) {
          shapeTris(r, h[4], roofFn);
          shapeTris(w, h[5], wallFn);
        }
        r += h[4];
        w += h[5];
      }
    }
    function flaeche(m, p, n, k = 3) {
      let l = hypot(n[0], n[2]);
      if (l < 0.02)
        tri(
          m,
          ...p,
          p.flatMap(([x, , z]) => [x / k, z / k]),
        );
      else
        tri(
          m,
          ...p,
          p.flatMap(([x, y, z]) => [(x * n[2] - z * n[0]) / l / k, y / Math.max(l, 0.3) / k]),
        );
    }
    const lage =
      (X, Z, rot) =>
      ([x, y, z]) => [(x - X) * cos(rot) - (z - Z) * sin(rot), y, (x - X) * sin(rot) + (z - Z) * cos(rot)];
    const ecken = (a, b, k, ch) => {
      let P = [];
      for (let q = 0; q < 4; q++)
        for (let [m, d] of [
          [-b + ch, b],
          [-k, b],
          [-k, a],
          [k, a],
          [k, b],
          [b - ch, b],
        ]) {
          for (let i = 0; i < q; i++) [m, d] = [d, -m];
          P.push([m, d]);
        }
      return P;
    };
    function gelaender(F, half, y, d, c = 0xe6e1d4) {
      F.put('part', 0, y + 0.94, d, half * 2, 0.16, 0.34, c);
      F.put('part', 0, y + 0.06, d, half * 2, 0.12, 0.34, c);
      let n = Math.round(half * 5);
      for (let i = 0; i < n; i++)
        F.put('trim', ((i + 0.5) / n) * half * 2 - half, y + 0.5, d, 0.15, 0.78, 0.15, c);
    }
    function strahlen(F, m, y, d, r, c = GOLD) {
      for (let i = 0; i < 4; i++) F.put('part', m, y, d, r * 2, 0.07, 0.05, c, (i * PI) / 4);
    }

    // ---------- Kathedrale ----------
    const rot = 1.861,
      K = rahmen(26, 134.5, rot),
      kLage = lage(26, 134.5, rot),
      ziegel = TILE_TINTS[2],
      kupfer = placed(blech.map, 0x7c9a8b),
      kPutz = placed(plasterTex(14), GRAU);
    const inTurm = (p) => p.every(([m, , d]) => Math.abs(m) > 5.3 && Math.abs(m) < 16.6 && Math.abs(d) < 5.9),
      rund = (p, c, a, b) =>
        p.every(([m, , d]) => {
          let r = hypot(m - c, d + 53);
          return r > a && r < b;
        });
    vermessen(
      '131605938',
      (p, n) => {
        let q = p.map(kLage);
        if (inTurm(q) && (q[0][1] > 37 || q.some((v) => v[1] > 45))) return;
        // Dachkante hinter den neuen Schildgiebel zurücknehmen
        p = p.map((v, i) => {
          let [m, , d] = q[i];
          if (Math.abs(m) > 7 || d < 1) return v;
          let [X, , Z] = K.at(m, 0, 0.8);
          return [X, v[1], Z];
        });
        let turret = q.every(([m, y, d]) => hypot(m, d + 104) < 3.6 && y > 29.5);
        flaeche(turret ? kupfer : hypot(n[0], n[2]) < 0.12 && q[0][1] > 25 ? kupfer : ziegel, p, n, 2.2);
      },
      (p, n) => {
        let q = p.map(kLage);
        if (
          inTurm(q) ||
          q.every(([m, , d]) => Math.abs(m) < 7.2 && d > -5.4) ||
          (rund(q, 2, 16.6, 19.6) && q.every((v) => v[0] > 14.2 && v[1] < 26)) ||
          (rund(q, -2.7, 16.6, 19.6) && q.every((v) => v[0] < -15 && v[1] < 26 && v[1] > 8.8))
        )
          return;
        flaeche(
          q.every(([m, y, d]) => hypot(m, d + 104) < 3.6 && y > 29)
            ? kupfer
            : q.every(([m, , d]) => Math.abs(d + 53) < 21 && Math.hypot(m, d + 53) < 22) &&
                q.every((v) => v[1] > 25.9)
              ? ziegel
              : kPutz,
          p,
          n,
          q[0][1] > 25.9 ? 2.2 : 3,
        );
      },
    );
    const ziffer = placed(
      tex(256, 256, (g, f) => {
        let R = (r, c) => {
          g.fillStyle = c;
          g.beginPath();
          g.arc(128, 128, r, 0, 7);
          g.fill();
        };
        R(128, '#e0b444');
        R(122, '#3f7ea6');
        R(76, '#e0b444');
        R(71, '#14171a');
        R(40, '#d8a93c');
        R(36, '#7a2a1f');
        g.translate(128, 128);
        g.fillStyle = '#f0c552';
        g.font = 'bold 27px Georgia';
        g.textAlign = 'center';
        ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
          g.save();
          g.rotate((i * PI) / 6);
          g.fillText(t, 0, -86);
          g.restore();
        });
        for (let [a, l, w] of [
          [-1.05, 66, 12],
          [0.95, 104, 9],
        ]) {
          g.save();
          g.rotate(a);
          g.fillRect(-w / 2, -l, w, l + 14);
          g.restore();
        }
      }),
    );
    const uhr = (F, m, y, d, r) => {
      let o = mesh(new T.CircleGeometry(r, 40), ziffer, ...F.at(m, y, d));
      o.rotation.y = F.rot;
      o.castShadow = false;
    };
    function kirchturm(s) {
      let F = K.sub(s * 10.85, 0);
      // Untergeschoss, Uhrgeschoss, Glockengeschoss: je ein Profil um den Grundriss
      zug(
        F,
        ecken(5.05, 5.35, 2.5, 0.9),
        [
          [0.5, 3.6],
          [0.5, 7.1, GRAU],
          [0.25, 7.4],
          [0, 7.5],
          [0, 18.4],
          [0.12, 18.5, HELL],
          [0.24, 19.6, HELL],
          [0.02, 19.7, HELL],
          [0.02, 20.6],
          [0.22, 20.7, HELL],
          [0.22, 21.3],
          [0.5, 21.5, HELL],
          [0.95, 21.9, HELL],
          [0.95, 22.35, HELL],
          [0.1, 22.7, DUNKEL],
          [0.05, 25.2],
          [0.3, 25.4, HELL],
          [0.3, 25.8, HELL],
          [-0.1, 26, DUNKEL],
          [-0.1, 33.9],
          [0.06, 34, HELL],
          [0.2, 35.4, HELL],
          [-0.06, 35.5, HELL],
          [-0.06, 36.4],
          [0.2, 36.5, HELL],
          [0.2, 37.2],
          [0.7, 37.6, HELL],
          [1, 38, HELL],
          [1, 38.35, HELL],
          [-1.6, 38.45, DUNKEL],
        ],
        SAND,
      );
      zug(
        F,
        ecken(3.8, 4.2, 1.75, 1.3),
        [
          [0.25, 38.3],
          [0.25, 39.7],
          [0.05, 40, HELL],
          [0, 40],
          [0, 48.7],
          [0.1, 48.8, HELL],
          [0.25, 49.9, HELL],
          [0, 50, HELL],
          [0, 50.9],
          [0.2, 51, HELL],
          [0.2, 51.6],
          [0.6, 52, HELL],
          [0.95, 52.4, HELL],
          [0.95, 52.8, HELL],
          [-0.7, 53.1, DUNKEL],
        ],
        SAND,
      );
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          let [m, d] = [i * 3.72, j * 3.72];
          ringe(
            F,
            m,
            d,
            [
              [38.4, 0.68],
              [39.8, 0.68],
              [39.9, 0.5],
              [40.2, 0.44],
              [48.6, 0.38],
              [48.8, 0.44, HELL],
              [49.9, 0.62, HELL],
              [50, 0.66, HELL],
              [50.9, 0.62, HELL],
            ],
            10,
            2,
            HELL,
            stein,
          );
          F.put('part', i * 5.75, 39, j * 5.75, 0.55, 1.3, 0.55, HELL);
        }
      // Haube, Laterne, Kugel und Kreuz
      ringe(
        F,
        0,
        0,
        [
          [52.9, 4.2],
          [53.4, 3.75],
          [53.75, 3.85],
          [54.2, 4.2],
          [54.9, 4.38],
          [55.7, 4.25],
          [56.5, 3.75],
          [57.2, 2.95],
          [57.7, 2.2],
          [58.1, 1.75],
          [58.5, 1.6],
        ],
        32,
        4,
        ALTPATINA,
      );
      zug(
        F,
        ecken(1.05, 1.25, 0.55, 0.35),
        [
          [0.4, 58.2],
          [0.12, 58.9],
          [0, 59],
          [0, 61.8],
          [0.35, 62.3],
          [0.4, 62.7],
          [-0.3, 62.95],
        ],
        0x4c5650,
        { M: blech },
      );
      ringe(
        F,
        0,
        0,
        [
          [62.7, 1.35],
          [63.1, 0.98],
          [63.5, 1.15],
          [64, 1.32],
          [64.6, 1.18],
          [65.2, 0.72],
          [65.8, 0.36],
          [66.6, 0.16],
          [69.4, 0.07],
        ],
        16,
        2.6,
        ALTPATINA,
      );
      kugel(F, 0, 68, 0, 0.55);
      F.put('part', 0, 70.8, 0, 0.13, 3, 0.1, GOLD);
      F.put('part', 0, 71.1, 0, 2, 0.13, 0.1, GOLD);
      for (let [m, y] of [
        [-0.95, 71.1],
        [0.95, 71.1],
        [0, 72.3],
      ])
        F.put('augenring', m, y, 0, 0.42, 0.42, 1, GOLD);
      F.put('augenring', 0, 71.1, 0, 0.8, 0.8, 1, GOLD);
      for (let q = 0; q < 4; q++) {
        let G = F.sub(0, 0, (q * PI) / 2),
          innen = q == (s > 0 ? 3 : 1),
          hinten = q == 2;
        gelaender(G, 5.5, 38.4, 5.75);
        bogen(G, 'laden', 0, 41.1, 3.8, 2, 3.9, HELL, ROT);
        giebelfeld(G, 0, 43.6, 3.95, 2.9, 0.9);
        klumpen(G, 0, 45.3, 3.8, 0.7, 0.6, 0.25, HELL);
        for (let i of [-1, 1]) klumpen(G, i * 0.7, 45.1, 3.8, 0.35, 0.5, 0.2, HELL);
        auge(G, 0, 47.5, 3.8, 1.6, 2.1, HELL, 'ladenrund', ROT);
        G.put('arch', 0, 60.3, 1.06, 0.7, 1.25, 1, 0x40484a);
        if (!innen) {
          uhr(G, 0, 32.1, 5.1, 2);
          G.put('augenring', 0, 32.1, 5, 3.36, 3.36, 0.6, GOLD);
        }
        if (innen || hinten) continue;
        G.put('rund', 0, 27.9, 4.94, 1.7, 1.7, 1.3, HELL);
        G.put('part', 0, 26.9, 4.95, 0.4, 1, 0.1, 0x2c2f31);
        G.put('rund', 0, 10.4, 5.04, 2, 2.9, 1.2, HELL);
        for (let y of [9.3, 12]) G.put('part', 0, y, 5.05, 0.5, 1, 0.1, 0x2c2f31);
        giebelfeld(G, 0, 13.5, 5.2, 3, 1);
        G.put('augenring', 0, 16.4, 5.06, 2.2, 3, 1.8, HELL);
        G.put('part', 0, 16.6, 5.05, 0.5, 1, 0.1, 0x2c2f31);
        G.put('part', 0, 20.4, 5.08, 0.45, 0.9, 0.1, 0x2c2f31);
      }
    }
    kirchturm(1);
    kirchturm(-1);
    // Geschwungene Mitte zwischen den Türmen
    const welle = (m, a, b) => a + b * (0.5 + 0.5 * cos(PI * Math.max(-1, Math.min(1, m / 5.6)))) ** 0.85,
      unten = (m) => welle(m, 3.2, 3.1),
      oben = (m) => welle(m, 2.5, 2.1),
      linie = (f) =>
        Array.from({ length: 25 }, (_, i) => {
          let m = -5.6 + (i * 11.2) / 24;
          return [m, f(m)];
        });
    const ort = (f, m, y) => {
      let e = 0.05,
        t = (f(m - e) - f(m + e)) / (2 * e);
      return K.sub(m, f(m), atan2(t, 1));
    };
    zug(
      K,
      linie(unten),
      [
        [0.35, 3.6],
        [0.35, 7],
        [0, 7.3],
        [0, 18.9],
        [0.1, 19, HELL],
        [0.1, 20.4],
        [0.3, 20.6, HELL],
        [0.3, 21.5],
        [0.65, 21.9, HELL],
        [0.95, 22.4, HELL],
        [0.95, 22.85, HELL],
        [0, 22.95],
      ],
      SAND,
      { zu: false, innen: [0, -30] },
    );
    zug(
      K,
      linie(oben),
      [
        [0.15, 22.8],
        [0.15, 24],
        [0, 24.1, HELL],
        [0, 28.7],
        [0.12, 28.8, HELL],
        [0.12, 29.6],
        [0.45, 30.1, HELL],
        [0.55, 30.5, HELL],
        [0, 30.7, HELL],
      ],
      SAND,
      { zu: false, innen: [0, -30] },
    );
    {
      let A = linie(unten),
        B = linie(oben);
      for (let i = 1; i < A.length; i++) {
        K.poly(
          blech,
          PATINA,
          [A[i - 1][0], 22.95, A[i - 1][1]],
          [A[i][0], 22.95, A[i][1]],
          [B[i][0], 22.95, B[i][1]],
          [B[i - 1][0], 22.95, B[i - 1][1]],
        );
        let G = ort(unten, (A[i][0] + A[i - 1][0]) / 2),
          l = hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]);
        if (Math.abs(A[i][0] - 0.24) < 5) {
          G.put('part', 0, 23.9, 0.45, l + 0.1, 0.16, 0.3, 0xe6e1d4);
          G.put('part', 0, 23.02, 0.45, l + 0.1, 0.14, 0.3, 0xe6e1d4);
          for (let k of [-0.25, 0.25]) G.put('trim', k * l, 23.45, 0.45, 0.15, 0.75, 0.15, 0xe6e1d4);
        }
      }
    }
    for (let m of [0, -3.85, 3.85]) {
      let G = ort(unten, m),
        w = m ? 1.5 : 1.8;
      bogen(G, 'gitter', 0, 8.6, 0, w, 3.2);
      giebelfeld(G, 0, 10.9, 0.15, w * 1.75, 0.8);
      bogen(G, 'arch', 0, 13.9, 0, w, 3.2, HELL, 0xc8ccd0);
      for (let i = -2; i < 3; i++) G.put('trim', i * w * 0.2, 13.7, 0.1, 0.05, 2.9, 0.05, 0xd8d8d4);
      G.put('part', 0, 12.1, 0.15, w * 1.5, 0.22, 0.5, HELL);
      G.put('part', 0, 16, 0.15, w * 1.6, 0.2, 0.5, HELL);
      auge(G, 0, 17.6, 0, w * 0.72, 1.9);
    }
    for (let m of [-2.15, 2.15]) {
      let G = ort(unten, m),
        D = 0.15;
      G.put('part', 0, 5.5, D, 1.7, 3.8, 1.7, GRAU);
      G.put('part', 0, 7.35, D, 1.85, 0.3, 1.85, HELL);
      ringe(
        G,
        0,
        D,
        [
          [7.5, 0.82],
          [7.8, 0.78],
          [8, 0.68],
          [11.6, 0.68],
          [11.7, 0.78, HELL],
          [12, 0.78, HELL],
          [12.1, 0.62],
          [18, 0.55],
          [18.1, 0.62, HELL],
          [18.7, 0.72, HELL],
          [19.2, 0.95, HELL],
        ],
        14,
        2,
        HELL,
        stein,
      );
      for (let i = 0; i < 9; i++)
        klumpen(G, 0.66 * sin((i * PI) / 4.5), 18.7, D + 0.66 * cos((i * PI) / 4.5), 0.2, 0.42, 0.2, HELL);
      for (let [y, w, h] of [
        [19.9, 1.5, 1.4],
        [21.1, 1.85, 1],
        [22.2, 2.5, 0.6],
        [22.65, 2.9, 0.4],
      ])
        G.put('part', 0, y, D + 0.1, w, h, w, y > 22 ? HELL : SAND);
      G.put('part', 0, 23.5, 0.45, 1.15, 1.3, 1.15, HELL);
      G.put('part', 0, 24.2, 0.45, 1.35, 0.2, 1.35, HELL);
      figur(G, 0, 24.3, 0.45, 2.9, 0xa39a88, m > 0);
    }
    {
      let G = ort(oben, 0);
      bogen(G, 'laden', 0, 25.6, 0, 1.5, 2.9, HELL, 0x7c2f22);
      giebelfeld(G, 0, 27.4, 0.1, 2.3, 0.8);
      for (let m of [-4.5, -2.1, 2.1, 4.5]) {
        let H = ort(oben, m);
        klumpen(H, 0, 28.6, 0.05, 0.42, 0.5, 0.25, HELL);
        klumpen(H, 0, 27.8, 0.05, 0.26, 0.5, 0.18, HELL);
        klumpen(H, 0, 27.1, 0.05, 0.14, 0.4, 0.12, HELL);
      }
    }
    const krone = (m) => {
      let t = Math.min(1, Math.abs(m) / 5.6);
      return 32.4 + 5.9 * (0.5 + 0.5 * cos(PI * t)) + 0.35 * sin(2 * PI * t) ** 2;
    };
    schild(K, 5.6, 30.6, krone, oben, 0.9, SAND);
    {
      let r = dice(1766);
      for (let i = 0; i < 66; i++) {
        let t = r() * 2 * PI,
          q = Math.sqrt(r()),
          m = 2.7 * q * cos(t) * (1.1 - 0.2 * sin(t)),
          y = 33.6 + 2.5 * q * sin(t);
        if (y > krone(m) - 0.5) continue;
        let G = ort(oben, m),
          k = 0.13 + r() * 0.17;
        klumpen(
          G,
          0,
          y,
          0.04,
          k,
          k * (1.6 + r() * 1.6),
          0.16 + r() * 0.22,
          [0xaca28e, 0xb9af9b, 0xa0967f][i % 3],
          stein,
          (r() - 0.5) * 2.6,
        );
      }
      for (let [m, y, h] of [
        [0, 34.6, 2.3],
        [-1, 33, 2],
        [1.05, 33, 2],
        [-1.9, 32, 1.5],
        [1.95, 32, 1.5],
      ])
        figur(ort(oben, m), 0, y - 0.9, 0.1, h, 0xb9af9b);
      for (let s of [-1, 1]) {
        let G = ort(oben, s * 4.75);
        G.put('augenring', 0, 31.7, 0.12, 1, 1, 2, HELL);
        klumpen(G, 0, 31.7, 0.1, 0.3, 0.3, 0.2, HELL);
        figur(ort(oben, s * 3.55), 0, krone(3.55) + 0.2, -0.4, 1.9, 0xa39a88);
      }
    }
    // Türmchen auf dem Giebel, dahinter das vermessene auf dem Westgiebel
    function laterne(F, y, k = 1) {
      let P = (m, a, d, w, h, t, c) => F.put('part', m, y + a * k, d, w * k, h * k, t * k, c);
      P(0, 0.15, 0, 2.3, 0.5, 2.3, HELL);
      P(0, 0.55, 0, 2, 0.5, 2, SAND);
      for (let i of [-1, 1])
        for (let j of [-1, 1]) P(i * 0.72 * k, 1.95, j * 0.72 * k, 0.38, 2.5, 0.38, HELL);
      P(0, 3.3, 0, 2.1, 0.35, 2.1, HELL);
      P(0, 3.55, 0, 2.4, 0.2, 2.4, PATINA);
      ringe(
        F,
        0,
        0,
        [
          [3.6, 1.2],
          [3.9, 0.85],
          [4.2, 0.95],
          [4.6, 1.15],
          [5, 1.02],
          [5.4, 0.6],
          [5.7, 0.68],
          [6, 0.55],
          [6.5, 0.2],
          [7.6, 0.06],
        ].map(([a, b]) => [y + a * k, b * k]),
        14,
        2.6,
        PATINA,
      );
      kugel(F, 0, y + 7.5 * k, 0, 0.3 * k);
      strahlen(F, 0, y + 8.8 * k, 0, 0.65 * k);
    }
    laterne(K.sub(0, 3.9), 38.2, 0.85);
    // Langhaus: hohe Fenster, Gesims, Sockel, Fallrohre, Gauben
    for (let s of [1, -1]) {
      let wand = (u, m = 14.4) => K.sub(s * m, u, (s * PI) / 2),
        m0 = s > 0 ? 14.4 : 16.35;
      for (let [a, b, n] of [
        [-5.4, -38.2, 7],
        [-67.8, -98.4, 6],
      ]) {
        let c = (a + b) / 2,
          L = a - b,
          G = wand(c, s > 0 && b < -90 ? 15.05 : m0);
        G.put('part', 0, 23.1, 0.12, L, 0.9, 0.5, HELL);
        G.put('part', 0, 22.3, 0.04, L, 0.18, 0.2, HELL);
        if (s > 0) G.put('part', 0, 5.2, 0.1, L, 2.6, 0.5, 0xb5b1a6);
        for (let i = 0; i < n; i++) {
          let x = ((i + 0.5) * L) / n - L / 2,
            y = s > 0 ? 15.9 : 16.3,
            h = s > 0 ? 11.2 : 10.2;
          G.put('hochfenster', x, y, 0.06, 2.05, h / 5.3, 1);
          G.put('hochrahmen', x, y, 0, 2.05, h / 5.3, 1, WEISS);
          if (i == 2 || i == 4) G.put('part', x - L / n / 2, 13.5, 0.16, 0.14, 19, 0.14, 0x3f4443);
        }
        for (let i = 0; i < 4; i++)
          for (let k of [0, 1]) {
            let x = ((i + 0.5 + k * 0.35) * L) / 4 - L / 2,
              y = 27.2 + k * 4,
              d = -(y - 23.9) / 0.97 - 0.1;
            if (k && i == 3) continue;
            G.put('part', x, y, d, 0.85, 1, 1.6, 0x8d8272);
            G.put('part', x, y + 0.02, d + 0.8, 0.45, 0.6, 0.06, 0x23282b);
            G.put('hip', x, y + 0.5, d - 1, 1, 0.6, 1.5, 0x6d5040);
          }
      }
    }
    {
      let G = K.sub(15.05, -87.6, PI / 2);
      for (let s of [-1, 1]) {
        bogen(G, 'tor', s * 1.15, 6.3, 0.1, 1.5, 2.9);
      }
      G.put('part', 0, 8.05, 0.5, 5, 0.25, 1.2, ALTPATINA);
    }
    // Rotunde: glatte Rundwand mit weissen Feldern, Figurennischen und Wappengiebel
    for (let s of [1, -1]) {
      let c = s > 0 ? 2 : -2.7,
        end = s > 0 ? 45 : 40,
        R = 18.4,
        P = [],
        rad = PI / 180;
      for (let i = 0; i <= 30; i++) {
        let t = (-end + (i * end) / 15) * rad;
        P.push([c + s * R * cos(t), -53 - R * sin(t)]);
      }
      let u = s > 0 ? [14.3, -37.4, -68.6] : [-16.2, -40, -66];
      P.unshift([u[0], u[1]]);
      P.push([u[0], u[2]]);
      zug(
        K,
        P,
        [
          [0.25, s > 0 ? 3.6 : 9],
          [0.25, s > 0 ? 6.5 : 9.4, 0xb5b1a6],
          [0, s > 0 ? 6.6 : 9.5],
          [0, 22.7],
          [0.16, 22.8, HELL],
          [0.16, 23.3, HELL],
          [0.04, 23.4],
          [0.04, 24.5],
          [0.35, 24.7, HELL],
          [0.65, 25.1, HELL],
          [0.65, 25.75, HELL],
          [-0.8, 26, PATINA],
        ],
        0xd0cec6,
        { zu: false, innen: [c, -53], M: putz },
      );
      let dort = (t) => {
        t *= rad;
        return K.sub(c + s * R * cos(t), -53 - R * sin(t), s * (PI / 2 + t));
      };
      for (let t of [-24, 24]) {
        for (let i = 0; i < 4; i++) {
          let G = dort(t - 4.7 + i * 3.13);
          G.put('part', 0, s > 0 ? 14.9 : 16, 0.0, 1.06, s > 0 ? 15 : 12.6, 0.16, WEISS);
        }
        for (let y of s > 0 ? [12.9, 18.7] : [18.7]) {
          let G = dort(t);
          bogen(G, 'nische', 0, y, 0.09, 1.8, 4, 0xe3ddcf, 0xaeaba2);
          G.put('part', 0, y - 2.1, 0.3, 2.6, 0.28, 0.9, HELL);
          figur(G, 0, y - 1.95, 0.45, 2.9, 0xe9e6de);
        }
      }
      for (let t of [-36.5, 0, 36.5]) {
        let G = dort(t),
          w = t ? 2.3 : 3.2,
          y = t || s < 0 ? 16.4 : 18,
          h = t || s < 0 ? 11.6 : 9.4;
        G.put('hochfenster', 0, y, 0.16, w, h / 5.3, 1);
        G.put('hochrahmen', 0, y, 0.06, w, h / 5.3, 1.5, WEISS);
        G.put('sturz', 0, y + h / 2 - w / 2, 0.1, w * 1.62, w * 1.62, 1.6, HELL);
      }
      let G = dort(0),
        tief = (m) => Math.sqrt(R * R - m * m) - R + 0.5;
      schild(
        G,
        5.6,
        25.7,
        (m) => {
          let t = Math.min(1, Math.abs(m) / 5.6);
          return t > 0.72
            ? 27.4 - (t - 0.72) * 3
            : t > 0.5
              ? 27.4 + (0.72 - t) * 13
              : 30.3 + 2.1 * Math.sqrt(1 - (t / 0.5) ** 2);
        },
        tief,
        0.8,
        HELL,
        44,
      );
      let r = dice(77);
      for (let i = 0; i < 26; i++) {
        let t = r() * 2 * PI,
          q = Math.sqrt(r());
        klumpen(
          G,
          2.6 * q * cos(t),
          28.9 + 2 * q * sin(t),
          0.48,
          0.12 + r() * 0.14,
          0.32 + r() * 0.3,
          0.2,
          [0xb5ab97, 0xc2b8a4][i % 2],
          stein,
          (r() - 0.5) * 2.8,
        );
      }
      klumpen(G, 0, 28.8, 0.5, 0.85, 1.2, 0.26, 0xd6cdb9);
      for (let q of [-1, 1]) G.put('augenring', q * 4.75, 26.7, 0.55, 1, 1, 2, HELL);
      if (s > 0) {
        bogen(G, 'tor', 0, 7.5, 0.75, 2.9, 5.6);
        G.put('part', 0, 7.6, 0.35, 5.6, 6.2, 0.7, HELL);
        for (let q of [-1, 1]) {
          ringe(
            G,
            q * 2.4,
            1,
            [
              [4.4, 0.5],
              [5.5, 0.5],
              [5.6, 0.4],
              [9.8, 0.34],
              [10, 0.5],
            ],
            10,
            2,
            HELL,
            stein,
          );
          G.put('part', q * 2.4, 10.5, 0.9, 1.15, 1, 1.2, HELL);
          ringe(
            G,
            q * 2.2,
            0.9,
            [
              [11.2, 0.35],
              [11.9, 0.25],
              [12.3, 0.42],
              [12.7, 0.3],
              [13.1, 0.1],
            ],
            8,
            2,
            DUNKEL,
            stein,
          );
        }
        G.put('part', 0, 11.1, 0.75, 6.6, 0.3, 1.7, HELL);
        klumpen(G, 0, 10.5, 1, 0.8, 0.7, 0.3, HELL);
        klumpen(G, 0, 11.9, 0.9, 0.8, 0.7, 0.4, DUNKEL);
        let p = G.at(-2.4, 0, 0.9),
          q = G.at(2.4, 0, 0.9);
        collisions.push([p[0], p[2], 0.6], [q[0], q[2], 0.6]);
      }
    }
    // Westseite mit Chorrund
    for (let [m, d, a, b] of [
      [5.35, -103.75, 0.64, -0.77],
      [-6, -103.9, -0.65, -0.76],
      [11, -99.5, 0, -1],
      [-11.3, -99.4, 0, -1],
    ]) {
      let G = K.sub(m, d, atan2(a, b));
      G.put('hochfenster', 0, 15.6, a ? 0.16 : 0.06, 1.8, 11 / 5.3, 1);
      G.put('hochrahmen', 0, 15.6, a ? 0.1 : 0, 1.8, 11 / 5.3, 1, WEISS);
    }
    {
      let G = K.sub(-0.5, -103.9);
      kugel(G, 0, 41, 0, 0.35);
      strahlen(G, 0, 42.3, 0, 0.7);
    }

    // ---------- St. Laurenzen ----------
    const lr = 1.91,
      L = rahmen(17.15, -1.8, lr),
      lLage = lage(17.15, -1.8, lr),
      LS = 0xc4baa2,
      LD = 0x8f8776,
      lWeiss = placed(plasterTex(12), 0xf0eee8),
      lStein = placed(plasterTex(18, true), LS),
      spitzdach = placed(blech.map, 0x8fc4aa);
    // Glasierte Ziegel: grünes Feld, gelbe Rauten, weissblaue Kreuze
    const glasur = placed(
      tex(256, 272, (g, f) => {
        for (let y = 0; y < 34; y++)
          for (let x = -1; x < 32; x++) {
            let X = x * 8 + (y % 2) * 4,
              Y = y * 8,
              a = ((((X + 4) / 256) % 1) + 1) % 1,
              b = (Y + 4) / 272,
              k = Math.abs(a - 0.5) * 2 + Math.abs(b - 0.5) * 2,
              e = Math.abs(k - 1),
              u = Math.abs(a - 0.5) * 256,
              v = Math.abs(b - 0.5) * 272,
              c =
                e < 0.07
                  ? pick(['#e0a034', '#d9922c', '#e8ac42'])
                  : e < 0.15
                    ? '#4a2c33'
                    : Math.max(u, v) < 30 && Math.min(u, v) < 15
                      ? pick(['#e9ecec', '#a9c4e2', '#dfe6ea'])
                      : k > 1.72
                        ? pick(['#e9ecec', '#a9c4e2'])
                        : pick(['#2f7a5e', '#276b52', '#3a8768', '#245f4d']);
            f(X, Y, 8, 8, c);
            f(X, Y + 6.5, 8, 1.5, '#0d1f1a66');
          }
      }),
      0xffffff,
    );
    glasur.roughness = 0.45;
    const imTurm = (p) => p.every(([m, , d]) => Math.abs(m) < 4.9 && Math.abs(d) < 5);
    vermessen(
      '131609342',
      (p, n) => {
        let q = p.map(lLage);
        if (imTurm(q) || q[0][1] > 35) return;
        let hoch = q.every((v) => v[1] > 19.5);
        if (!hoch) return flaeche(TILE_TINTS[0], p, n, 2.2);
        tri(
          glasur,
          ...p,
          q.flatMap(([m, y, d]) => [(d + 33.4) / 5.31, ((y - 20) * 1.4) / 5.6]),
        );
      },
      (p, n) => {
        let q = p.map(lLage);
        if (imTurm(q)) return;
        flaeche(
          Math.abs(n[0] * sin(lr) + n[2] * cos(lr)) > 0.7 &&
            q.every((v) => v[0] > -21.6 && v[0] < 4.2 && v[2] < -30)
            ? lStein
            : lWeiss,
          p,
          n,
        );
      },
    );
    const kreuzblume = (F, m, y, d, k = 1) => {
      F.put('part', m, y + 0.45 * k, d, 0.14 * k, 0.9 * k, 0.14 * k, LD);
      F.put('part', m, y + 0.55 * k, d, 0.62 * k, 0.16 * k, 0.2 * k, LD);
      F.put('part', m, y + 0.55 * k, d, 0.2 * k, 0.16 * k, 0.62 * k, LD);
      klumpen(F, m, y + 0.95 * k, d, 0.16 * k, 0.2 * k, 0.16 * k, LD);
    };
    const fiale = (F, m, d, y, h, w, t) => {
      F.put('part', m, y + h / 2, d, w, h, w, LS);
      ringe(
        F,
        m,
        d,
        [
          [y + h - 0.1, w * 0.8],
          [y + h + 0.1, w * 0.72],
          [y + h + t, 0.05],
        ],
        4,
        2,
        LD,
        stein,
        PI / 4,
      );
      F.put('part', m, y + h + t * 0.5, d, w * 0.8, 0.12, w * 0.8, LD);
      F.put('part', m, y + h + t * 0.97, d, w * 0.55, 0.14, w * 0.55, LD);
    };
    // Spitzgiebel vor dem Dach: weisse Wand, Steinrand, kleines Satteldach dahinter
    function ziergiebel(F, m, y, half, h, tiefe, M, auge1 = true) {
      F.poly(putz, 0xf0eee8, [m - half, y, 0.08], [m + half, y, 0.08], [m, y + h, 0.08]);
      let l = hypot(half, h),
        t = atan2(h, half);
      for (let s of [-1, 1]) {
        F.put('part', m + (s * half) / 2, y + h / 2 + 0.1, -0.05, l + 0.25, 0.26, 0.5, 0xb0a894, -s * t);
        let a = F.at(m + s * half, y, 0),
          b = F.at(m, y + h, 0),
          c = F.at(m, y + h, -tiefe),
          e = F.at(m + s * half, y, -tiefe);
        tri(M, a, b, c, [0, 0, 0, 0.6, 1, 0.6]);
        tri(M, a, c, e, [0, 0, 1, 0.6, 1, 0]);
      }
      if (auge1)
        (F.put('auge', m, y + h * 0.34, 0.12, 0.62, 0.62, 1, 0x9aa0a4),
          F.put('augenring', m, y + h * 0.34, 0.1, 0.68, 0.68, 1.2, LD));
      kreuzblume(F, m, y + h + 0.1, 0);
    }
    // Langhaus: 7 Giebel im Süden, 5 im Norden
    for (let [s, m, n] of [
      [-1, -14.98, 7],
      [1, -3.35, 5],
    ])
      for (let i = 0; i < n; i++) {
        let d = -33.4 + (i + 0.5) * 5.31,
          G = L.sub(m, d, (s * PI) / 2);
        if (s > 0 && d > -6) continue;
        ziergiebel(G, 0, 20, 1.75, 3.2, 3.3, glasur);
        spitzf(G, 0, 18.1, 0, 1.15, 2.9, 0xb0a894);
        if (i) G.put('part', -s * 2.65, 18, 0.1, 0.14, 4, 0.14, 0x4a4f4d);
      }
    L.put('part', -9.15, 26.15, -14.8, 0.35, 0.25, 37.2, PATINA);
    // Seitenbauten mit je 4 Giebeln
    for (let [s, m, D, h] of [
      [-1, -26.45, [-25.2, -19.4, -13.5, -7.6], 3],
      [1, 7.72, [-24.3, -18.6, -13, -7.4], 2.7],
    ]) {
      let y0 = s < 0 ? 2.9 : 2.4;
      for (let d of D) {
        let G = L.sub(m, d, (s * PI) / 2);
        ziergiebel(G, 0, 13.1, 2.8, h, 4.4, TILE_TINTS[0]);
        spitzf(G, 0, 9.4, 0, 1.5, 5, 0xa39b88);
        bogen(G, 'arch', 0, y0 + 1.7, 0, 1.4, 2.6, 0xa39b88, 0xc8d0d4);
      }
      let G = L.sub(m, (D[0] + D[3]) / 2, (s * PI) / 2);
      G.put('part', 0, 6.2, 0.06, 25, 0.24, 0.3, 0xa39b88);
      G.put('part', 0, y0 + 0.1, 0.06, 25, 0.9, 0.3, 0xa39b88);
      for (let q of [-1, 1]) {
        G.put('part', q * 11.9, 8, -0.2, 1, 10.4, 0.7, 0xaaa28e);
        fiale(G, q * 11.9, -0.2, 13.2, 1.9, 0.8, 2);
      }
      for (let i = 0; i < 3; i++)
        G.put('part', (s * (D[0] + D[3] - (D[i] + D[i + 1]))) / 2, 8, 0.1, 0.14, 10, 0.14, 0x4a4f4d);
    }
    // Westseiten der Seitenbauten mit grossem Tor
    for (let [d, a] of [
      [-29.1, PI],
      [-2.98, 0],
    ]) {
      let G = L.sub(-23.9, d, a);
      spitzf(G, 0, 9.3, 0, 1.7, 3.8, 0xa39b88);
      bogen(G, a ? 'tor' : 'arch', 0, 4.6, 0, 2.6, 3.2, 0xa39b88);
      G.put('part', 0, 6.5, 0.06, 5.2, 0.22, 0.3, 0xa39b88);
    }
    for (let d of [-30.6, 0.4]) spitzf(L.sub(-21.3, d, -PI / 2), 0, 9.3, 0, 1.6, 3.8, 0xa39b88);
    // Westfront: Masswerkfenster, Portal mit Wimperg, Strebepfeiler mit Figuren
    {
      let G = L.sub(-9.15, -33.4, PI);
      spitzf(G, 0, 13.2, 0.05, 3.5, 9, LD, 'spitzgross');
      spitzf(G, 0, 21.4, 0.05, 0.75, 2.1);
      G.put('part', 0, 5.1, 0.3, 4, 4.6, 0.6, LS);
      G.poly(stein, LS, [-2.1, 6.6, 0.72], [2.1, 6.6, 0.72], [0, 11, 0.72]);
      G.put('spitztor', 0, 5.1, 0.76, 2.5, 2.45, 1);
      G.put('spitzrahmen', 0, 5.1, 0.7, 2.5, 1.72, 1.4, 0xa39b88);
      auge(G, 0, 8.9, 0.72, 0.8, 0.8, LD);
      for (let q of [-1, 1]) {
        G.put('part', q * 1.05, 8.85, 0.6, 4.95, 0.22, 0.5, LD, -q * 1.126);
        fiale(G, q * 2.2, 0.6, 2.8, 5.6, 0.5, 1.6);
      }
      kreuzblume(G, 0, 11, 0.6);
      G.put('part', 0, 2.9, 0.9, 5, 0.5, 1.6, 0xa9a292);
      for (let q of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          let t = (i + 0.5) / 9;
          G.put('part', q * 5.6 * t, 25.3 - 5.75 * t, 0.08, 0.2, 0.8, 0.2, 0xa39b88);
        }
        let t = atan2(6, 5.9);
        G.put('part', q * 2.9, 23.2, -0.1, 8.5, 0.35, 0.9, 0xa39b88, -q * t);
        // Seitenschiffe
        let A = q * 8.6;
        spitzf(G, A + q * 0.2, 9.4, 0, 1.7, 3.9);
        G.put('part', A, 6.3, 0.06, 5.2, 0.24, 0.3, LD);
        if (q > 0) {
          G.put('spitztor', A, 4.6, 0.06, 1.4, 1.65, 1);
          G.put('spitzrahmen', A, 4.6, 0, 1.4, 1.16, 1, LD);
        } else spitzf(G, A, 4.6, 0, 1, 2);
        G.put('part', q * 8.7, 15, -0.1, 6, 0.3, 0.8, 0xa39b88, -q * 0.4);
        for (let [m, top] of [
          [q * 5.1, 16.6],
          [q * 11.6, 12.2],
        ]) {
          for (let [y, h, d] of [
            [4.3, 4, 1.7],
            [8.3, 4.4, 1.3],
            [(10.5 + top) / 2, top - 10.5, 0.8],
          ]) {
            G.put('part', m, y, d / 2, 1.15, h, d, LS);
            G.put('part', m, y + h / 2 + 0.06, d / 2, 1.3, 0.2, d + 0.1, LD);
          }
          figur(G, m, 7.1, 1.55, 2.5, 0xb79a68);
          G.put('part', m, 6.8, 1.55, 0.7, 0.5, 0.7, LD);
          G.put('part', m, 10.2, 1.5, 0.9, 0.55, 0.9, LD);
          if (top > 14) {
            G.put('part', m, 17.6, 0.2, 1.2, 2.2, 0.9, LS);
            G.poly(stein, LD, [m - 0.7, 18.6, 0.7], [m + 0.7, 18.6, 0.7], [m, 19.8, 0.7]);
            kreuzblume(G, m, 19.6, 0.2);
          }
          let p = G.at(m, 0, 0.9);
          collisions.push([p[0], p[2], 0.8]);
        }
      }
      kreuzblume(G, 0, 26.5, 0, 1.3);
    }
    // Ostgiebel
    {
      let G = L.sub(-9.6, 3.87);
      spitzf(G, -0.4, 12.6, 0, 2.9, 8, LD, 'spitzgross');
      spitzf(G, 0.2, 21.6, 0, 0.8, 2.1);
      let t = atan2(6, 5.9);
      for (let q of [-1, 1]) G.put('part', q * 2.9 + 0.45, 23.2, -0.1, 8.5, 0.35, 0.9, 0xa39b88, -q * t);
      kreuzblume(G, 0.45, 26.5, 0, 1.3);
    }
    // Turm: Schaft, Galerie, Uhrgeschoss, Achteck, Helm
    {
      let F = L;
      zug(
        F,
        ecken(4.35, 4.5, 3.5, 0.1),
        [
          [0.45, 0.8],
          [0.45, 4.2],
          [0.2, 4.5, LD],
          [0.2, 14],
          [0.05, 14.3, LD],
          [0, 26.8],
          [0.25, 27, LD],
          [0.25, 27.5],
          [0, 27.7, LD],
          [0, 39],
          [0.3, 39.3, LD],
          [0.7, 39.9, LD],
          [0.7, 40.2],
          [0.55, 40.3],
          [0.55, 41.1],
          [0.7, 41.2, LD],
          [0.7, 41.4, LD],
          [0.4, 41.4, LD],
          [0.4, 40.2],
          [-1.5, 40.2, LD],
        ],
        LS,
      );
      zug(
        F,
        ecken(3.4, 3.45, 2.6, 0.05),
        [
          [0, 40.2],
          [0, 42.6],
          [0.12, 42.7, LD],
          [0.12, 42.9, LD],
          [-1, 44.4, LD],
        ],
        LS,
      );
      let acht = Array.from({ length: 8 }, (_, i) => {
        let t = ((i + 0.5) * PI) / 4;
        return [2.98 * cos(t), 2.98 * sin(t)];
      });
      zug(
        F,
        acht,
        [
          [0.12, 42.5],
          [0.12, 46.9],
          [0, 47.2, LD],
          [0, 53.6],
          [0.16, 53.7, LD],
          [0.16, 54, LD],
          [-0.4, 54.1],
        ],
        LS,
      );
      zug(
        F,
        acht,
        [
          [-0.05, 53.9],
          [-2.18, 71.2],
          [-2.02, 71.3],
          [-2.02, 71.7],
          [-2.3, 71.8],
          [-2.9, 76],
        ],
        GRUEN,
        { M: blech },
      );
      kugel(F, 0, 76.3, 0, 0.4);
      F.put('part', 0, 77.4, 0, 0.07, 2, 0.07, 0x3b4340);
      F.put('part', 0.35, 78, 0, 0.9, 0.35, 0.04, GOLD);
      for (let q = 0; q < 4; q++) {
        let G = F.sub(0, 0, (q * PI) / 2);
        for (let i of [-1.55, 1.55]) spitzf(G, i, 33.6, 4.35, 1.9, 5.6);
        for (let i = 0; i < 11; i++) G.put('part', (i - 5) * 0.62, 38.1, 4.42, 0.16, 1.3, 0.18, LD);
        G.put('part', 0, 38.85, 4.4, 7, 0.2, 0.3, LD);
        for (let i = 0; i < 14; i++) G.put('trim', (i - 6.5) * 0.66, 40.75, 5.06, 0.34, 0.4, 0.06, LD);
        spitzf(G, 0, 23.4, 4.35, 1.1, 3);
        spitzf(G, 0, 10.5, 4.45, 1.3, 4);
        uhrL(G, 45.2);
        let E = F.sub(3.05 * (q % 2 ? 1 : -1), 3.05 * (q < 2 ? 1 : -1));
        fiale(E, 0, 0, 41, 7, 0.75, 2.6);
      }
      for (let i = 0; i < 8; i++) {
        let G = F.sub(0, 0, (i * PI) / 4);
        spitzf(G, 0, 50.3, 2.75, 1.15, 4.9);
        G.poly(stein, LS, [-1.12, 53.5, 2.86], [1.12, 53.5, 2.86], [0, 56.6, 2.7]);
        for (let q of [-1, 1]) G.put('part', q * 0.56, 55.05, 2.78, 3.25, 0.18, 0.34, LD, -q * 1.22);
        G.put('auge', 0, 54.5, 2.9, 0.5, 0.5, 1, 0x777d80);
        kreuzblume(G, 0, 56.5, 2.72, 0.8);
        let E = F.sub(0, 0, ((i + 0.5) * PI) / 4);
        fiale(E, 0, 3.05, 47, 8, 0.42, 2.2);
      }
      function uhrL(G, y) {
        uhrL.m ||= placed(
          tex(128, 128, (g, f) => {
            f(0, 0, 128, 128, '#cdb680');
            g.strokeStyle = '#c8932c';
            g.lineWidth = 7;
            g.strokeRect(4, 4, 120, 120);
            g.beginPath();
            g.arc(64, 64, 54, 0, 7);
            g.stroke();
            g.translate(64, 64);
            for (let i = 0; i < 12; i++) {
              g.rotate(PI / 6);
              f(-3, -48, 6, 13, '#4a3517');
            }
            g.rotate(-1.05);
            f(-4, -30, 8, 36, '#3a2a12');
            g.rotate(2);
            f(-3, -44, 6, 50, '#3a2a12');
          }),
        );
        let q = (a, b) => G.at(a * 1, y + b * 1.05, 2.94);
        quad(uhrL.m, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), 1, 1);
      }
    }

    // ---------- Klosterhof ----------
    // Neue Pfalz: Mittelbau mit Riesenpilastern und Portal
    {
      let G = rahmen(96.8, 87.45, -1.252),
        w = 11.9,
        rahmenF = 0x9ba0a0;
      G.poly(putz, 0xf3f2ee, [-w / 2, 3.5, 0.3], [w / 2, 3.5, 0.3], [w / 2, 23.3, 0.3], [-w / 2, 23.3, 0.3]);
      for (let s of [-1, 1])
        G.poly(
          putz,
          0xf3f2ee,
          [(s * w) / 2, 3.5, 0.3],
          [(s * w) / 2, 3.5, -0.6],
          [(s * w) / 2, 23.3, -0.6],
          [(s * w) / 2, 23.3, 0.3],
        );
      for (let m of [-5.25, -2.05, 2.05, 5.25]) {
        let b = Math.abs(m) > 3 ? 1.35 : 1.05;
        G.put('part', m, 13.3, 0.4, b, 16.5, 0.5, 0xbdbcb6);
        G.put('part', m, 4.7, 0.5, b + 0.35, 2.4, 0.8, 0xbdb1a6);
        G.put('part', m, 6, 0.5, b + 0.5, 0.3, 0.9, 0xcfc8be);
        for (let i of [-1, 0, 1]) klumpen(G, m + i * b * 0.36, 20.1, 0.65, 0.24, 0.6, 0.22, 0xa9adac);
        G.put('part', m, 20.7, 0.45, b + 0.3, 0.2, 0.7, 0xbdbcb6);
        G.put('part', m, 21.3, 0.42, b + 0.1, 1.1, 0.6, 0xbdbcb6);
      }
      for (let [y, h, d] of [
        [21.75, 0.3, 0.5],
        [22.45, 0.5, 0.9],
        [22.95, 0.45, 1.5],
      ])
        G.put('part', 0, y, d / 2 + 0.1, w + (d > 1 ? 3.4 : d), h, d, 0xbdbcb6);
      for (let m of [-3.65, 0, 3.65])
        for (let [y, h] of [
          [5.4, 1.7],
          [9.3, 2.1],
          [13.4, 2.2],
          [18, 3.1],
        ]) {
          if (!m && y < 9) continue;
          if (y < 6) (G.put('pane', m, y, 0.34, 1.2, h, 1), G.put('frame', m, y, 0.3, 1.2, h, 1, rahmenF));
          else {
            bogen(G, 'arch', m, y, 0.31, 1.35, h, rahmenF, 0xd6dde2);
            for (let i of [-0.3, 0, 0.3]) G.put('trim', m + i, y, 0.37, 0.05, h * 0.9, 0.04, 0xffffff);
            for (let i of [-0.25, 0.05, 0.3]) G.put('trim', m, y + i * h, 0.37, 1.3, 0.05, 0.04, 0xffffff);
          }
        }
      G.put('part', 0, 6.2, 0.45, 3.5, 4.9, 0.6, 0xc2b6a8);
      G.put('arch', 0, 5.7, 0.78, 2.3, 2.05, 1, 0x3a3a3c);
      G.put('rund', 0, 5.7, 0.7, 2.3, 2.05, 1.2, 0xd9d2c8);
      G.put('part', 0, 8.7, 0.6, 3.9, 0.25, 1, 0xd9d2c8);
      klumpen(G, 0, 8.9, 0.95, 0.75, 0.7, 0.3, 0xb9a897);
      for (let s of [-1, 1]) {
        klumpen(G, s * 1.35, 9.3, 0.8, 0.35, 0.6, 0.3, 0xb9a897);
        klumpen(G, s * 0.9, 10.3, 0.5, 0.3, 0.5, 0.2, 0xb9a897);
      }
      klumpen(G, 0, 10.8, 0.5, 0.6, 0.35, 0.25, 0xb9a897);
    }
    // Zeughausflügel: Rundbogenfenster mit Keilsteinkranz
    {
      let G = rahmen(52.8, 62.6, 0.3055),
        w = 78.2,
        c = 0xddd6c2,
        n = 20;
      G.poly(putz, c, [-w / 2, 3.3, 0.24], [w / 2, 3.3, 0.24], [w / 2, 16.8, 0.24], [-w / 2, 16.8, 0.24]);
      for (let [y, h, d] of [
        [4.1, 1.2, 0.4],
        [7.7, 0.25, 0.45],
        [11.9, 0.25, 0.45],
        [16.5, 0.5, 0.8],
      ])
        G.put('part', 0, y, d / 2 + 0.1, w, h, d, 0xcbc2aa);
      for (let i = 0; i < n; i++) {
        let m = ((i + 0.5) * w) / n - w / 2;
        if (i % 9 == 4) {
          G.put('arch', m, 5.6, 0.3, 1.9, 1.55, 1, 0x2f2a27);
          G.put('rund', m, 5.6, 0.24, 1.9, 1.55, 1, 0xa8a08c);
        } else {
          G.put('pane', m, 6.2, 0.28, 1, 1.1, 1);
          G.put('frame', m, 6.2, 0.24, 1, 1.1, 1, 0xa8a08c);
        }
        for (let y of [9.5, 13.8]) {
          G.put('arch', m, y, 0.3, 1.2, 1.3, 1, 0xb98a80);
          G.put('rund', m, y, 0.24, 1.2, 1.3, 1.2, 0x8d8b82);
          G.put('trim', m, y, 0.34, 0.07, 2.3, 0.04, 0x8a3b30);
          G.put('trim', m, y + 0.3, 0.34, 1.2, 0.07, 0.04, 0x8a3b30);
          for (let k = 0; k < 5; k++) {
            let t = ((k + 0.5) * PI) / 5;
            G.put('trim', m + 0.86 * cos(t), y + 0.62 + 0.86 * sin(t), 0.3, 0.34, 0.24, 0.16, 0x9a978c, t);
          }
        }
      }
    }
    // Treppenturm am Südflügel: grüne Haube statt Spitzdach
    {
      for (let [m, [v, u]] of game.groups)
        if (TILE_TINTS.includes(m) || m === flatRoof)
          for (let i = v.length - 9; i >= 0; i -= 9)
            if (
              [0, 3, 6].every(
                (k) => hypot(v[i + k] - 46.5, v[i + k + 2] - 142.1) < 3.1 && v[i + k + 1] > 18.3,
              )
            ) {
              v.splice(i, 9);
              u.splice((i / 9) * 6, 6);
            }
      let F = rahmen(46.5, 142.1, 0.307);
      ringe(
        F,
        0,
        0,
        [
          [18.55, 2.75],
          [18.8, 2.75],
          [18.95, 2.45],
          [19.6, 2.4],
          [20.4, 2.05],
          [21.1, 1.45],
          [21.6, 0.95],
          [21.9, 0.85],
        ],
        16,
        2,
        PATINA,
      );
      ringe(
        F,
        0,
        0,
        [
          [21.8, 0.62],
          [23.3, 0.62],
        ],
        8,
        2,
        0x3e4a45,
      );
      for (let i = 0; i < 4; i++) {
        let t = (i * PI) / 2 + PI / 4;
        F.put('part', 0.68 * cos(t), 22.6, 0.68 * sin(t), 0.16, 1.5, 0.16, PATINA);
      }
      ringe(
        F,
        0,
        0,
        [
          [23.2, 1],
          [23.5, 0.85],
          [24, 0.6],
          [24.4, 0.2],
          [25.6, 0.05],
        ],
        12,
        2,
        PATINA,
      );
      kugel(F, 0, 25.5, 0, 0.22);
      strahlen(F, 0, 26.3, 0, 0.35);
    }
    for (let [M, { p, n, u, c }] of lots) {
      let g = new T.BufferGeometry();
      for (let [k, a, s] of [
        ['position', p, 3],
        ['normal', n, 3],
        ['uv', u, 2],
        ['color', c, 3],
      ])
        g.setAttribute(k, new T.Float32BufferAttribute(a, s));
      mesh(g, M);
    }
  }
}
