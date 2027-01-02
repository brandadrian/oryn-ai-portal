// SANGAL ONE · Der Süden: gemeinsame Helfer, Drei Weieren mit Holzbädern, St. Georgen mit Herz-Jesu-Kirche, Bergstation der Mühleggbahn
import * as T from 'three';
import { game } from '../../core/state.js';
import {
  PI,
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
  tex,
  tri,
} from '../../core/renderer.js';
import { KIT, dice, put, shopGlasses } from '../facades.js';
import { waterDeck, waterInside, waterShore } from '../water.js';
import { QUARTER_HOUSES, landmark, paintHooks, tileHooks } from '../district-build.js';
import { ball, slat } from '../../core/parts.js';
import { collisions } from '../trees.js';

export const SOUTH = {};
export function setup() {
  {
    // ---- Helfer für Handgebautes (auch in muehlegg.js benutzt)
    // Platz mit eigener Richtung: u nach rechts, w nach vorn (Blickrichtung der Vorderseite), y ist immer die absolute Höhe
    function place(x, z, r) {
      let c = cos(r),
        s = sin(r),
        W = (u, y, w) => [x + u * c + w * s, y, z - u * s + w * c];
      let F = {
        x,
        z,
        r,
        W,
        box: (u, y, w, lu, h, lw, col, tilt = 0, turn = 0) =>
          put('part', ...W(u, y, w), r + turn, lu, h, lw, col, tilt),
        kit: (k, u, y, w, a, b, col = 0xffffff, turn = 0, d = 1) =>
          put(k, ...W(u, y, w), r + turn, a, b, d, col),
        beam: (a, b, h, d, col) => beam(W(...a), W(...b), h, d, col),
        quad: (m, a, b, c, d, ku = 1, kv = 1) => quad(m, W(...a), W(...b), W(...c), W(...d), ku, kv),
        tri: (m, a, b, c, uv) => tri(m, W(...a), W(...b), W(...c), uv),
        // Wandfläche von (u0,y0) bis (u1,y1) in der Tiefe w; k: Meter je Bildbreite
        wall: (m, u0, y0, u1, y1, w, k = 2) =>
          quad(
            m,
            W(u0, y0, w),
            W(u1, y0, w),
            W(u1, y1, w),
            W(u0, y1, w),
            Math.abs(u1 - u0) / k,
            Math.abs(y1 - y0) / k,
          ),
        // Seitenwand quer dazu in u, von w0 bis w1
        side: (m, u, y0, y1, w0, w1, k = 2) =>
          quad(
            m,
            W(u, y0, w0),
            W(u, y0, w1),
            W(u, y1, w1),
            W(u, y1, w0),
            Math.abs(w1 - w0) / k,
            Math.abs(y1 - y0) / k,
          ),
        solid: (t, u0, u1, w0, w1) =>
          solid(
            t,
            [
              [u0, w0],
              [u1, w0],
              [u1, w1],
              [u0, w1],
            ].map(([u, w]) => {
              let p = W(u, 0, w);
              return [p[0], p[2]];
            }),
          ),
      };
      return F;
    }
    // Balken zwischen zwei Punkten
    function beam(A, B, h, d, col) {
      let x = B[0] - A[0],
        y = B[1] - A[1],
        z = B[2] - A[2],
        l = hypot(x, z);
      put(
        'part',
        (A[0] + B[0]) / 2,
        (A[1] + B[1]) / 2,
        (A[2] + B[2]) / 2,
        atan2(-z, x),
        hypot(l, y),
        h,
        d,
        col,
        atan2(y, l),
      );
    }
    const solid = (t, p) => {
      let xs = p.map((q) => q[0]),
        zs = p.map((q) => q[1]);
      t.solids.push([
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...zs),
        Math.max(...zs),
        Float32Array.from(p.flat()),
      ]);
    };
    // Vermessene Dach- und Wandflächen eines Hauses mit eigenem Werkstoff zeichnen: pick(Punkte, Normale) -> Werkstoff oder null
    function measuredShape(t, id, pick, k = 2.4, fix) {
      let r = 0,
        w = 0;
      for (let h of t.houses) w += h.r;
      for (let h of t.houses) {
        if (h.id == id)
          for (let [from, n, isRoof] of [
            [r, h.r, true],
            [w, h.w, false],
          ])
            for (let i = from; i < from + n; i++) {
              let p = [0, 3, 6].map((q) => [
                  t.cx + t.shapes[i * 9 + q] / 50,
                  t.shapes[i * 9 + q + 1] / 50,
                  t.cz + t.shapes[i * 9 + q + 2] / 50,
                ]),
                [a, b, c] = p,
                e = [0, 1, 2].map((q) => b[q] - a[q]),
                f = [0, 1, 2].map((q) => c[q] - a[q]),
                v = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
                l = hypot(...v);
              if (l < 1e-4) continue;
              v = v.map((q) => q / l);
              let m = pick(p, v, isRoof);
              if (!m) continue;
              if (fix) fix(p);
              let g = hypot(v[0], v[2]),
                ux = g > 0.02 ? -v[2] / g : 1,
                uz = g > 0.02 ? v[0] / g : 0;
              tri(
                m,
                a,
                b,
                c,
                p.flatMap(([X, Y, Z]) => [
                  (X * ux + Z * uz) / k,
                  isRoof ? (g < 0.2 ? (X * uz - Z * ux) / k : Y / Math.max(g, 0.3) / k) : Y / k,
                ]),
              );
            }
        r += h.r;
        w += h.w;
      }
    }
    // Schild: schlichte Schrift auf Farbe (Strassenschild, Email), einmal je Text
    const labels = {};
    function label(text, bg, fg, o = {}) {
      return (labels[text + bg + fg] ||= mat(
        tex(o.w || 512, o.h || 128, (g, f, w, h) => {
          if (bg) f(0, 0, w, h, bg);
          if (o.border) {
            g.strokeStyle = o.border;
            g.lineWidth = h * 0.06;
            g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
          }
          g.fillStyle = fg;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          let L = text.split('\n'),
            s = (h / L.length) * (o.size || 0.7);
          g.font = (o.style || 'bold') + ' ' + s + 'px ' + (o.font || 'Arial, Helvetica, sans-serif');
          L.forEach((q, i) => g.fillText(q, w / 2, (h * (i + 0.53)) / L.length, w * 0.92));
        }),
      ));
    }
    function clearLabel(text, fg, o) {
      let k = text + '|' + fg;
      return (labels[k] ||= Object.assign(label(text + ' ', 0, fg, o), {
        transparent: true,
        depthWrite: false,
      }));
    }
    // Bohlen, Pfosten, Geländer: Steg entlang einer Linie aus [x,z], begehbar über dem Wasser
    function boardwalk(t, a, b, y, wid, o = {}) {
      let l = hypot(b[0] - a[0], b[1] - a[1]),
        F = place((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, atan2(-(b[1] - a[1]), b[0] - a[0])),
        h = l / 2;
      F.quad(
        M.deckAcross,
        [-h, y, wid / 2],
        [h, y, wid / 2],
        [h, y, -wid / 2],
        [-h, y, -wid / 2],
        l / 2.2,
        wid / 2.2,
      );
      for (let s of [-1, 1]) {
        F.box(0, y - 0.06, (s * wid) / 2, l, 0.12, 0.08, 0xa9a192);
        for (let u = -h + 0.5; u < h; u += 3)
          F.box(u, y - 0.75, s * (wid / 2 - 0.15), 0.16, 1.3, 0.16, 0x4f4232);
      }
      if (o.blocks)
        for (let u = -h + 2.5; u < h - 1; u += 5)
          for (let s of [-1, 1]) {
            F.box(u, y + 0.33, s * (wid / 2 - 0.3), 0.5, 0.6, 0.5, 0x3a3833);
            F.box(u, y + 0.66, s * (wid / 2 - 0.28), 0.56, 0.05, 0.56, 0xb9b3a4);
          }
      waterDeck(t, F.x, F.z, h + 0.3, wid / 2, F.r, y);
    }
    const planks = (turn) =>
      tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, '#3c3831');
        for (let i = 0; i < 16; i++) {
          let c = (128 + rand() * 52) | 0,
            X = i * 16 + 1,
            col = `rgb(${c},${c - 7},${c - 18})`;
          if (turn) f(X, 0, 13.5, 256, col);
          else f(0, X, 256, 13.5, col);
          for (let k = 0; k < 5; k++) {
            let a = rand() * 240,
              b = rand() * 11,
              q = '#2b271f33';
            if (turn) f(X + b, a, 1, 20 + rand() * 60, q);
            else f(a, X + b, 20 + rand() * 60, 1, q);
          }
        }
        grain(g, 16);
      });
    // ---- Werkstoffe, einmal gebaut
    const boards = tex(256, 256, (g, f) => {
      f(0, 0, 256, 256, '#dedede');
      for (let i = 0; i < 16; i++) {
        let v = (206 + rand() * 34) | 0;
        f(i * 16, 0, 16, 256, `rgb(${v},${v},${v})`);
        f(i * 16, 0, 1.6, 256, '#00000066');
        f(i * 16 + 1.6, 0, 1.4, 256, '#ffffff66');
        if (rand() < 0.6) f(i * 16 + 4 + rand() * 8, rand() * 200, 1, 20 + rand() * 50, '#0000001c');
      }
      for (let i = 0; i < 12; i++) {
        let l = g.createLinearGradient(0, 256, 0, 180);
        l.addColorStop(0, '#4d554022');
        l.addColorStop(1, '#4d554000');
        f(rand() * 256, 180, 20 + rand() * 40, 76, l);
      }
      grain(g, 12);
    });
    const pantiles = tex(256, 256, (g, f) => {
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 12; x++) {
          let v = (168 + rand() * 70) | 0,
            X = (x * 256) / 12,
            Y = y * 32,
            l = g.createLinearGradient(X, 0, X + 21.4, 0);
          l.addColorStop(0, '#0006');
          l.addColorStop(0.28, '#fff3');
          l.addColorStop(0.6, '#0000');
          l.addColorStop(1, '#0005');
          f(X, Y, 21.5, 32, `rgb(${v},${v},${v})`);
          f(X, Y, 21.5, 32, l);
          f(X, Y + 27, 21.5, 5, '#0007');
          f(X, Y, 21.5, 2, '#fff2');
        }
      for (let i = 0; i < 30; i++)
        f(rand() * 256, rand() * 256, 5 + rand() * 18, 4 + rand() * 12, '#3a33222c');
      grain(g, 16);
    });
    const flatTiles = tex(256, 256, (g, f) => {
      for (let y = 0; y < 16; y++)
        for (let x = -1; x < 17; x++) {
          let v = (150 + rand() * 84) | 0,
            X = x * 16 + (y % 2) * 8,
            Y = y * 16;
          f(X, Y, 15.2, 16, `rgb(${v},${(v - 4 - rand() * 10) | 0},${(v - 8) | 0})`);
          f(X, Y + 13, 16, 3, '#0008');
          f(X + 15, Y, 1, 16, '#0005');
        }
      for (let i = 0; i < 26; i++)
        f(
          rand() * 256,
          rand() * 256,
          3 + rand() * 16,
          2 + rand() * 5,
          rand() < 0.45 ? '#e6e0d255' : '#3c432a44',
        );
      grain(g, 18);
    });
    const M = {
      deck: mat(planks(1)),
      deckAcross: mat(planks(1)),
      tile: mat(pantiles, 0xd98a5e),
      tileBrown: mat(flatTiles, 0x9a7360),
      tileDark: mat(flatTiles, 0x6a5449),
      tileMoss: mat(flatTiles, 0x77744f),
      mint: mat(boards, 0xbbd6a6),
      sage: mat(boards, 0xb3cdb4),
      cream: mat(boards, 0xefe7d0),
      brick: mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#8f8274');
          for (let y = 0; y < 16; y++)
            for (let x = -1; x < 5; x++) {
              let c = [
                [178, 82, 50],
                [190, 96, 60],
                [165, 72, 46],
                [150, 66, 44],
                [198, 110, 70],
              ][Math.floor(rand() * 5)];
              f(
                x * 64 + (y % 2) * 32 + 1,
                y * 16 + 1,
                61.5,
                13.6,
                `rgb(${c.map((v) => (v + rand() * 16 - 8) | 0)})`,
              );
            }
          grain(g, 22);
        }),
      ),
      curtain: mat(
        tex(256, 128, (g, f) => {
          for (let i = 0; i < 16; i++) {
            f(i * 16, 0, 16, 128, i % 2 ? '#e9edf3' : '#4a74b8');
            f(i * 16 + 10, 0, 6, 128, '#0000001e');
          }
        }),
      ),
      rough: mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#cfc6bb');
          for (let i = 0; i < 34; i++) {
            let X = rand() * 256,
              Y = rand() * 256,
              r = 20 + rand() * 54,
              l = g.createRadialGradient(X, Y, 0, X, Y, r);
            l.addColorStop(0, rand() < 0.5 ? '#ffffff22' : '#5a4c4012');
            l.addColorStop(1, '#0000');
            f(X - r, Y - r, 2 * r, 2 * r, l);
          }
          for (let i = 0; i < 1500; i++)
            f(rand() * 256, rand() * 256, 1.5, 1.5, rand() < 0.5 ? '#00000026' : '#ffffff26');
          grain(g, 46);
        }),
        0xd6cabf,
      ),
      copper: mat(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#98b5a6');
          for (let i = 0; i < 40; i++)
            f(
              rand() * 128,
              rand() * 128,
              2 + rand() * 10,
              10 + rand() * 40,
              rand() < 0.5 ? '#c3ddcf44' : '#3f6a5a33',
            );
          for (let x of [0, 64]) {
            f(x, 0, 2.5, 128, '#4f7565');
            f(x + 2.5, 0, 1.5, 128, '#c5dccf');
          }
          f(0, 64, 128, 1.4, '#56796a88');
          grain(g, 14);
        }),
      ),
    };
    Object.assign(SOUTH, {
      place,
      beam,
      solid,
      measuredShape,
      label,
      clearLabel,
      boardwalk,
      M,
      boards,
      flatTiles,
    });

    // ---- Drei Weieren: Flosse, Liegewiese, Bänke, Schilf
    const fr = (x, z, r) => (u, w) => [x + u * cos(r) + w * sin(r), z - u * sin(r) + w * cos(r)];
    const part = (F, r, u, y, w, lu, h, lw, col, dr = 0, tilt = 0) => {
      let [X, Z] = F(u, w);
      put('part', X, y, Z, r + dr, lu, h, lw, col, tilt);
    };
    const ground0 = (x, z) => game.ground(x, z);
    // Badestellen ungefähr am Ufer: [x, z, Steg?]
    const SPOTS = {
      '4,4': [[575, 501]],
      '5,3': [[790, 381]],
      '5,4': [[690, 430]],
      '6,3': [
        [935, 345],
        [1000, 222, 1],
        [1040, 290],
      ],
      '7,3': [[1110, 232]],
    };
    const TOWEL = [0xc8443a, 0x3a6fb5, 0xe0b43c, 0x3f9a6e, 0xd9d2c0, 0x8a4a9c, 0xe37a3a];
    function jetty(t, x, z, r, len, wid, yd, T = true) {
      // x,z: Landende; r: Richtung; yd: Höhe der Bretter
      let F = fr(x, z, r),
        hl = len / 2;
      part(F, r, hl, yd, 0, len, 0.14, wid, 0xa8a194);
      for (let u = 0.5; u < len; u += 0.7) part(F, r, u, yd + 0.08, 0, 0.05, 0.03, wid + 0.02, 0x7d776b);
      for (let u = 0; u <= len; u += 2.4)
        for (let s of [-1, 1]) {
          part(F, r, u, yd - 0.9, s * (wid / 2 - 0.12), 0.16, 2.2, 0.16, 0x5e4630);
          if (u > 0) part(F, r, u, yd + 0.5, s * (wid / 2 - 0.05), 0.1, 0.9, 0.1, 0x6d5238);
        }
      for (let s of [-1, 1]) part(F, r, hl, yd + 0.95, s * (wid / 2 - 0.05), len, 0.07, 0.07, 0x6d5238);
      if (T) {
        part(F, r, len, yd, 0, wid + 3.5, 0.14, 2.6, 0xa8a194, PI / 2);
        part(F, r, len + 0.3, yd, 0, 0.16, 0.1, 4, 0x8a6d49);
      }
      let [cx, cz] = F(hl, 0);
      waterDeck(t, cx, cz, hl, wid / 2, r, yd + 0.07);
      if (T) {
        let [tx, tz] = F(len, 0);
        waterDeck(t, tx, tz, wid / 2 + 1.75, 1.3, r + PI / 2, yd + 0.07);
      }
    }
    function raft(x, z, level, r) {
      let F = fr(x, z, r);
      part(F, r, 0, level + 0.22, 0, 3.6, 0.12, 3.6, 0xa8a194);
      for (let a of [-1, 1])
        for (let b of [-1, 1]) part(F, r, a * 1.3, level, b * 1.3, 0.9, 0.45, 0.9, 0x2f5f8f);
      for (let a of [-1, 1]) part(F, r, a * 1.75, level + 0.6, 1.75, 0.07, 0.9, 0.07, 0xe9dfc4);
      part(F, r, 0, level + 0.85, -1.4, 0.5, 0.5, 2, 0x8d3a30); // Sprungbrett
      part(F, r, 0, level + 0.4, -0.2, 0.3, 0.5, 0.3, 0x6d5238);
    }
    function towel(x, z, r, c) {
      let y = ground0(x, z);
      part(fr(x, z, r), r, 0, y + 0.025, 0, 1.7, 0.04, 0.85, c);
    }
    function bench(x, z, r) {
      let F = fr(x, z, r),
        y = ground0(x, z);
      part(F, r, 0, y + 0.46, 0, 1.7, 0.07, 0.42, 0x7b5b3d);
      part(F, r, 0, y + 0.75, -0.2, 1.7, 0.3, 0.05, 0x7b5b3d);
      for (let s of [-1, 1]) part(F, r, s * 0.7, y + 0.23, 0, 0.07, 0.46, 0.4, 0x3a3d3f);
    }
    function reeds(t, w, k, skip) {
      let p = w.outer,
        total = 0,
        segs = [];
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        let l = hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]);
        segs.push([j, i, l]);
        total += l;
      }
      let n = Math.round(total / k),
        cols = [0x8a8f4a, 0xa59a52, 0x6f8340, 0x9aa35a];
      for (let c = 0; c < n; c++) {
        let d = ((c + rand()) * total) / n,
          s = 0;
        for (let [j, i, l] of segs) {
          if (d <= s + l) {
            let f = (d - s) / l,
              X = p[j][0] + (p[i][0] - p[j][0]) * f,
              Z = p[j][1] + (p[i][1] - p[j][1]) * f;
            if (skip.some(([a, b]) => hypot(a - X, b - Z) < 9)) break;
            for (let q = 0; q < 5; q++) {
              let x = X + (rand() - 0.5) * 1.8,
                z = Z + (rand() - 0.5) * 1.8,
                h = 1.1 + rand() * 1.1,
                lean = (rand() - 0.5) * 0.3;
              put('part', x, w.level + h / 2 - 0.2, z, rand() * 3, 0.05, h, 0.05, cols[q % 4], lean);
            }
            break;
          }
          s += l;
        }
      }
    }
    // Badestelle: Steg, Flosse, Tücher, Bänke (x,z ungefähr am Ufer)
    function bathing(t, x, z, o = {}) {
      let S = waterShore(t, x, z, 60);
      if (!S) return null;
      let r = atan2(-S.nz, S.nx),
        L = o.len || 9,
        yd = S.level + 0.42,
        nx = S.nx,
        nz = S.nz,
        tx = S.tx,
        tz = S.tz;
      if (o.jetty) jetty(t, S.x - nx * 1.2, S.z - nz * 1.2, r, L + 1.2, 1.9, yd);
      // Flosse in der Wassermitte, wenn Platz
      for (let d of [30, 24, 18]) {
        let X = S.x + nx * d,
          Z = S.z + nz * d;
        if (waterInside(S.w, X, Z, 6)) {
          raft(X, Z, S.level, r);
          break;
        }
      }
      // Liegewiese hinter dem Ufer
      for (let i = 0; i < (o.towels || 6); i++) {
        let back = 4 + rand() * 9,
          side = (rand() - 0.5) * 16,
          X = S.x - nx * back + tx * side,
          Z = S.z - nz * back + tz * side;
        towel(X, Z, r + (rand() - 0.5) * 1.2, TOWEL[i % TOWEL.length]);
      }
      for (let s of [-9, 9]) {
        let X = S.x - nx * 3.2 + tx * s,
          Z = S.z - nz * 3.2 + tz * s;
        bench(X, Z, atan2(nx, nz));
      }
      return { S, r };
    }

    // ---- Holzbäder von 1899 auf Betonpfeilern: offene Veranda zum Wasser, Kabinen mit Fachwerk zum Land, Ziegeldach nach Vermessung, rote Windbretter
    const BLUE = 0x5f86ab,
      TEAL = 0x6f9c9b,
      MINTP = 0xa9c6a8,
      RED = 0xa93a30,
      CONC = 0x8c887c;
    // o: {x,z Mitte, n: Richtung zum Land, L, W, f: Boden, e: Wandhöhe, top: First, lv: Wasser, tief: Verandatiefe, frame, post: Pfosten, rail: Brüstung, curt:[links,rechts], ends:[links,rechts], land}
    function bad(o) {
      let F = place(o.x, o.z, atan2(...o.n)),
        { L, W, f, e, lv } = o,
        a = -L / 2,
        b = L / 2,
        wf = -W / 2,
        wc = wf + (o.tief || 1.45),
        wl = W / 2,
        board = o.board || M.mint,
        fc = o.frame || TEAL,
        H = e - f,
        n = Math.round(L / (o.axis || 2.15)),
        s = L / n;
      // Boden mit Stirnbrett, Betonpfeiler, dunkler Raum darunter
      F.quad(M.deck, [b, f, wf - 0.12], [a, f, wf - 0.12], [a, f, wc], [b, f, wc], L / 2.2, (wc - wf) / 2.2);
      F.box(0, f - 0.11, wf - 0.1, L, 0.22, 0.1, 0x8a8371);
      F.box(0, (f + lv) / 2 - 0.3, wf + 1.5, L - 0.1, f - lv + 0.5, 0.12, 0x45443c);
      for (let i = 0; i <= n; i++)
        F.box(
          Math.max(a + 0.2, Math.min(b - 0.2, a + i * s)),
          (f + lv) / 2 - 0.5,
          wf + 0.28,
          0.38,
          f - lv + 0.7,
          0.6,
          CONC,
        );
      if (o.block)
        for (let [q, l] of o.block)
          F.box(q < 0 ? a + l / 2 : b - l / 2, (f + lv) / 2 - 0.45, 0, l, f - lv + 0.84, W + 0.12, CONC);
      // Kabinenwand mit Türen und Bank
      F.wall(board, b, f, a, e, wc);
      for (let i = 0; i < n; i++) {
        let u = a + (i + 0.5) * s;
        F.box(u - s / 2, f + H / 2, wc - 0.05, 0.13, H, 0.1, o.wallPost || fc);
        if (i % 2) {
          F.box(u, f + 1.02, wc - 0.03, 0.85, 2, 0.06, 0x93ae8c);
          for (let y of [0.55, 1.45]) F.box(u, f + y, wc - 0.065, 0.6, 0.62, 0.03, 0x87a282);
          F.box(u + 0.33, f + 1, wc - 0.09, 0.05, 0.12, 0.05, 0x3a3a36);
        } else {
          F.box(u, f + 0.45, wc - 0.25, s * 0.8, 0.06, 0.38, 0x9c9484);
          for (let q of [-1, 1]) F.box(u + q * s * 0.3, f + 0.22, wc - 0.22, 0.06, 0.44, 0.3, 0x6f695c);
        }
      }
      F.box(0, f + 2.16, wc - 0.05, L, 0.12, 0.1, fc);
      if (o.post)
        for (let i = 0; i <= n; i++) {
          let u = Math.max(a + 0.08, Math.min(b - 0.08, a + i * s));
          F.box(u, f + H / 2, wf + 0.1, 0.14, H, 0.14, o.post);
          for (let q of [-1, 1])
            if (u + q * 0.5 > a && u + q * 0.5 < b)
              F.beam([u, e - 0.62, wf + 0.1], [u + q * 0.48, e - 0.14, wf + 0.1], 0.09, 0.09, o.post);
        }
      F.box(0, e - 0.08, wf + 0.1, L, 0.18, 0.16, o.post || fc);
      if (o.rail) {
        F.wall(M.cream, b, f - 0.25, a, f + 0.95, wf - 0.12);
        F.box(0, f + 1, wf - 0.1, L, 0.1, 0.34, 0x8b857a);
        F.box(0, f - 0.3, wf - 0.14, L, 0.16, 0.12, fc);
        // Ausgesägter Fries über den Kabinen und Streben zum Vordach
        F.box(0, e - 0.35, wc - 0.06, L, 0.5, 0.05, 0xd9dfc4);
        for (let u = a + 0.3; u < b; u += 0.42) F.box(u, e - 0.35, wc - 0.1, 0.2, 0.34, 0.02, 0x58706c);
        for (let i = 0; i <= n; i++)
          F.beam([a + i * s, e - 0.75, wc], [a + i * s, e + 0.0, wf + 0.05], 0.1, 0.1, fc);
      }
      (o.curt || []).forEach((l, q) => {
        if (l)
          F.wall(M.curtain, q ? b - 0.1 : a + l, f + 0.12, q ? b - l : a + 0.1, e - 0.25, wf + 0.06, 3.6);
      });
      // Landseite: Felder zwischen Ständern, Riegel, Streben wie am Bau
      if (o.land !== false) {
        let g = o.sill || f,
          h = e - g;
        F.wall(board, a, g, b, e, wl);
        F.box(0, g + 0.06, wl + 0.03, L, 0.18, 0.1, 0x9b978c);
        for (let y of [g + 0.28, g + h * 0.5, e - 0.1]) F.box(0, y, wl + 0.05, L, 0.13, 0.09, fc);
        let m = Math.round(L / 1.3),
          k = L / m;
        for (let i = 0; i <= m; i++) {
          F.box(a + i * k, g + h / 2, wl + 0.05, 0.13, h, 0.1, fc);
          if (i < m && i % 4 == 1)
            F.beam([a + (i + 1) * k, g + 0.3, wl + 0.05], [a + i * k, e - 0.2, wl + 0.05], 0.12, 0.08, fc);
          if (i < m && i % 4 == 2)
            F.beam([a + i * k, g + 0.3, wl + 0.05], [a + (i + 1) * k, e - 0.2, wl + 0.05], 0.12, 0.08, fc);
        }
      } else F.wall(board, a, f, b, e, wl);
      // Giebelseiten mit Rahmen, Kreuzstreben und rotem Windbrett
      (o.ends || [1, 1]).forEach((on, q) => {
        if (!on) return;
        let u = q ? b : a,
          d = q ? 1 : -1,
          v = u + d * 0.05,
          top = o.top,
          g = o.sill || f;
        F.side(board, u, Math.min(f, g) - 0.1, e, wf, wl);
        F.tri(board, [u, e, wf], [u, e, wl], [u, top, 0], [0, 0, W / 2, 0, W / 4, (top - e) / 2]);
        for (let w of [wf + 0.07, 0, wl - 0.07]) F.box(v, (f + e) / 2, w, 0.1, e - f, 0.14, fc);
        for (let y of [f + 0.06, f + H * 0.5, e]) F.box(v, y, 0, 0.1, 0.14, W, fc);
        F.box(v, (e + top) / 2, 0, 0.1, top - e, 0.12, fc);
        for (let z of [-1, 1]) {
          F.beam([v, f + 0.1, z * 0.1], [v, f + H * 0.5, z * (W / 2 - 0.1)], 0.13, 0.08, fc);
          F.beam([v, e - 0.05, z * 0.1], [v, f + H * 0.5, z * (W / 2 - 0.1)], 0.13, 0.08, fc);
        }
      });
      return F;
    }
    // Windbretter an vermessenen Dachkanten: Traufe, First, Traufe
    function barge(a, b, c, col = RED) {
      for (let [p, q] of [
        [a, b],
        [b, c],
      ]) {
        let d = 0.1;
        beam([p[0], p[1] - d, p[2]], [q[0], q[1] - d, q[2]], 0.24, 0.07, col);
        beam([p[0], p[1] + 0.05, p[2]], [q[0], q[1] + 0.05, q[2]], 0.06, 0.16, 0xd9d2bf);
      }
    }
    const gutter = (a, b, c = 0x6d675c) =>
      beam([a[0], a[1] - 0.04, a[2]], [b[0], b[1] - 0.04, b[2]], 0.12, 0.13, c);
    const only = (m) => (p, v, roof) => (roof ? m : null);
    for (let id of ['125066692', '125066740', '100300387', '125682255', '100300377', '125682190'])
      QUARTER_HOUSES[id] = { hide: true };
    QUARTER_HOUSES['125066723'] = { wall: 0xc3d8b4, roof: 0x8a6350 };
    QUARTER_HOUSES['125682194'] = { wall: 0xf0ece0, roof: 0xc97a55, shutter: 0x3f5b49, floors: 2 };

    // Östliches Umkleidehaus am Mannenweier: geknickter Bau, Foto von Süden
    function eastBath(t) {
      measuredShape(t, '125066692', only(M.tile), 2.6);
      let lv = 101,
        f = 101.8,
        e = 104.15,
        base = { f, e, lv, W: 3.65, top: 105.7, post: MINTP, board: M.mint };
      bad({
        ...base,
        board: M.sage,
        x: 719.4,
        z: 381,
        n: [0.965, -0.263],
        L: 13,
        curt: [2.1, 0],
        ends: [1, 0],
        block: [[-1, 2.6]],
      });
      bad({
        ...base,
        board: M.sage,
        x: 709.4,
        z: 363.4,
        n: [0.703, -0.711],
        L: 12,
        curt: [0, 2],
        ends: [0, 1],
        block: [[1, 2]],
      });
      barge([718.35, 103.95, 388.15], [720.65, 105.85, 387.55], [723.55, 103.95, 386.75]);
      barge([702.85, 103.95, 360.45], [704.25, 105.85, 358.85], [706.25, 103.95, 356.85]);
      for (let [a, b] of [
        [
          [714.9, 103.9, 375.5],
          [718.3, 103.9, 388.1],
        ],
        [
          [702.9, 103.9, 360.4],
          [711.7, 103.9, 369.1],
        ],
        [
          [711.7, 103.9, 369.1],
          [713.6, 103.9, 372.3],
        ],
        [
          [713.6, 103.9, 372.3],
          [714.9, 103.9, 375.5],
        ],
        [
          [720.1, 103.9, 374.1],
          [723.5, 103.9, 386.7],
        ],
        [
          [706.3, 103.9, 356.9],
          [715.2, 103.9, 365.6],
        ],
      ])
        gutter(a, b);
      // Mittelteil am Knick: Boden, Wand, Pfosten; zum Land der Eingang mit rotem Giebel
      let deck = [
          [712.1, 369.3],
          [713.5, 371.9],
          [716, 375.6],
          [719, 374.4],
          [717.3, 369.3],
          [714.4, 366.9],
        ],
        yd = f - 0.01;
      for (let i = 1; i < deck.length - 1; i++)
        tri(
          M.deck,
          ...[deck[0], deck[i], deck[i + 1]].map(([x, z]) => [x, yd, z]),
          [deck[0], deck[i], deck[i + 1]].flatMap(([x, z]) => [x / 2.2, z / 2.2]),
        );
      for (let [x, z] of [
        [712.5, 369.6],
        [713.6, 371.8],
        [715.2, 374.2],
      ]) {
        box(x, (f + e) / 2 - ground0(x, z), z, 0.14, e - f, 0.14, MINTP);
        box(x, (f + lv) / 2 - 0.5 - ground0(x, z), z, 0.4, f - lv + 0.7, 0.5, CONC);
      }
      beam([712.1, f - 0.12, 369.3], [713.4, f - 0.12, 371.9], 0.24, 0.1, 0x8a8371);
      beam([713.4, f - 0.12, 371.9], [715.8, f - 0.12, 375.3], 0.24, 0.1, 0x8a8371);
      beam([712.3, e - 0.06, 369.3], [713.6, e - 0.06, 371.8], 0.18, 0.16, MINTP);
      beam([713.6, e - 0.06, 371.8], [716, e - 0.06, 375.3], 0.18, 0.16, MINTP);
      for (let [a, b] of [
        [
          [714.95, 366.3],
          [716.3, 367.65],
        ],
        [
          [719.3, 372.5],
          [719.45, 374.3],
        ],
      ])
        quad(
          M.mint,
          [a[0], f - 0.4, a[1]],
          [b[0], f - 0.4, b[1]],
          [b[0], e + 0.1, b[1]],
          [a[0], e + 0.1, a[1]],
          0.9,
          1.3,
        );
      let F = place(716.1, 371.1, 2.123),
        w = 1.95;
      F.wall(M.sage, 2.9, f, -2.9, e, -0.9);
      F.wall(M.mint, -2.9, f, 2.9, e, w);
      F.quad(
        M.mint,
        [-1.35, e, w + 0.02],
        [1.35, e, w + 0.02],
        [0.25, 106.1, w + 0.02],
        [-0.25, 106.1, w + 0.02],
        1.3,
        1,
      );
      for (let u of [-2.85, -1.95, -0.62, 0.62, 1.95, 2.85])
        F.box(u, (f + e) / 2, w + 0.05, 0.14, e - f, 0.1, TEAL);
      for (let y of [f + 0.1, e - 0.08]) F.box(0, y, w + 0.05, 5.8, 0.14, 0.1, TEAL);
      F.box(0, f + 2.1, w + 0.06, 1.3, 0.14, 0.1, TEAL);
      // Giebel: Lattung, roter Rand, kleines Satteldach ins Hauptdach
      for (let u = -0.85; u <= 0.86; u += 0.155)
        F.box(u, e + 0.62 - Math.abs(u) * 0.55, w + 0.06, 0.07, 1.1 - Math.abs(u) * 1.1, 0.05, 0xe2dfc2);
      F.box(0, e + 0.08, w + 0.07, 2.3, 0.12, 0.1, TEAL);
      for (let s of [-1, 1]) {
        F.quad(
          M.tile,
          [s * 1.75, 103.95, w + 0.55],
          [s * 1.95, 103.95, w - 0.6],
          [0, 106.55, -1.1],
          [0, 106.55, w + 0.55],
          1,
          1,
        );
        F.beam([s * 1.72, 103.92, w + 0.56], [0, 106.5, w + 0.56], 0.26, 0.08, RED);
        F.beam([s * 1.72, 104.06, w + 0.58], [0, 106.66, w + 0.58], 0.06, 0.12, 0xd9d2bf);
        F.box(s * 1.3, f + 1.2, w + 0.09, 0.62, 1.45, 0.05, 0xe9ece8);
        for (let k = 0; k < 9; k++)
          F.box(s * 1.3, f + 0.58 + k * 0.155, w + 0.12, 0.54, 0.05, 0.03, 0xcfd4d0);
        F.box(s * 2.1, f + 0.42, w + 0.35, 1.5, 0.06, 0.34, 0x9c9484);
        for (let q of [-0.6, 0.6]) F.box(s * 2.1 + q, f + 0.2, w + 0.35, 0.06, 0.44, 0.3, 0x5d6c6a);
        F.beam([s * 1.9, 103.86, w + 0.3], [s * 3.1, 103.86, w + 0.1], 0.16, 0.1, RED);
      }
      F.box(0.0, f + 1.02, w + 0.02, 1.1, 2.05, 0.08, 0x22302f);
      F.box(-0.38, f + 1.02, w + 0.32, 0.08, 2, 0.62, 0x54808a);
      F.wall(label('Garderoben', '#1f4f8f', '#ffffff'), -0.42, f + 2.2, 0.42, f + 2.42, w + 0.13, 1);
      F.wall(label('Garderoben', '#1f4f8f', '#ffffff'), -0.42, f + 2.22, 0.42, f + 2.4, w + 0.135, 99);
      // Ablaufschacht mit Gitter neben dem Kopfende, Badeleiter
      {
        let G = place(722.9, 389.6, -1.9);
        G.box(0, lv + 0.28, 0, 1.5, 0.9, 0.5, CONC);
        G.kit('arch', 0, lv + 0.25, 0.27, 0.8, 0.45, 0x14160f);
        for (let k = -2; k <= 2; k++) G.box(k * 0.15, lv + 0.22, 0.3, 0.03, 0.7, 0.03, 0x3b3a34);
        G.box(0, lv + 0.78, 0.1, 1.7, 0.14, 0.9, 0xa19d92);
      }
      for (let s of [-0.28, 0.28])
        box(712.6 + s * 0.6, lv + 0.75 - ground0(712.6, 371), 371.2 + s, 0.05, 1.9, 0.05, 0xb9bdbd);
    }
    // Südwestliches Umkleidehaus von 1899 (Gemeinschaftsbad): Galerie mit Brüstung über dem Badesteg, zwei Kopfbauten mit Giebel
    function westBath(t) {
      measuredShape(t, '125066740', only(M.tile), 2.6);
      let lv = 101,
        f = 103.75,
        e = 107,
        n = [0.485, 0.875],
        base = { f, e, lv, n, frame: BLUE, board: M.sage, sill: 104.2, rail: true };
      let F = bad({ ...base, x: 615.8, z: 477, L: 27.6, W: 3.75, tief: 1.9, top: 108.1, ends: [0, 0] });
      // Sockel unter der Galerie und breiter Badesteg mit schräger Kante, Geländer, Leiter und Rettungsring
      F.wall(M.rough, 14, lv - 0.4, -14, f - 0.3, -2.1, 3);
      let y = 101.6,
        wa = -2.1,
        wb = -6.9;
      F.quad(M.deck, [11, y, wb + 1.8], [-9, y, wb], [-12, y, wa], [13, y, wa], 9, 2.2);
      F.beam([11, y - 0.12, wb + 1.8], [-9, y - 0.12, wb], 0.24, 0.12, 0x756d5f);
      for (let u = -8; u <= 11; u += 3.1) F.box(u, y - 0.8, wb + 1 + (u + 8) * 0.09, 0.2, 1.4, 0.2, 0x4f4232);
      {
        let p = F.W(1, 0, (wa + wb) / 2 + 0.3);
        waterDeck(t, p[0], p[2], 11.6, 2.1, F.r, y);
      }
      for (let u of [-9, -6, -3, 2, 5, 8]) {
        let w = wb + 0.12 + (u + 9) * 0.09;
        F.box(u, y + 0.5, w, 0.08, 1, 0.08, 0x9a4a32);
      }
      F.beam([-9, y + 1, wb + 0.12], [-3, y + 1, wb + 0.66], 0.06, 0.06, 0x9a4a32);
      F.beam([2, y + 1, wb + 1.11], [8, y + 1, wb + 1.65], 0.06, 0.06, 0x9a4a32);
      F.box(-3.1, y + 1.3, wb + 0.66, 0.06, 2, 0.06, 0xdfe3e3);
      F.kit('ring', -3.1, y + 0.9, wb + 0.5, 0.6, 0.35, 0xe34b3d, PI);
      F.box(-3.1, y + 2, wb + 0.6, 0.5, 0.4, 0.04, 0x2b62a8);
      for (let s of [-1, 1]) F.box(-1 + s * 0.35, y - 0.1, wb + 0.5, 0.05, 2.2, 0.05, 0xb9bdbd);
      // Kopfbauten mit Giebel zum Wasser und zum Land
      for (let [x, z, d] of [
        [601.2, 483.7, -1],
        [629.3, 468.2, 1],
      ]) {
        let G = place(x, z, F.r),
          W = 5.4,
          L = 4,
          top = 109.7,
          h = W / 2;
        for (let s of [-1, 1]) {
          let wb = s * (h - 0.05),
            st = s > 0 ? 104 : f - 0.3;
          G.wall(M.sage, -L / 2, st, L / 2, e - 0.1, wb);
          G.tri(
            M.sage,
            [-L / 2, e - 0.1, wb],
            [L / 2, e - 0.1, wb],
            [0, top - 0.15, wb],
            [0, 0, 2, 0, 1, 1.4],
          );
          let v = wb + s * 0.05;
          for (let u of [-L / 2 + 0.07, -0.7, 0.7, L / 2 - 0.07])
            G.box(u, (st + e) / 2, v, 0.15, e - st, 0.1, BLUE);
          for (let q of [st + 0.08, e - 0.12, (st + e) / 2 + 0.5]) G.box(0, q, v, L, 0.15, 0.1, BLUE);
          G.box(0, e + 1.2, v, 0.13, 2.4, 0.1, BLUE);
          for (let q of [-1, 1]) {
            G.beam([q * 2.55, 106.82, s * (h + 0.62)], [0, 109.82, s * (h + 0.62)], 0.27, 0.08, RED);
            G.beam([q * 1.9, e - 0.9, v], [q * 1.9, e - 0.05, s * (h + 0.55)], 0.12, 0.12, BLUE);
            G.box(q * 1.35, st + 1.5, v, 0.8, 1.1, 0.08, s > 0 ? 0x93ae8c : 0x35464c);
          }
          if (s > 0) {
            G.box(0, st + 1.05, v + 0.02, 1.2, 2.1, 0.08, 0x1f2624);
            if (d > 0) {
              G.wall(signBath, -1, e - 0.05, 1, e + 0.95, v + 0.08, 99);
              G.quad(
                signBath,
                [-1, e - 0.05, v + 0.1],
                [1, e - 0.05, v + 0.1],
                [1, e + 0.95, v + 0.1],
                [-1, e + 0.95, v + 0.1],
              );
            } else
              G.tri(
                iris,
                [-1.75, e + 0.02, v + 0.07],
                [1.75, e + 0.02, v + 0.07],
                [0, e + 2, v + 0.07],
                [0, 0, 1, 0, 0.5, 1],
              );
          }
        }
        for (let s of [-1, 1]) {
          let u = (s * L) / 2;
          G.side(M.sage, u, f - 0.3, e + 0.1, -h, h);
          let v = u + s * 0.05;
          for (let w of [-h + 0.1, 0, h - 0.1]) G.box(v, (f + e) / 2, w, 0.1, e - f, 0.15, BLUE);
          G.box(v, e - 0.1, 0, 0.1, 0.15, W, BLUE);
          G.box(v, f + 1.5, 0, 0.1, 0.13, W, BLUE);
          for (let w of [-1.3, 1.3]) G.box(v, f + 2.1, w, 0.06, 0.9, 1.1, 0x35464c);
        }
        for (let s of [-1, 1])
          G.box(s * (L / 2 - 0.25), (f + lv) / 2 - 0.6, -h + 0.3, 0.45, f - lv + 0.8, 0.5, CONC);
      }
    }
    const signBath = mat(
      tex(256, 128, (g, f) => {
        f(0, 0, 256, 128, '#ecd9b4');
        g.strokeStyle = '#b99a6a';
        g.lineWidth = 3;
        g.strokeRect(3, 3, 250, 122);
        for (let i = 0; i < 22; i++) {
          let a = (i / 22) * 2 * PI,
            X = 128 + 104 * cos(a),
            Y = 70 + 44 * sin(a);
          g.fillStyle = i % 3 ? '#5b9a52' : '#d88a8f';
          g.beginPath();
          g.ellipse(X, Y, i % 3 ? 10 : 7, 6, a, 0, 7);
          g.fill();
        }
        g.fillStyle = '#8b8a80';
        for (let [X, d] of [
          [62, 1],
          [194, -1],
        ]) {
          g.beginPath();
          g.ellipse(X, 24, 24, 8, 0, 0, 7);
          g.fill();
          g.beginPath();
          g.moveTo(X - d * 20, 24);
          g.lineTo(X - d * 32, 15);
          g.lineTo(X - d * 32, 33);
          g.fill();
        }
        g.fillStyle = '#1c1c1c';
        g.beginPath();
        g.ellipse(128, 28, 8, 12, 0, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(131, 13, 6, 0, 7);
        g.fill();
        g.font = 'bold 19px Georgia';
        g.textAlign = 'center';
        g.fillText('Städtisches', 128, 66);
        g.fillText('Gemeinschaftsbad', 128, 88);
      }),
    );
    const iris = mat(
      tex(256, 128, (g, f) => {
        f(0, 0, 256, 128, '#ece2c4');
        g.strokeStyle = '#6f9a58';
        g.lineWidth = 4;
        for (let s of [-1, 1]) {
          g.beginPath();
          g.moveTo(128, 112);
          g.bezierCurveTo(128 + s * 50, 110, 128 + s * 60, 80, 128 + s * 44, 58);
          g.stroke();
          g.beginPath();
          g.moveTo(128, 112);
          g.bezierCurveTo(128 + s * 30, 100, 128 + s * 30, 70, 128 + s * 16, 46);
          g.stroke();
          for (let [X, Y] of [
            [44, 54],
            [16, 40],
          ]) {
            g.fillStyle = '#f6f0f2';
            g.beginPath();
            g.ellipse(128 + s * X, Y, 11, 7, s * 0.5, 0, 7);
            g.fill();
            g.fillStyle = '#8b6fb0';
            g.beginPath();
            g.ellipse(128 + s * X, Y + 5, 4, 7, 0, 0, 7);
            g.fill();
          }
        }
        g.fillStyle = '#3a3d40';
        g.font = 'bold 17px Georgia';
        g.textAlign = 'center';
        g.fillText('Erbaut', 78, 104);
        g.fillText('1899', 178, 104);
      }),
    );
    // Lagerhaus mit Türmchen am Buebenweier: Holzdeck, cremefarbene Deckelschalung, geschweifter Schieferhelm mit Fahne
    const swirl = mat(
      tex(64, 96, (g, f) => {
        f(0, 0, 64, 96, '#efe9d8');
        g.translate(32, 48);
        g.fillStyle = '#45413b';
        for (let i = 0; i < 8; i++) {
          g.rotate(PI / 4);
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(18, 8, 12, 60);
          g.lineTo(30, 60);
          g.quadraticCurveTo(30, 4, 0, 0);
          g.fill();
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.strokeStyle = '#45413b';
        g.lineWidth = 5;
        g.strokeRect(2, 2, 60, 92);
      }),
    );
    function storeHouse(t) {
      measuredShape(t, '100300387', (p, v, roof) =>
        roof && Math.max(...p.map((q) => q[1])) < 111.5 ? M.tileMoss : null,
      );
      let F = place(746.9, 343.9, atan2(-0.5, -0.87)),
        L = 7.6,
        W = 3.3,
        f = 105.75,
        e = 108.85; // u nach Westen, w nach Nordwesten (Weiher)
      let P = F.W,
        wl = W / 2;
      F.wall(M.cream, -L / 2, f, L / 2, e, wl);
      F.wall(M.cream, -L / 2, f, L / 2, e, -wl);
      F.side(M.cream, L / 2, f, e + 0.2, -wl, wl);
      F.tri(M.cream, [L / 2, e + 0.2, -wl], [L / 2, e + 0.2, wl], [L / 2, 110.5, 0], [0, 0, 1.6, 0, 0.8, 1]);
      F.box(0, f + 0.06, 0, L + 0.1, 0.24, W + 0.12, 0xa39f95);
      // Kopf am Wasser: fünf Seiten eines Achtecks
      let R = 1.8,
        cx = -L / 2 - 0.35,
        oct = (i) => [cx + R * cos(PI / 8 + (i * PI) / 4), R * sin(PI / 8 + (i * PI) / 4)],
        side = [2, 3, 4, 5];
      for (let i of [1, 2, 3, 4, 5, 6]) {
        let [a, b] = oct(i),
          [c, d] = oct(i + 1);
        F.quad(M.cream, [a, f, b], [c, f, d], [c, e, d], [a, e, b], 0.7, 1.5);
      }
      for (let u of [1.6, -2.4])
        for (let s of [-1, 1]) {
          let w = s * (wl + 0.03);
          F.quad(
            swirl,
            [u - 0.3, f + 1.25, w],
            [u + 0.3, f + 1.25, w],
            [u + 0.3, f + 2.2, w],
            [u - 0.3, f + 2.2, w],
          );
          F.box(u, f + 1.2, w, 0.72, 0.06, 0.12, 0x45413b);
        }
      // Helm aus geschweiften Ringen
      let ring = [
        [108.6, 2.35],
        [109.1, 1.75],
        [109.8, 1.2],
        [110.8, 0.78],
        [112, 0.45],
        [113.4, 0.2],
        [114.2, 0.08],
      ];
      for (let j = 1; j < ring.length; j++)
        for (let i = 0; i < 8; i++) {
          let [y, r] = ring[j - 1],
            [Y, q] = ring[j],
            A = (i * PI) / 4 + PI / 8,
            B = A + PI / 4;
          F.quad(
            slateHelm,
            [cx + r * cos(A), y, r * sin(A)],
            [cx + r * cos(B), y, r * sin(B)],
            [cx + q * cos(B), Y, q * sin(B)],
            [cx + q * cos(A), Y, q * sin(A)],
            1,
            0.6,
          );
        }
      let [tx, , tz] = P(cx, 0, 0),
        gy = ground0(tx, tz);
      box(tx, 114.35 - gy, tz, 0.3, 0.3, 0.3, 0x3b3835, 0, ball);
      box(tx, 115 - gy, tz, 0.05, 1.5, 0.05, 0x3b3835);
      box(tx + 0.25, 115.5 - gy, tz, 0.5, 0.34, 0.03, 0x4f8a5c);
      box(tx + 0.25, 115.62 - gy, tz, 0.5, 0.12, 0.035, 0xf2f2ee);
      // Deck ringsum auf Pfählen, Tür und Kistenstapel
      F.quad(
        M.deckAcross,
        [-L / 2 - 3.6, f, wl + 1.7],
        [L / 2, f, wl + 1.7],
        [L / 2, f, wl],
        [-L / 2 - 3.6, f, wl],
        6,
        0.8,
      );
      F.quad(
        M.deckAcross,
        [-L / 2 - 3.6, f, wl],
        [-L / 2, f, wl],
        [-L / 2, f, -wl],
        [-L / 2 - 3.6, f, -wl],
        2,
        1.6,
      );
      F.box(-0.9 - L / 4, f - 0.12, wl + 1.7, L / 2 + L / 2 + 3.6, 0.24, 0.1, 0x6f685b);
      for (let u = -L / 2 - 3.3; u < L / 2; u += 2.4) F.box(u, f - 0.9, wl + 1.5, 0.18, 1.6, 0.18, 0x4f4232);
      {
        let p = P(-1.8, 0, wl + 0.85);
        waterDeck(t, p[0], p[2], 5.5, 0.85, F.r, f);
      }
      F.box(L / 2 + 0.03, f + 1, -0.3, 0.08, 2, 0.9, 0x3b302b);
      for (let k = 0; k < 4; k++) F.box(L / 2 + 0.45, f + 0.15 + k * 0.2, 1, 0.42, 0.18, 0.62, 0xe6bf22);
      F.solid(t, -L / 2 - 2, L / 2, -wl, wl);
    }
    const slateHelm = mat(
      tex(64, 64, (g, f) => {
        f(0, 0, 64, 64, '#4b4846');
        for (let x = 0; x < 64; x += 16) f(x, 0, 2, 64, '#2e2c2b');
        for (let i = 0; i < 20; i++) f(rand() * 64, rand() * 64, 2 + rand() * 8, 1, '#77706a55');
        grain(g, 16);
      }),
    );
    // Milchhüsli: Kiosk mit steilem, bemoostem Dach
    function milkHouse(t) {
      measuredShape(t, '125682255', only(M.tileMoss));
      let F = place(725.3, 340.7, -1.05),
        y = ground0(725.3, 340.7) + 0.1,
        L = 4.7,
        W = 3.5;
      for (let s of [-1, 1]) {
        F.wall(M.mint, -L / 2, y, L / 2, y + 2.5, (s * W) / 2);
        F.side(M.mint, (s * L) / 2, y, y + 2.5, -W / 2, W / 2);
        for (let u of [-L / 2 + 0.07, 0, L / 2 - 0.07])
          F.box(u, y + 1.25, s * (W / 2 + 0.03), 0.14, 2.5, 0.1, BLUE);
        for (let w of [-W / 2 + 0.07, W / 2 - 0.07])
          F.box(s * (L / 2 + 0.03), y + 1.25, w, 0.1, 2.5, 0.14, BLUE);
        for (let q of [0.12, 0.95, 2.42]) {
          F.box(0, y + q, s * (W / 2 + 0.03), L, 0.13, 0.1, BLUE);
          F.box(s * (L / 2 + 0.03), y + q, 0, 0.1, 0.13, W, BLUE);
        }
      }
      F.quad(
        shopGlasses[0],
        [-L / 2 + 0.3, y + 1, W / 2 + 0.06],
        [L / 2 - 0.3, y + 1, W / 2 + 0.06],
        [L / 2 - 0.3, y + 2.35, W / 2 + 0.06],
        [-L / 2 + 0.3, y + 2.35, W / 2 + 0.06],
      );
      F.box(0, y + 1, W / 2 + 0.25, L - 0.4, 0.07, 0.5, 0xe9ece8);
      for (let [u, c] of [
        [-1.6, 0x2b62a8],
        [1.2, 0xd7392f],
      ]) {
        F.box(u, y + 0.55, W / 2 + 1.1, 0.6, 1, 0.05, c, 0, 0);
      }
      F.solid(t, -L / 2, L / 2, -W / 2, W / 2);
    }
    // Frauenbad: das Badehaus am Ufer und das Haus im Wasser, beide mit Flügeln um ein Becken
    function womenBath(t) {
      measuredShape(t, '125682190', (p, v, roof) => (roof ? M.tile : null), 2.6);
      measuredShape(t, '100300377', only(M.tile), 2.6);
      let lv = 105.8;
      bad({
        x: 1069,
        z: 206.3,
        n: [-0.26, -0.966],
        L: 16.4,
        W: 4.4,
        f: 107.2,
        e: 110.3,
        top: 111.2,
        lv,
        frame: BLUE,
        post: 0xe4e2cd,
        ends: [0, 1],
        axis: 2.4,
      });
      bad({
        x: 1102,
        z: 217.6,
        n: [0.797, -0.604],
        L: 16,
        W: 4.4,
        f: 107.2,
        e: 110.3,
        top: 111.2,
        lv,
        frame: BLUE,
        post: 0xe4e2cd,
        ends: [1, 0],
        axis: 2.4,
      });
      {
        let F = place(1088.1, 206.3, atan2(-0.321, -0.947));
        for (let s of [-1, 1]) {
          F.wall(M.mint, -7.6, 106.2, 7.6, 112, s * 3.6);
          F.side(M.mint, s * 7.6, 106.2, 112, -3.6, 3.6);
          for (let u = -7.6; u < 7.7; u += 1.9) F.box(u, 109.3, s * 3.65, 0.15, 5.4, 0.1, BLUE);
          for (let y of [107.2, 109.6, 111.9]) F.box(0, y, s * 3.65, 15.2, 0.15, 0.1, BLUE);
          for (let u = -6.6; u < 7; u += 1.9)
            if (Math.abs(u) > 1) F.kit('pane', u, 110.7, s * 3.68, 1.1, 1.5, 0xffffff, s > 0 ? 0 : PI);
        }
        F.box(0, 108.3, 3.7, 1.7, 2.3, 0.1, 0x2b3a3a);
        F.wall(label('Frauenbad', '#1f4f8f', '#ffffff'), -1.4, 109.75, 1.4, 110.35, 3.8, 99);
        F.quad(
          label('Frauenbad', '#1f4f8f', '#ffffff'),
          [-1.4, 109.75, 3.82],
          [1.4, 109.75, 3.82],
          [1.4, 110.35, 3.82],
          [-1.4, 110.35, 3.82],
        );
      }
      let b = { f: 106.6, e: 110, top: 111.3, lv, frame: BLUE, post: 0xe4e2cd, land: true, board: M.mint };
      bad({
        ...b,
        x: 1071.5,
        z: 224.4,
        n: [-0.26, -0.966],
        L: 12.2,
        W: 5.7,
        curt: [0, 2.2],
        ends: [1, 1],
        tief: 1.9,
      });
      bad({
        ...b,
        x: 1089,
        z: 229.8,
        n: [0.797, -0.604],
        L: 12.4,
        W: 5.3,
        curt: [2.2, 0],
        ends: [1, 1],
        tief: 1.9,
      });
      bad({
        ...b,
        x: 1081.2,
        z: 224.2,
        n: [0.321, -0.947],
        L: 7.6,
        W: 7.4,
        e: 111,
        ends: [0, 0],
        tief: 2.6,
        top: 112.7,
      });
      boardwalk(t, [1083.5, 220], [1086.4, 210.6], 106.6, 1.8);
    }

    // Stege, die als Weg im Wasser eingetragen sind, und die Sitzstufen am Südhang des Mannenweiers
    function walks(t, lv) {
      for (let [, kind, bridge, , p] of t.roads) {
        if (kind != 'footway' && kind != 'steps') continue;
        let q = [];
        for (let i = 0; i < p.length; i += 2) q.push([t.cx + p[i] / 100, t.cz + p[i + 1] / 100]);
        for (let i = 1; i < q.length; i++) {
          let a = q[i - 1],
            b = q[i],
            mx = (a[0] + b[0]) / 2,
            mz = (a[1] + b[1]) / 2,
            l = hypot(a[0] - b[0], a[1] - b[1]);
          if (l < 4 || Math.abs(mx - t.cx) > 100 || Math.abs(mz - t.cz) > 100) continue;
          let w = (t.water || []).find((w) => Math.abs(w.level - lv) < 1 && waterInside(w, mx, mz, 1));
          if (w) boardwalk(t, a, b, w.level + 0.42, mx < 680 ? 2.4 : 1.3, { blocks: mx < 680 });
          else if (
            mx > 655 &&
            mx < 735 &&
            mz > 395 &&
            mz < 447 &&
            Math.abs((b[1] - a[1]) / (b[0] - a[0]) + 0.62) < 0.35
          ) {
            let n = Math.ceil(l / 3);
            for (let k = 0; k < n; k++) {
              let P = (f) => {
                let X = a[0] + (b[0] - a[0]) * f - 0.75,
                  Z = a[1] + (b[1] - a[1]) * f - 1;
                return [X, ground0(X, Z) + 0.18, Z];
              };
              beam(P(k / n), P((k + 1) / n), 0.5, 0.42, k % 2 ? 0x857b69 : 0x8f8674);
            }
          }
        }
      }
    }
    // Zusätzlicher Wald am Hang hinter der Bergstation und in der Schlucht; Büsche statt hoher Bäume vor dem Wasserfall
    const plant = (t, x, z, h, w) => {
      if (Math.abs(x - t.cx) < 99 && Math.abs(z - t.cz) < 99) {
        t.trees.push([(x - t.cx) * 100, (z - t.cz) * 100, h * 100, w * 100]);
        t.trunks.push([x, z, (0.16 + h * 0.017) * 0.8]);
      }
    };
    tileHooks.unshift((t, phase) => {
      if (phase) return;
      let r = dice(t.i * 19 + t.j * 3 + 11);
      if (t.key == '2,4')
        for (let i = 0; i < 26; i++) plant(t, 170 + r() * 46, 512 + r() * 25, 11 + r() * 7, 2.8 + r() * 1.6);
      if (t.key == '1,3' || t.key == '2,3')
        t.trees.forEach((q, i) => {
          let x = t.cx + q[0] / 100,
            z = t.cz + q[1] / 100;
          if (x > 43 && x < 82 && z > 274 && z < 312) {
            q[2] *= 0.42;
            q[3] *= 0.5;
          }
        });
    });
    // Saftige Liegewiesen mit leichten Flecken und Mähspuren statt einer einzigen Grünfläche
    const PARK = [
      [640, 430, 190],
      [820, 310, 150],
      [1040, 265, 130],
    ];
    paintHooks.push((t, g, phase) => {
      if (phase || !PARK.some(([X, Z, r]) => hypot(X - t.cx, Z - t.cz) < r + 140)) return;
      let r = dice(t.i * 77 + t.j * 13),
        near = (x, z) => PARK.some(([X, Z, q]) => hypot(X - t.cx - x, Z - t.cz - z) < q);
      g.save();
      g.beginPath();
      for (let [kind, rings] of t.areas)
        if (kind == 'grass' || kind == 'garden')
          for (let q of rings) {
            for (let i = 0; i < q.length; i += 2) g.lineTo(q[i] / 100, q[i + 1] / 100);
            g.closePath();
          }
      g.clip('evenodd');
      g.fillStyle = '#6f9c3f55';
      g.fillRect(-100, -100, 200, 200);
      for (let i = 0; i < 260; i++) {
        let x = r() * 200 - 100,
          z = r() * 200 - 100;
        if (!near(x, z)) continue;
        let q = 3 + r() * 11,
          c = ['#4f7a2c', '#8fb04f', '#5f8f38', '#a3a95a'][Math.floor(r() * 4)],
          l = g.createRadialGradient(x, z, 0, x, z, q);
        l.addColorStop(0, c + '55');
        l.addColorStop(1, c + '00');
        g.fillStyle = l;
        g.fillRect(x - q, z - q, 2 * q, 2 * q);
      }
      g.restore();
    });

    for (let key of Object.keys(SPOTS))
      landmark(key, (t, g) => {
        let done = [];
        for (let [x, z, j] of SPOTS[key]) {
          let b = bathing(t, x, z, { jetty: j });
          if (b) done.push([b.S.x, b.S.z]);
        }
        if (key == '4,4') {
          westBath(t);
          walks(t, 101);
          // Feld für Wasserball: Leinen mit Schwimmern und zwei Tore
          let F = place(560, 455, 0.42);
          for (let s of [-1, 1]) {
            F.box(0, 101.05, s * 6, 24, 0.09, 0.09, 0xd23b32);
            F.box(s * 12, 101.05, 0, 0.09, 0.09, 12, 0xd23b32);
            for (let u = -10; u < 12; u += 4) F.box(u, 101.07, s * 6, 1.4, 0.12, 0.12, 0xf0f0ea);
            for (let w of [-1.5, 1.5]) F.box(s * 11.6, 101.5, w, 0.08, 1, 0.08, 0xf0f0ea);
            F.box(s * 11.6, 102, 0, 0.08, 0.08, 3.1, 0xf0f0ea);
          }
        }
        if (key == '5,3') {
          eastBath(t);
          walks(t, 101);
          storeHouse(t);
          milkHouse(t);
        }
        if (key == '5,4') walks(t, 101);
        if (key == '7,3') womenBath(t);
        // Schilf nur an den natürlichen Ufern von Buebenweier und Frauenweier
        for (let w of t.water || []) if (w.level > 103) reeds(t, w, 9, done);
      });

    // ---- St. Georgen: Häuser um die Kirche eingekleidet (Schindel, Fachwerk, Läden), Kirchplatz mit Brunnen und Haltestelle
    const VILLAGE = { x: 404, z: 930, r: 95 };
    const STYLES = [
      { shingle: true, wall: 0xa88660, roof: 0xb8705a, shutter: 0x3f5b49 },
      { shingle: true, wall: 0x8e8f88, roof: 0x9a8a80, shutter: 0x9a3b30 },
      { kind: 'timber', beam: 0x5b3a2a, wall: 0xf1ece0, roof: 0xd08a66, shutter: 0x4c6a50 },
      { kind: 'timber', beam: 0x8d3a30, wall: 0xeee6d2, roof: 0xc97c5c, shutter: 0x3f5b49 },
      { wall: 0xeadfc2, roof: 0xd49570, shutter: 0x3f5b49 },
      { wall: 0xe0c79a, roof: 0xc08a70, shutter: 0x6d2f2a },
      { shingle: true, wall: 0xb59a72, roof: 0xb8705a, shutter: 0x4c6070 },
    ];
    tileHooks.push((t, phase) => {
      if (phase != 0 || !['3,6', '4,6', '3,5', '3,7', '4,5'].includes(t.key)) return;
      for (let h of t.houses) {
        if (h.s != 'town' && h.s != 'villa' && h.s != 'farm') continue;
        if (QUARTER_HOUSES[h.id]) continue;
        let f = h.f[0],
          X = t.cx + f[0] / 100,
          Z = t.cz + f[1] / 100;
        if (hypot(X - VILLAGE.x, Z - VILLAGE.z) > VILLAGE.r) continue;
        let r = dice(+h.id + 7),
          st = STYLES[Math.floor(r() * STYLES.length)];
        QUARTER_HOUSES[h.id] = { ...st, floors: h.s == 'villa' ? 2 : 3 };
      }
    });
    // Pflaster aus kleinen Feldern, folgt dem Gelände
    const paver = mat(
      tex(128, 128, (g, f) => {
        f(0, 0, 128, 128, '#b4ad9f');
        for (let y = 0; y < 8; y++)
          for (let x = -1; x < 9; x++) {
            let v = (150 + rand() * 40) | 0;
            f(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 14, `rgb(${v},${v - 5},${v - 14})`);
          }
        grain(g, 14);
      }),
    );
    function pave(x0, z0, x1, z1, nx = 6, nz = 4) {
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          let a = x0 + ((x1 - x0) * i) / nx,
            b = x0 + ((x1 - x0) * (i + 1)) / nx,
            c = z0 + ((z1 - z0) * j) / nz,
            d = z0 + ((z1 - z0) * (j + 1)) / nz,
            Y = (x, z) => ground0(x, z) + 0.05;
          quad(
            paver,
            [a, Y(a, c), c],
            [b, Y(b, c), c],
            [b, Y(b, d), d],
            [a, Y(a, d), d],
            (b - a) / 2,
            (d - c) / 2,
          );
        }
    }
    function fountain(x, z) {
      let y = ground0(x, z);
      box(x, 0.35, z, 4.2, 0.7, 4.2, 0xb9b2a2, 0, slat);
      box(x, 0.75, z, 3.7, 0.2, 3.7, 0x5d9bb4, 0, slat);
      box(x, 1.1, z, 0.7, 1.6, 0.7, 0xcfc7b4, 0, slat);
      box(x, 1.9, z, 1.7, 0.22, 1.7, 0xcfc7b4, 0, slat);
      box(x, 2.05, z, 1.4, 0.1, 1.4, 0x5d9bb4, 0, slat);
      box(x, 2.5, z, 0.2, 0.9, 0.2, 0x5d9bb4, 0, slat);
      box(x, 3.0, z, 0.5, 0.5, 0.5, 0xcfc7b4, 0, ball);
      collisions.push([x, z, 2.2]);
    }
    function busStop(x, z, r) {
      let F = fr(x, z, r),
        y = ground0(x, z);
      part(F, r, 0, y + 0.08, 0, 4, 0.16, 1.7, 0x8d897f);
      for (let s of [-1, 1]) part(F, r, s * 1.9, y + 1.3, -0.7, 0.1, 2.5, 0.1, 0x3a3d3f);
      part(F, r, 0, y + 2.6, 0, 4.3, 0.12, 2, 0x3a6b5a);
      part(F, r, 0, y + 1.3, -0.78, 3.9, 2.3, 0.05, 0xd7e4e6);
      part(F, r, 0, y + 0.5, -0.4, 2.2, 0.07, 0.5, 0x7b5b3d);
      let [X, Z] = F(2.6, 0.5);
      box(X, 1.5, Z, 0.08, 3, 0.08, 0x555a5c, 0, slat);
      box(X, 3.1, Z, 0.7, 0.7, 0.06, 0xf2c21b, r, slat);
      collisions.push([F(2.6, 0.5)[0], F(2.6, 0.5)[1], 0.2]);
    }
    // Herz-Jesu-Kirche: vermessene Form in graubraunem Rauputz, dunkles Ziegeldach, kupferner Spitzhelm mit Eckzwickeln, Rundfenster, Vorhalle und Freitreppe
    QUARTER_HOUSES['308124544'] = { hide: true };
    const darkGlass = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#1b2a33');
          for (let i = 0; i < 420; i++) {
            g.strokeStyle = ['#6f8f9c55', '#35525f88', '#9fb6bb44', '#0c1519aa'][i % 4];
            g.lineWidth = 1.5;
            let X = rand() * 256,
              Y = rand() * 256;
            g.beginPath();
            g.moveTo(X, Y);
            g.lineTo(X + rand() * 22 - 11, Y + rand() * 22 - 11);
            g.stroke();
          }
          g.strokeStyle = '#0d1215';
          g.lineWidth = 6;
          for (let i = 1; i < 6; i++) {
            f(i * 43 - 2, 0, 4.5, 256, '#11181b');
            f(0, i * 43 - 2, 256, 4.5, '#11181b');
          }
        }),
      ),
      dialMat = mat(
        tex(256, 256, (g, f) => {
          g.translate(128, 128);
          g.fillStyle = '#4a4a33';
          g.beginPath();
          g.arc(0, 0, 127, 0, 7);
          g.fill();
          g.strokeStyle = '#b59a4e';
          g.lineWidth = 5;
          for (let r of [122, 78]) {
            g.beginPath();
            g.arc(0, 0, r, 0, 7);
            g.stroke();
          }
          g.fillStyle = '#d3b65e';
          for (let i = 0; i < 12; i++) {
            g.rotate(PI / 6);
            for (let k = -(i % 3); k <= i % 3; k++) g.fillRect(k * 8 - 2.5, -117, 5, 34);
          }
          g.rotate(0.85);
          g.fillRect(-4, -108, 8, 120);
          g.rotate(3);
          g.fillRect(-5, -72, 10, 84);
        }),
      ),
      louver = mat(
        tex(64, 128, (g, f) => {
          f(0, 0, 64, 128, '#14130f');
          for (let y = 0; y < 128; y += 9) {
            f(0, y, 64, 4.5, '#4a4438');
            f(0, y + 4.5, 64, 1.5, '#23201a');
          }
        }),
      ),
      rubble = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#48443c');
          for (let y = 0; y < 11; y++)
            for (let x = -18; x < 256;) {
              let w = 26 + rand() * 38,
                v = (118 + rand() * 56) | 0;
              f(x, y * 23.3 + 1.5, w - 2.5, 20.5, `rgb(${v},${v - 5},${v - 16})`);
              x += w;
            }
          grain(g, 34);
        }),
      ),
      stained = mat(
        tex(512, 128, (g, f) => {
          f(0, 0, 512, 128, '#b3ab9f');
          for (let i = 0; i < 70; i++)
            f(rand() * 512, 0, 4 + rand() * 22, 20 + rand() * 90, rand() < 0.6 ? '#3f423838' : '#d5cfc322');
          f(0, 104, 512, 24, '#4b4f4133');
          grain(g, 34);
        }),
      );
    KIT.schall = [KIT.arch[0], louver];
    function church(t) {
      const WALL = 0xaba096,
        STONE2 = 0x8f8a80,
        DARKW = 0x3b322d;
      measuredShape(
        t,
        '308124544',
        (p, v, roof) =>
          roof
            ? Math.min(...p.map((q) => q[1])) > 113.9
              ? null
              : M.tileDark
            : Math.abs(v[1]) > 0.5
              ? null
              : M.rough,
        2.4,
        (p) => {
          for (let q of p) if (q[1] > 114.2) q[1] = 114.2;
        },
      );
      let R0 = -1.467,
        F = place(392.36, 914.2, R0),
        y0 = 91.75;
      // Dachränder über der Giebelwand
      for (let w of [0.12]) {
        F.beam([-7.95, 102.72, w], [0, 107.62, w], 0.22, 0.34, DARKW);
        F.beam([8.25, 102.72, w], [0, 107.62, w], 0.22, 0.34, DARKW);
      }
      // Rundfenster 3 m mit schmalem Rahmen
      let disc = (r, w, m, col) => {
        let g = new T.CircleGeometry(r, 40),
          o = mesh(g, m, ...F.W(-0.3, 100.35, w), t.handGroup);
        o.rotation.y = R0;
        o.castShadow = false;
      };
      disc(1.72, 0.05, mat(null, 0xbab0a0));
      disc(1.52, 0.08, darkGlass);
      F.box(-0.3, 98.62, 0.1, 1.2, 0.1, 0.2, 0x6b6257);
      // Strebepfeiler an den Ecken mit dunklen Abdeckungen
      for (let [u, x] of [
        [-7.55, 1],
        [7.75, -1],
      ]) {
        F.box(u, 95.6, 0.45, 1.15, 9.6, 0.9, WALL);
        F.box(u + x * -0.1, 92.8, 0.7, 1.5, 4, 1.1, WALL);
        F.box(u, 100.45, 0.5, 1.4, 0.16, 1.2, DARKW);
        F.box(u + x * -0.1, 94.9, 0.75, 1.7, 0.14, 1.4, DARKW);
      }
      // Kleine Rundbogenfenster: je zwei aussen, je drei in der Vorhalle
      for (let u of [-6.35, -5.65, 5.35, 6.05]) F.kit('arch', u, 93.9, 0.06, 0.46, 0.72, 0x20262a);
      for (let u of [-5.95, 5.75]) F.box(u, 93.15, 0.1, 1.5, 0.1, 0.18, STONE2);
      for (let s of [-1, 1])
        for (let k of [-1, 0, 1])
          F.kit('arch', -0.4 + s * 2.85 + k * 0.68, 93.95, 0.06, 0.46, 0.78, 0x20262a);
      for (let s of [-1, 1]) {
        F.box(-0.4 + s * 2.85, 93.12, 0.1, 2.3, 0.1, 0.2, STONE2);
        F.box(-0.4 + s * 2.5, 92.55, 0.05, 0.7, 0.75, 0.08, 0x6d675c);
        F.box(-0.4 + s * 3.1, 92.2, 0.5, 2, 0.07, 0.5, 0x3f6a4a);
        F.box(-0.4 + s * 3.1, 92.5, 0.28, 2, 0.4, 0.05, 0x3f6a4a);
      }
      // Portal: dunkle Doppeltür in tiefer Nische
      F.box(-0.4, 93.4, 0.06, 3, 3.3, 0.1, 0x2a211b);
      for (let k = 0; k < 5; k++) {
        F.box(-1.4 + k * 0.5, 93.35, 0.13, 0.42, 3, 0.06, k % 2 ? 0x4a3a2e : 0x3c2f26);
        for (let y of [92.5, 93.6, 94.5]) F.box(-1.4 + k * 0.5, y, 0.17, 0.28, 0.7, 0.02, 0x554335);
      }
      F.box(-0.75, 93.6, 0.2, 0.34, 0.24, 0.02, 0xd8b04a);
      // Vorhalle: Boden, zwei kannelierte Säulen, zwei Eckpfeiler, Gebälk, Ziegeldach mit Walm
      F.box(-0.4, y0 - 0.5, 1.9, 10.6, 1, 3.9, 0xa39d90);
      for (let u of [-5.15, 4.35]) {
        F.box(u, 93.65, 3.05, 0.72, 3.8, 0.72, 0x9a958b);
        F.box(u, 95.5, 3.05, 0.84, 0.18, 0.84, 0x8a857b);
        F.box(u, 93.65, 0.2, 0.6, 3.8, 0.4, 0x9a958b);
      }
      for (let u of [-2.05, 1.25]) {
        let p = F.W(u, 0, 3.05),
          g = ground0(p[0], p[2]);
        box(p[0], 93.6 - g, p[2], 0.66, 3.7, 0.66, 0x9d988e, 0, slat);
        box(p[0], 95.3 - g, p[2], 0.84, 0.34, 0.84, 0x9d988e, 0, slat);
        box(p[0], 91.88 - g, p[2], 0.86, 0.22, 0.86, 0x8f8a80, 0, slat);
        F.box(u, 95.52, 3.05, 0.86, 0.14, 0.86, 0x8a857b);
        for (let i = 0; i < 8; i++) {
          let a = (i * PI) / 4,
            q = F.W(u + 0.33 * cos(a), 0, 3.05 + 0.33 * sin(a));
          box(q[0], 93.6 - ground0(q[0], q[2]), q[2], 0.07, 3.3, 0.07, 0x8b867c);
        }
      }
      F.box(-0.4, 95.8, 3.05, 10.4, 0.45, 0.75, 0x918a7e);
      for (let u of [-5.2, 4.4]) F.box(u, 95.8, 1.6, 0.6, 0.45, 3.1, 0x918a7e);
      F.quad(M.cream, [-5.5, 95.95, 0], [4.7, 95.95, 0], [4.7, 95.95, 3.4], [-5.5, 95.95, 3.4], 5, 1.6);
      {
        let a = -5.95,
          b = 5.15,
          e = 96.05,
          h = 97.95,
          w = 3.75;
        F.quad(M.tileDark, [a, e, w], [b, e, w], [b - 0.95, h, 0.02], [a + 0.95, h, 0.02], 4.6, 1.8);
        F.tri(M.tileDark, [a, e, 0], [a, e, w], [a + 0.95, h, 0.02], [0, 0, 1.6, 0, 0.8, 1]);
        F.tri(M.tileDark, [b, e, w], [b, e, 0], [b - 0.95, h, 0.02], [0, 0, 1.6, 0, 0.8, 1]);
        F.box((a + b) / 2, e - 0.03, w + 0.02, b - a, 0.13, 0.13, 0x4f4a44);
        for (let u of [a + 0.2, b - 0.2]) F.box(u, 93.9, w - 0.2, 0.09, 4.2, 0.09, 0x4a4540);
      }
      // Freitreppe zwischen Bruchsteinpfeilern mit Steinkugeln, Stützmauern entlang der Strasse
      for (let i = 0; i < 6; i++)
        F.box(
          -0.4,
          y0 - 0.16 - i * 0.155,
          3.95 + i * 0.33,
          7.9 + i * 0.18,
          0.2,
          0.44,
          i % 2 ? 0xa9a396 : 0xb1ab9e,
        );
      F.box(-0.4, 90.6, 4.9, 8, 0.6, 2.2, 0x8f897c);
      for (let u of [-4.95, 4.15]) {
        F.wall(rubble, u - 0.55, 90.3, u + 0.55, 93, 4.75, 1.4);
        F.wall(rubble, u - 0.55, 90.3, u + 0.55, 93, 3.65, 1.4);
        for (let s of [-0.55, 0.55]) F.side(rubble, u + s, 90.3, 93, 3.65, 4.75, 1.4);
        F.box(u, 93.06, 4.2, 1.3, 0.14, 1.3, 0x8d8779);
        let p = F.W(u, 0, 4.2);
        box(p[0], 93.38 - ground0(p[0], p[2]), p[2], 0.42, 0.56, 0.42, 0x8a8578, 0, ball);
        F.box(u + Math.sign(u) * 0.25, 91.3, 5.35, 0.5, 2.1, 1.3, 0xbdb7ab);
      }
      let wall = (pts, top) => {
        for (let i = 1; i < pts.length; i++) {
          let [a, b] = pts[i - 1],
            [c, d] = pts[i],
            l = hypot(c - a, d - b),
            n = Math.ceil(l / 4);
          for (let k = 0; k < n; k++) {
            let X = a + ((c - a) * k) / n,
              Z = b + ((d - b) * k) / n,
              U = a + ((c - a) * (k + 1)) / n,
              V = b + ((d - b) * (k + 1)) / n,
              g = Math.min(ground0(X, Z), ground0(U, V)) - 0.9,
              nx = ((d - b) / l) * 0.16,
              nz = (-(c - a) / l) * 0.16;
            for (let s of [-1, 1])
              quad(
                stained,
                [X + nx * s, g, Z + nz * s],
                [U + nx * s, g, V + nz * s],
                [U + nx * s, top, V + nz * s],
                [X + nx * s, top, Z + nz * s],
                (U - X || V - Z) / 8 || 0.5,
                1,
              );
            beam([X, top + 0.05, Z], [U, top + 0.05, V], 0.11, 0.46, 0x8f897c);
          }
          solid(t, [
            [a - 0.2, b - 0.2],
            [a + 0.2, b + 0.2],
            [c + 0.2, d + 0.2],
            [c - 0.2, d - 0.2],
          ]);
        }
      };
      wall(
        [
          [387.35, 908.9],
          [388.2, 902.2],
          [391, 898.8],
          [396, 897.1],
          [404.6, 896.2],
        ],
        92.15,
      );
      wall(
        [
          [388.15, 918.8],
          [389.3, 926.5],
          [391.4, 934.5],
        ],
        92.25,
      );
      F.box(-6.3, 91.6, 5.66, 1.1, 0.8, 0.06, 0xd9dcd8);
      F.box(-6.5, 91.7, 5.7, 0.3, 0.3, 0.03, 0xd9772e);
      F.box(5.9, 91.6, 5.66, 0.6, 0.75, 0.06, 0xdfe2de);
      {
        let u = 12.5;
        F.box(u, 92.2, 5.9, 0.07, 3.2, 0.07, 0xc9cccc);
        F.box(u + 0.05, 93.2, 5.95, 0.34, 0.9, 0.05, 0x2b62a8);
      }
      F.wall(label('St. Georgen-Strasse', '#22314f', '#ffffff'), 6.9, 91.85, 8, 92.05, 5.56, 99);
      // Turm: Zifferblätter, je zwei Schallöffnungen, Gesims
      for (let k = 0; k < 4; k++) {
        let r = R0 + (k * PI) / 2,
          A = place(399.15 + 3.64 * sin(r), 925.1 + 3.64 * cos(r), r),
          o = mesh(new T.CircleGeometry(1.28, 36), dialMat, ...A.W(0, 112.35, 0.2), t.handGroup);
        o.rotation.y = r;
        o.castShadow = false;
        for (let s of [-1, 1]) {
          A.kit('schall', s * 1.32, 108.75, 0.16, 1.75, 2.02);
          A.kit('ring', s * 1.32, 108.75, 0.1, 1.62, 1.95, 0xa3917f, 0, 0.6);
        }
        A.box(0, 106.75, 0.14, 4.7, 0.14, 0.34, 0x5a5046);
        A.box(0, 108.4, 0.1, 0.62, 3.2, 0.1, 0xb5ab9d);
        A.box(0, 114.16, 0.16, 7.95, 0.2, 0.5, 0x4a3f36);
        if (k != 2) for (let y of [96, 101]) A.box(0, y, 0.02, 0.5, 1.1, 0.06, 0x23282b);
      }
      // Helm: Nadel übers Eck, ihre Kanten treffen die Seitenmitten; vier Zwickel laufen zu den Turmecken aus
      {
        let c = place(399.15, 925.1, R0),
          h = 3.98,
          yb = 114.3,
          top = 137.2,
          q = 0.2,
          ap = [0, top, 0],
          mid = [
            [0, h],
            [h, 0],
            [0, -h],
            [-h, 0],
          ],
          cor = [
            [h, h],
            [h, -h],
            [-h, -h],
            [-h, h],
          ];
        for (let i = 0; i < 4; i++) {
          let [a, b] = mid[i],
            [d, e] = mid[(i + 1) % 4],
            [m, n] = cor[i],
            yk = yb + (top - yb) * q,
            k = (1 - q) / 2,
            K = [(a + d) * k, yk, (b + e) * k],
            A = [a, yb + 0.02, b],
            D = [d, yb + 0.02, e],
            E = [m * 1.02, yb, n * 1.02],
            f = [0, 0, 4, 0, 2, 12];
          // Nadelseite, unten durch den Zwickel verdeckt; leicht geschweifter Fuss
          c.tri(M.copper, A, D, ap, f);
          let s = (p, v) => p.map((w, j) => w + (v[j] - w) * 0.42),
            B = s(E, K);
          B[1] -= 0.42;
          c.tri(M.copper, A, E, B, [0, 0, 3, 0, 2, 1.4]);
          c.tri(M.copper, A, B, K, [0, 0, 2, 1.4, 1.5, 4]);
          c.tri(M.copper, E, D, B, [0, 0, 3, 0, 1, 1.4]);
          c.tri(M.copper, B, D, K, [1, 1.4, 3, 0, 1.5, 4]);
        }
        let p = c.W(0, 0, 0),
          g = ground0(p[0], p[2]);
        box(p[0], 137.5 - g, p[2], 0.14, 0.9, 0.14, 0x5b4a38);
        box(p[0], 138 - g, p[2], 0.5, 0.5, 0.5, 0xb5803a, 0, ball);
        box(p[0], 139.2 - g, p[2], 0.09, 2.1, 0.09, 0x3b3a36);
        box(p[0], 139.5 - g, p[2], 0.09, 0.09, 1.5, 0x3b3a36, -0.104);
      }
      // Obergaden und Seitenschiff Nord: kleine Rundbogenfenster
      {
        let N = place(406.5, 904.9, R0 - PI / 2);
        for (let i = 0; i < 8; i++) N.kit('arch', -12.6 + i * 3.6, 100.7, 0.12, 0.72, 0.85, 0x28343b);
        let S = place(405, 901.55, R0 - PI / 2);
        for (let i of [-3, -2, -1, 2, 3])
          for (let k of [-0.42, 0.42]) S.kit('arch', i * 3.6 + k, 93.9, 0.1, 0.5, 0.75, 0x28343b);
      }
    }
    const inGroup = (key, fn) =>
      landmark(key, (t, g) => {
        t.handGroup = g;
        fn(t);
      });
    // Asphaltierter Gehweg auf dem Gelände
    const asphalt = mat(
      tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, '#a29e98');
        for (let i = 0; i < 30; i++)
          f(
            rand() * 256,
            rand() * 256,
            10 + rand() * 60,
            6 + rand() * 40,
            rand() < 0.5 ? '#00000012' : '#ffffff12',
          );
        grain(g, 30);
      }),
    );
    function strip(m, p, lift = 0.06, k = 3) {
      for (let i = 1; i < p.length; i++) {
        let [a, b, c, d] = p[i - 1],
          [e, f, g, h] = p[i],
          n = Math.ceil(hypot(e - a, f - b) / 1.5);
        for (let j = 0; j < n; j++) {
          let X = (q) => [a + (e - a) * q, b + (f - b) * q, c + (g - c) * q, d + (h - d) * q],
            A = X(j / n),
            B = X((j + 1) / n),
            l = (x, z) => [x, ground0(x, z) + lift, z],
            mid = (q) => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2],
            M1 = mid(A),
            M2 = mid(B);
          quad(m, l(A[0], A[1]), l(B[0], B[1]), l(...M2), l(...M1), 0.14, 0.14);
          quad(m, l(...M1), l(...M2), l(B[2], B[3]), l(A[2], A[3]), 0.14, 0.14);
        }
      }
    }
    inGroup('3,6', (t) => {
      church(t);
      strip(asphalt, [
        [384.3, 897, 387.3, 897],
        [384.1, 908, 386.7, 908],
        [384.4, 920, 387.2, 920],
        [386.3, 932, 390.6, 932],
      ]);
      for (let i = 0; i < 7; i++)
        strip(
          mat(null, 0xe2b23a),
          [
            [378 + i * 0.95, 919.4, 378.5 + i * 0.95, 919.4],
            [378 + i * 0.95, 922.6, 378.5 + i * 0.95, 922.6],
          ],
          0.05,
        );
      pave(392, 930, 424, 946);
      fountain(404, 936);
      busStop(393.5, 954, -1.35);
      for (let [x, z] of [
        [396, 932],
        [420, 948],
        [393, 941],
      ])
        bench(x, z, atan2(x - 404, z - 936) + PI);
    });

    // ---- Bergstation der Mühleggbahn: Halle mit Betonstützen und Glas, Backsteinflügel links mit Bancomat, rechts der Kiosk, tief gezogene braune Ziegeldächer
    QUARTER_HOUSES['309832509'] = { hide: true };
    QUARTER_HOUSES['309832508'] = {
      wall: 0xf1f0ea,
      roof: 0x77706a,
      shutter: 0xe9e9e4,
      floors: 2,
      kind: 'town',
    };
    const sky2 = new T.MeshStandardMaterial({
        color: 0x2b3338,
        roughness: 0.12,
        transparent: true,
        opacity: 0.5,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      frost = new T.MeshStandardMaterial({ color: 0xa9c6c8, roughness: 0.3, side: T.DoubleSide }),
      dash = Object.assign(
        mat(
          tex(256, 16, (g, f) => {
            g.clearRect(0, 0, 256, 16);
            for (let i = 0; i < 16; i++) f(i * 16, 0, 9, 16, '#f4f4f0');
          }),
        ),
        { transparent: true },
      ),
      kiosk = mat(
        tex(512, 256, (g, f) => {
          f(0, 0, 512, 256, '#3b3d3a');
          for (let y = 0; y < 5; y++) {
            let Y = 20 + y * 44;
            f(0, Y + 32, 512, 4, '#c9c2b0');
            for (let x = 4; x < 508;) {
              let w = 6 + rand() * 12,
                h = 12 + rand() * 19;
              f(
                x,
                Y + 32 - h,
                w,
                h,
                ['#c8563c', '#e2c66a', '#5b8f6a', '#d9d6cb', '#4a6f9c', '#8a5a3c', '#e8e4da', '#b23a55'][
                  (rand() * 8) | 0
                ],
              );
              x += w + 2;
            }
          }
          f(0, 0, 512, 256, '#1a252a66');
          f(0, 120, 150, 136, '#a9cdd088');
          g.strokeStyle = '#fff';
          g.fillStyle = '#fff';
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(150, 70, 26, PI, 0);
          g.quadraticCurveTo(150, 52, 124, 70);
          g.stroke();
          g.strokeRect(390, 60, 44, 50);
          f(398, 68, 28, 14, '#fff');
          g.beginPath();
          g.arc(330, 136, 20, 0, PI);
          g.lineTo(350, 136);
          g.stroke();
          g.font = 'bold 24px Arial';
          g.fillText('GEORG', 376, 148);
          g.font = 'bold 20px Arial';
          g.save();
          g.translate(330, 112);
          g.rotate(-0.8);
          g.fillText('KIOSK', 0, 0);
          g.restore();
          for (let X of [300, 370, 440]) {
            g.beginPath();
            g.moveTo(X, 236);
            g.lineTo(X, 190);
            g.moveTo(X + 12, 236);
            g.lineTo(X + 12, 176);
            g.moveTo(X - 6, 214);
            g.quadraticCurveTo(X + 6, 250, X + 26, 214);
            g.stroke();
          }
          g.beginPath();
          g.arc(110, 160, 18, 0, 7);
          g.stroke();
          g.font = 'bold 26px Arial';
          g.fillText('?', 102, 169);
        }),
      ),
      louverGrey = mat(
        tex(128, 64, (g, f) => {
          for (let i = 0; i < 8; i++) {
            let l = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
            l.addColorStop(0, '#5f666c');
            l.addColorStop(0.25, '#c3c9cd');
            l.addColorStop(0.8, '#aab1b6');
            l.addColorStop(1, '#4b5156');
            f(i * 16, 0, 16, 64, l);
          }
        }),
      );
    inGroup('2,4', (t) => {
      measuredShape(t, '309832509', only(M.tileBrown), 2);
      let F = place(185.1, 556.5, 0.2665),
        y = 77.15,
        CON = 0x8d8c85,
        FRA = 0x3c4347,
        H = 6.84,
        e = 81.12;
      // Sockel, Boden, Innenraum mit Treppe und wartendem Wagen
      F.box(8, y - 0.55, -2.6, 27, 1.1, 7.5, 0x8a8780);
      F.quad(mat(null, 0x77756f), [0, y + 0.02, 0], [H, y + 0.02, 0], [H, y + 0.02, -6], [0, y + 0.02, -6]);
      F.wall(M.rough, 0, y, H, 84.2, -5.6);
      for (let u of [0.05, H - 0.02])
        F.quad(M.brick, [u, y, -5.6], [u, y, 0.05], [u, 81.2, 0.05], [u, 83.7, -5.6], 5.6, 5);
      F.box(2.3, y + 1.9, -5.4, 3.4, 3.8, 0.2, 0x131516);
      F.box(2.3, y + 1.2, -4.9, 2.2, 2, 0.8, 0xd8401f);
      F.box(2.3, y + 1.5, -4.45, 1.9, 1.1, 0.06, 0x26343a);
      F.box(2.3, y + 2.35, -4.9, 2.3, 0.3, 0.9, 0x555b5e);
      for (let i = 0; i < 7; i++) F.box(5.6, y + 0.1 + i * 0.2, -3 - i * 0.3, 1.8, 0.2, 0.32, 0xa5a196);
      for (let i = 0; i < 3; i++) F.box(1.2 + i * 2.2, y + 3.5, -2.4, 1.3, 0.05, 0.16, 0xfff3d0);
      strip(asphalt, [
        [178.5, 557.3, 178.9, 559.4],
        [184.9, 557.2, 185.3, 559.2],
        [192.2, 555.1, 193.4, 558],
        [207, 550.4, 207.9, 556.6],
      ]);
      strip(asphalt, [
        [191.6, 553.6, 192.3, 555.3],
        [207, 549.4, 207.4, 551],
      ]);
      // Vier Betonstützen, Sturz, Riegel
      for (let u of [0.17, 2.33, 4.53, 6.66]) F.box(u, (y + e) / 2 - 0.1, 0.12, 0.32, e - y + 0.2, 0.46, CON);
      F.box(H / 2, e - 0.16, 0, H, 0.3, 0.3, FRA);
      F.box(H / 2, y + 0.06, 0, H, 0.14, 0.14, FRA);
      let yt = y + 2.95;
      F.box(H / 2, yt, 0.04, H, 0.17, 0.16, FRA);
      // Felder: links Festglas und Schiebetür, Mitte Schiebetür, rechts Milchglas
      let bay = (a, b, n, m) => {
        F.wall(m, a, y + 0.1, b, yt - 0.08, 0, 2);
        F.wall(m, a, yt + 0.1, b, e - 0.3, 0, 2);
        for (let i = 0; i <= n; i++)
          F.box(a + ((b - a) * i) / n, (y + yt) / 2, 0.05, i && i < n ? 0.08 : 0.06, yt - y, 0.1, FRA);
      };
      bay(0.33, 2.17, 3, sky2);
      bay(2.49, 4.37, 3, sky2);
      bay(4.69, 6.5, 3, frost);
      for (let [a, b] of [
        [0.36, 2.14],
        [2.52, 4.34],
      ])
        for (let q of [1.28, 2.02])
          F.quad(
            dash,
            [a, y + q, 0.07],
            [b, y + q, 0.07],
            [b, y + q + 0.13, 0.07],
            [a, y + q + 0.13, 0.07],
            1,
            1,
          );
      F.box(0.62, y + 1.9, 0.03, 0.42, 1.3, 0.02, 0x2b6d8f);
      F.box(0.62, y + 2.1, 0.05, 0.34, 0.25, 0.02, 0xe7e4da);
      for (let u of [1.9, 2.85]) F.box(u, y + 1.95, 0.08, 0.24, 0.3, 0.02, 0xf4f4f0);
      F.quad(
        clearLabel('MÜHLEGGBAHN', '#e9ebea', { h: 96, size: 0.86, style: 'normal' }),
        [2.56, yt + 0.11, 0.09],
        [4.32, yt + 0.11, 0.09],
        [4.32, yt + 0.43, 0.09],
        [2.56, yt + 0.43, 0.09],
      );
      F.box(3.45, e - 0.52, 0.1, 0.95, 0.27, 0.1, 0x0d0f0e);
      F.quad(
        label("↓ 3'   ↓ 3'", '#0d0f0e', '#58e05a'),
        [3, e - 0.63, 0.16],
        [3.9, e - 0.63, 0.16],
        [3.9, e - 0.41, 0.16],
        [3, e - 0.41, 0.16],
      );
      F.box(1.55, e - 0.75, -0.2, 0.4, 0.26, 0.3, 0xd9dcd9);
      // Dachrinnen, Schneefänger, Fallrohr
      let edge = (a, b, c, d) => {
        beam(a, b, 0.14, 0.16, 0x6a5a4c);
        let P = (p, q, f, y) => [
          p[0] + (q[0] - p[0]) * f,
          p[1] + (q[1] - p[1]) * f + y,
          p[2] + (q[2] - p[2]) * f,
        ];
        for (let y of [0.1, 0.24]) beam(P(a, c, 0.22, y), P(b, d, 0.22, y), 0.035, 0.035, 0x9aa0a2);
        for (let i = 0; i <= 10; i++) {
          let A = P(a, c, 0.22, 0),
            B = P(b, d, 0.22, 0);
          beam(P(A, B, i / 10, 0), P(A, B, i / 10, 0.26), 0.03, 0.05, 0x9aa0a2);
        }
      };
      edge([185, 81, 557.3], [192.4, 81, 555.4], [183.3, 84.2, 550.7], [190.7, 84.2, 549]);
      edge([179.6, 79.9, 557.3], [184.9, 79.9, 555.9], [178.1, 82.7, 551.7], [183.3, 82.7, 550.5]);
      edge([191.9, 79.95, 554.1], [206.4, 79.9, 550.3], [190.9, 82.7, 548.4], [205, 82.7, 544.6]);
      beam([183.35, 84.12, 550.75], [185.05, 80.95, 557.25], 0.2, 0.08, 0x5d4a3e);
      beam([190.7, 84.12, 549], [192.4, 80.95, 555.35], 0.2, 0.08, 0x5d4a3e);
      beam([178.15, 82.6, 551.8], [179.65, 79.85, 557.25], 0.18, 0.08, 0x5d4a3e);
      F.beam([0.0, 80.85, 0.9], [-0.9, 80.3, -0.3], 0.11, 0.11, 0x6a5a4c);
      F.beam([-0.05, 80.2, -0.3], [-0.05, y, -0.3], 0.1, 0.1, 0x6a5a4c);
      // Linker Flügel: Backstein, Bancomat, Lamellentor, Wegweiser, Treppe zum Dreilindenweg
      let wl = -1.42;
      F.wall(M.brick, -4.95, y - 0.3, 0, 80.25, wl, 1);
      F.quad(
        M.brick,
        [-4.95, y - 0.5, -5.4],
        [-4.95, y - 0.5, wl],
        [-4.95, 80.2, wl],
        [-4.95, 82.2, -5.4],
        4,
        4,
      );
      F.box(-3.2, y + 0.1, wl + 0.02, 3.5, 0.3, 0.06, 0xaaa498);
      F.quad(
        louverGrey,
        [-1.3, y + 0.05, wl + 0.05],
        [-0.02, y + 0.05, wl + 0.05],
        [-0.02, 80.15, wl + 0.05],
        [-1.3, 80.15, wl + 0.05],
        1.2,
        1,
      );
      {
        let u = -2.95;
        F.box(u, y + 1.75, wl + 0.04, 1.02, 1.65, 0.1, 0x3a3f43);
        F.box(u, y + 1.75, wl + 0.1, 0.78, 1.4, 0.06, 0xb8bdc0);
        F.box(u, y + 1.95, wl + 0.14, 0.44, 0.4, 0.04, 0x23333c);
        F.box(u + 0.02, y + 1.5, wl + 0.2, 0.5, 0.1, 0.16, 0x8d9396);
        F.box(u + 0.02, y + 1.3, wl + 0.15, 0.3, 0.14, 0.04, 0x2b2f31);
        F.box(u, y + 2.5, wl + 0.11, 0.98, 0.17, 0.05, 0x1e2528);
        F.box(u, y + 2.95, wl + 0.05, 0.66, 0.5, 0.05, 0xe4e6e3);
        F.box(u - 0.05, y + 2.95, wl + 0.09, 0.22, 0.28, 0.02, 0x23282b);
      }
      for (let i = 0; i < 6; i++)
        F.box(-4.6, y + 2.98 - i * 0.2, wl + 0.05, 0.58 - (i % 3) * 0.05, 0.17, 0.03, 0xf2b21c);
      for (let i = 0; i < 9; i++) {
        let p = F.W(-5.75, 0, 0.2 - i * 0.42);
        F.box(-5.75, y + 0.1 + i * 0.19, 0.2 - i * 0.42, 1.35, 0.16, 0.44, 0x8d8069);
      }
      F.beam([-6.45, y + 0.95, 0.5], [-6.45, y + 2.75, -3.5], 0.1, 0.07, 0x6e3a2c);
      for (let i = 0; i < 4; i++)
        F.box(-6.45, y + 0.55 + i * 0.55, 0.3 - i * 1.15, 0.08, 1.2, 0.08, 0x6e3a2c);
      F.box(-6.95, y + 0.5, 0.35, 0.5, 1, 0.45, 0x58a845);
      // Rechter Flügel: Kioskfront, dahinter Backstein, Tisch mit Hockern
      let wr = -1.34,
        u1 = 7.55,
        u2 = 11.9;
      F.wall(M.brick, H, y - 0.3, 21.7, 80.25, wr, 1);
      F.quad(M.brick, [21.7, y - 0.3, -5.4], [21.7, y - 0.3, wr], [21.7, 80.2, wr], [21.7, 82.2, -5.4], 4, 4);
      F.quad(
        kiosk,
        [u1, y + 0.42, wr + 0.05],
        [u2, y + 0.42, wr + 0.05],
        [u2, 79.75, wr + 0.05],
        [u1, 79.75, wr + 0.05],
      );
      for (let u of [u1, u1 + 1.5, u1 + 2.95, u2]) F.box(u, y + 1.45, wr + 0.08, 0.09, 2.7, 0.1, FRA);
      for (let q of [0.08, 2.68]) F.box((u1 + u2) / 2, y + q, wr + 0.08, u2 - u1, 0.13, 0.12, FRA);
      for (let u of [14.5, 17.6])
        (F.kit('pane', u, y + 1.9, wr + 0.06, 1.6, 1.2),
          F.box(u, y + 1.25, wr + 0.1, 1.8, 0.09, 0.16, 0xa19d92));
      {
        let p = F.W(8.6, 0, 0.2),
          g = ground0(p[0], p[2]);
        box(p[0], 0.72, p[2], 0.8, 0.05, 0.8, 0xc9b48c, 0, slat);
        box(p[0], 0.36, p[2], 0.06, 0.72, 0.06, 0xe6e6e2);
        for (let i = 0; i < 4; i++) {
          let a = i * 1.7 + 0.4,
            q = [p[0] + 0.75 * cos(a), p[2] + 0.75 * sin(a)];
          box(q[0], 0.45, q[1], 0.38, 0.05, 0.38, [0xd99a8a, 0x5b8fc0, 0xd9b48a, 0x6fae7a][i], 0, slat);
          for (let k = 0; k < 3; k++)
            box(q[0] + 0.13 * cos(k * 2.1), 0.22, q[1] + 0.13 * sin(k * 2.1), 0.04, 0.44, 0.04, 0xc9a878);
        }
        collisions.push([p[0], p[2], 0.9]);
      }
      // Antenne auf dem First, Hinterwand gegen den Hang
      beam([190.2, 84.2, 549.2], [190.2, 85.1, 549.2], 0.05, 0.05, 0xb9bdbf);
      beam([189.9, 84.8, 549.25], [190.5, 84.8, 549.1], 0.05, 0.05, 0xb9bdbf);
      for (let i = 0; i < 9; i++) {
        let p = F.W(i * 2.4 - 1, 0, 0);
        collisions.push([p[0], p[2] - 1.2, 0.8]);
      }
    });
  }
}
