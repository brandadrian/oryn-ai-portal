// SANGAL ONE · Talstation der Mühleggbahn («Bangor»), Standseilbahn über die Steinach, Wasserfall und Bach der Mülenenschlucht
import * as T from 'three';
import { game } from '../../core/state.js';
import { SOUTH } from './south.js';
import { QUARTER_HOUSES, landmark, paintHooks } from '../district-build.js';
import { PI, atan2, box, cos, grain, hypot, mat, quad, rand, sin, tex, tri } from '../../core/renderer.js';
import { dice, plasterTex, put } from '../facades.js';
import { collisions } from '../trees.js';
import { ball, leafGeo, slat } from '../../core/parts.js';
import { tileHeight } from '../districts.js';

export function setup() {
  {
    const { place, beam, solid, measuredShape, label, M, boards, flatTiles } = SOUTH;
    QUARTER_HOUSES['309651702'] = { hide: true };
    const RED = 0x94332b,
      DARKRED = 0x6f2822,
      STONE = 0xa09a8e,
      STEEL = 0x8f979b;
    const goldBrick = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#a3937c');
          for (let y = 0; y < 16; y++)
            for (let x = -1; x < 5; x++) {
              let c = [
                [226, 168, 98],
                [219, 155, 84],
                [231, 178, 110],
                [208, 142, 76],
              ][Math.floor(rand() * 4)];
              f(
                x * 64 + (y % 2) * 32 + 1,
                y * 16 + 1,
                62,
                14,
                `rgb(${c.map((v) => (v + rand() * 10 - 5) | 0)})`,
              );
            }
          grain(g, 12);
        }),
      ),
      slateRoof = mat(flatTiles, 0x85807a),
      soffit = mat(boards, 0xc9bfa6),
      ply = mat(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#c9a067');
          for (let i = 0; i < 40; i++)
            f(rand() * 128, 0, 1 + rand() * 2, 128, rand() < 0.5 ? '#a87f4a33' : '#e0bd8433');
          grain(g, 12);
        }),
      ),
      whiteShingle = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#9fa09c');
          for (let y = 0; y < 16; y++)
            for (let x = -1; x < 17; x++) {
              let v = (232 + rand() * 20) | 0;
              f(x * 16 + (y % 2) * 8 + 0.8, y * 16, 14.6, 14.4, `rgb(${v},${v},${v - 3})`);
            }
          grain(g, 8);
        }),
      ),
      plasterWhite = mat(plasterTex(14), 0xd9d8d2),
      setts = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#77736b');
          for (let y = 0; y < 16; y++)
            for (let x = -1; x < 13; x++) {
              let v = (142 + rand() * 40) | 0;
              f(x * 21.3 + (y % 2) * 9 + 1, y * 16 + 1, 19, 14, `rgb(${v},${v - 2},${v - 8})`);
            }
          grain(g, 18);
        }),
      ),
      klinker = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#6b5750');
          for (let y = 0; y < 16; y++)
            for (let x = -1; x < 5; x++) {
              let v = (rand() * 26) | 0;
              f(
                x * 64 + ((y * 23) % 64) + 1,
                y * 16 + 1,
                62.5,
                14.4,
                `rgb(${146 + v},${114 + v},${104 + v})`,
              );
            }
          grain(g, 16);
        }),
      ),
      concrete = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#b9b4a9');
          for (let i = 0; i < 50; i++)
            f(
              rand() * 256,
              rand() * 256,
              3 + rand() * 40,
              2 + rand() * 30,
              rand() < 0.5 ? '#8d887c30' : '#d3cfc430',
            );
          for (let x of [0, 128]) f(x, 0, 2, 256, '#77736877');
          grain(g, 22);
        }),
      ),
      quarry = mat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#5d5a4e');
          for (let y = 0; y < 9; y++)
            for (let x = -20; x < 256;) {
              let w = 34 + rand() * 46,
                v = (124 + rand() * 46) | 0;
              f(x, y * 28.4 + 1.5, w - 2.5, 25.5, `rgb(${v},${v - 4},${v - 16})`);
              x += w;
            }
          for (let i = 0; i < 30; i++)
            f(rand() * 256, rand() * 256, 10 + rand() * 30, 6 + rand() * 16, '#5f7a3c44');
          grain(g, 30);
        }),
      );
    // Wasser: ruhige Becken und weisse Strähnen, die laufen
    const brook = new T.MeshStandardMaterial({
        color: 0x7f8a7c,
        roughness: 0.2,
        side: T.DoubleSide,
        map: tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#c9d0c4');
          for (let i = 0; i < 46; i++)
            f(
              rand() * 128,
              rand() * 128,
              1 + rand() * 3,
              10 + rand() * 34,
              rand() < 0.6 ? '#ffffff66' : '#6f7c6a55',
            );
        }),
      }),
      foam = new T.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.5,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        emissive: 0x7c858c,
        map: tex(128, 256, (g, f) => {
          g.clearRect(0, 0, 128, 256);
          for (let i = 0; i < 170; i++) {
            let X = 64 + (rand() + rand() + rand() - 1.5) * 72;
            f(
              X,
              rand() * 256,
              1.5 + rand() * 6,
              40 + rand() * 130,
              `rgba(${(235 + rand() * 20) | 0},245,250,${0.35 + rand() * 0.5})`,
            );
          }
          for (let i = 0; i < 40; i++) f(20 + rand() * 88, rand() * 256, 2, 30 + rand() * 60, '#9fb4bd66');
        }),
      });
    foam.onBeforeRender = () => {
      let n = performance.now() / 1000;
      foam.map.offset.y = (n * 0.85) % 1;
      brook.map.offset.y = (n * 0.16) % 1;
    };
    const draped = (m, F, u0, u1, w0, w1, lift, k) => {
      for (let u = u0; u < u1; u++)
        for (let w = w0; w < w1; w++) {
          let P = (u, w) => {
            let p = F.W(u, 0, w);
            return [p[0], game.ground(p[0], p[2]) + lift, p[2]];
          };
          let a = u / k,
            b = (u + 1) / k,
            c = w / k,
            d = (w + 1) / k,
            A = P(u, w),
            B = P(u + 1, w),
            C = P(u + 1, w + 1),
            D = P(u, w + 1);
          tri(m, A, B, C, [a, c, b, c, b, d]);
          tri(m, A, C, D, [a, c, b, d, a, d]);
        }
    };

    // ---- Halle «Bangor»: s läuft der langen Seite nach, w hinaus auf den Platz; die Front steht quer dazu
    function valleyHall(t, g) {
      let A = [44.8, 260.5],
        F = place(...A, -0.985),
        G = place(...A, -0.985 - PI / 2),
        L = 9.9,
        B = 3.77,
        y = 6.3,
        rise = 0.52,
        ridge = -1,
        top = 11,
        at = (w) => top - Math.abs(w - ridge) * rise,
        wl = 2.45,
        wr = -4.5,
        s0 = -1.35; // G: u = w, nach vorn = -s
      // Dach mit Wulstfirst, Sparrenuntersicht, roten Windbrettern und Rinne
      F.quad(
        slateRoof,
        [s0, at(wl), wl],
        [L + 0.1, at(wl), wl],
        [L + 0.1, top, ridge],
        [s0, top, ridge],
        5.6,
        1.9,
      );
      F.quad(
        slateRoof,
        [L + 0.1, at(wr), wr],
        [s0, at(wr), wr],
        [s0, top, ridge],
        [L + 0.1, top, ridge],
        5.6,
        1.9,
      );
      F.quad(
        soffit,
        [s0, at(wl) - 0.09, wl],
        [L, at(wl) - 0.09, wl],
        [L, top - 0.09, ridge],
        [s0, top - 0.09, ridge],
        5.6,
        1.9,
      );
      F.quad(
        soffit,
        [L, at(wr) - 0.09, wr],
        [s0, at(wr) - 0.09, wr],
        [s0, top - 0.09, ridge],
        [L, top - 0.09, ridge],
        5.6,
        1.9,
      );
      for (let s = s0 + 0.15; s < L; s += 0.42) F.box(s, top + 0.05, ridge, 0.4, 0.17, 0.3, 0x6d6862);
      for (let [w, d] of [
        [wl, 1],
        [wr, -1],
      ]) {
        F.beam([s0, at(w) - 0.13, w], [s0, top - 0.13, ridge], 0.24, 0.09, 0x9c372e);
        F.beam([s0 - 0.02, at(w) + 0.02, w], [s0 - 0.02, top + 0.02, ridge], 0.06, 0.14, 0x6d6862);
        F.beam(
          [0.05, at(d > 0 ? 0 : -3.7) - 0.2, d > 0 ? 0 : -3.7],
          [0.05, top - 0.2, ridge],
          0.16,
          0.14,
          RED,
        );
      }
      F.box((s0 + L) / 2, at(wl) - 0.06, wl + 0.07, L - s0, 0.13, 0.15, 0x55605a);
      F.beam([L - 0.25, at(wl) - 0.1, wl], [L - 0.25, at(wl) - 0.7, 1.75], 0.09, 0.09, 0x4a4540);
      F.box(L - 0.25, 7.4, 1.75, 0.09, 2.4, 0.09, 0x4a4540);
      // Front: Ständer, Riegel, gelber Backstein, rote Schiebetür halb offen
      {
        let lo = Math.min(at(0), at(-B)) - 0.1,
          uv = (u, h) => [u + B, h - y],
          T3 = (a, b, c) =>
            G.tri(goldBrick, [...a, 0], [...b, 0], [...c, 0], [...uv(...a), ...uv(...b), ...uv(...c)]);
        G.wall(goldBrick, -B, y - 0.1, 0, lo, 0, 1);
        T3([-B, lo], [0, lo], [0, at(0) - 0.1]);
        T3([-B, lo], [0, at(0) - 0.1], [ridge, top - 0.12]);
        T3([-B, lo], [ridge, top - 0.12], [-B, at(-B) - 0.1]);
      }
      G.box(-1.32, y + 1.45, 0.02, 1, 2.9, 0.06, 0x1b1512);
      G.box(-1.32, y + 0.1, -0.9, 1, 0.1, 1.8, 0x8a7a66);
      G.wall(ply, -1.8, y, -0.85, y + 2.9, -2.2, 1);
      G.box(-1.3, y + 1.7, -2.1, 0.62, 0.7, 0.05, 0x15181b);
      G.box(-2.38, y + 1.42, 0.1, 1.12, 2.84, 0.08, RED);
      for (let u of [-2.9, -1.86]) G.box(u, y + 1.42, 0.15, 0.1, 2.84, 0.04, DARKRED);
      for (let q of [0.06, 1.35, 2.15, 2.8]) G.box(-2.38, y + q, 0.15, 1.12, 0.12, 0.04, DARKRED);
      for (let k = -2; k <= 2; k++) G.box(-2.38 + k * 0.18, y + 0.72, 0.145, 0.02, 1.15, 0.02, DARKRED);
      G.kit('pane', -2.38, y + 2.47, 0.16, 0.56, 0.5);
      for (let u of [-B + 0.08, -3.06, -0.76, -0.1])
        G.box(u, (y + at(u)) / 2 - 0.1, 0.06, 0.2, at(u) - y, 0.16, RED);
      for (let [a, b] of [
        [-B, -3.06],
        [-0.76, 0],
      ])
        for (let q of [1.05, 2.15]) G.box((a + b) / 2, y + q, 0.05, b - a, 0.16, 0.12, RED);
      G.box(-B / 2, y + 2.98, 0.07, B, 0.2, 0.18, RED);
      G.box(-B / 2, y + 4.0, 0.07, B - 0.1, 0.16, 0.15, RED);
      G.box(-3.42, y - 0.02, 0.03, 0.7, 0.36, 0.14, STONE);
      G.box(-0.4, y - 0.02, 0.03, 0.75, 0.36, 0.14, STONE);
      // Emailschild, Binder unter dem Vordach, Konsolen
      G.quad(
        label('Bangor', '#1b2a63', '#ffffff', { h: 256, size: 0.72, style: 'normal' }),
        [-2.5, y + 3.2, 0.2],
        [-1.25, y + 3.2, 0.2],
        [-1.25, y + 3.82, 0.2],
        [-2.5, y + 3.82, 0.2],
      );
      G.box(-1.875, y + 3.51, 0.15, 1.29, 0.66, 0.06, 0x141f4a);
      for (let u of [-3.55, -0.15]) {
        G.beam([u, y + 3.05, 0.1], [u, y + 3.95, 1.2], 0.16, 0.14, RED);
        G.box(u, y + 4.05, 0.68, 0.18, 0.18, 1.5, RED);
        G.box(u, y + 4.05, 1.45, 0.24, 0.24, 0.18, RED);
      }
      G.box(-1.85, y + 4.15, 1.3, 4.3, 0.18, 0.16, RED);
      G.box(ridge, (y + 4.2 + top) / 2, 1.3, 0.16, top - y - 4.3, 0.16, RED);
      for (let d of [-1, 1])
        G.beam([ridge + d * 1.5, y + 4.2, 1.3], [ridge + d * 0.1, top - 0.3, 1.3], 0.14, 0.12, RED);
      G.box(wl - 0.75, at(wl) + 0.02, 0.68, 1.3, 0.18, 1.3, RED);
      // Lange Seite: Steinsockel, unten Backsteinfelder, oben Andreaskreuze und Holzplatten im Wechsel
      let yr = y + 0.95,
        yt = y + 2.75,
        e = y + 3.9;
      F.wall(goldBrick, 0, y - 0.2, L, e + 0.2, 0, 1);
      F.box(L / 2, y + 0.02, 0.03, L, 0.42, 0.16, STONE);
      F.box(L / 2, y + 0.28, 0.06, L, 0.14, 0.13, RED);
      F.box(L / 2, yr, 0.06, L, 0.15, 0.13, RED);
      F.box(L / 2, yt, 0.06, L, 0.17, 0.13, RED);
      F.box(L / 2, (yt + e) / 2 + 0.1, 0.03, L, e - yt - 0.1, 0.05, 0x7c3a2e);
      for (let b = 0; b < 3; b++) {
        let a = (b * L) / 3,
          x = a + 0.95,
          d = (L / 3 - 0.95) / 2;
        F.box(a + 0.06, (y + e) / 2, 0.07, 0.17, e - y, 0.14, RED);
        for (let u of [x, x + d])
          F.box(u, (y + 0.3 + yt) / 2, 0.07, 0.12, yt - y - 0.3, 0.12, b || u > x ? DARKRED : RED);
        F.beam([a + 0.14, yr + 0.05, 0.07], [x - 0.05, yt - 0.05, 0.07], 0.1, 0.08, b ? 0x5a2a24 : RED);
        F.beam([a + 0.14, yt - 0.05, 0.075], [x - 0.05, yr + 0.05, 0.075], 0.1, 0.08, b ? 0x5a2a24 : RED);
        F.box(a + 0.5, yr - 0.33, 0.05, 0.1, 0.62, 0.1, RED);
        for (let k = 0; k < 2; k++) {
          F.wall(ply, x + 0.07 + k * d, yr + 0.07, x + d - 0.05 + k * d, yt - 0.08, 0.07, 1.4);
          F.box(x + (k + 0.5) * d, yr - 0.33, 0.05, 0.09, 0.62, 0.1, RED);
        }
      }
      F.box(L - 0.07, (y + e) / 2, 0.07, 0.17, e - y, 0.14, RED);
      // Vordach: vier Pfosten auf Steinfüssen mit geschwungenen Bügen, Längsbalken, Zangen zur Wand
      let wp = 1.95,
        yb = at(wp) - 0.32;
      F.box(L / 2 + 0.05, yb, wp, L + 1.9, 0.2, 0.18, RED);
      for (let s of [0, 3.15, 6.3, 9.35]) {
        let p = F.W(s, 0, wp),
          gy = game.ground(p[0], p[2]);
        F.box(s, (gy + 0.3 + yb) / 2, wp, 0.2, yb - gy - 0.3, 0.2, RED);
        F.box(s, gy + 0.17, wp, 0.33, 0.36, 0.33, 0xb7b1a5);
        F.box(s, gy + 1.9, wp, 0.25, 0.1, 0.25, RED);
        F.box(s, yb - 0.45, wp, 0.26, 0.12, 0.26, RED);
        for (let d of [-1, 1]) {
          F.beam([s + d * 0.1, yb - 0.62, wp], [s + d * 0.3, yb - 0.22, wp], 0.13, 0.14, RED);
          F.beam([s + d * 0.3, yb - 0.22, wp], [s + d * 0.62, yb - 0.06, wp], 0.12, 0.14, RED);
        }
        F.box(s, yb + 0.02, wp / 2, 0.15, 0.18, wp + 0.2, RED);
        collisions.push([p[0], p[2], 0.18]);
      }
      // Stahlkübel, Abfallrohr, Dolendeckel
      {
        let q = (x, z) => game.ground(x, z);
        box(42.9, 0.55, 256.9, 1.15, 1.15, 1.15, 0x9a9a95, 0, slat);
        box(42.9, 1.11, 256.9, 1.02, 0.06, 1.02, 0x3e3a33, 0, slat);
        collisions.push([42.9, 256.9, 0.6]);
        let p = F.W(-0.5, 0, -0.35);
        box(p[0], 0.55, p[2], 0.34, 1.05, 0.34, 0x8d8f8d, 0, slat);
        box(p[0], 1.1, p[2], 0.36, 0.1, 0.36, 0x4a4c4b, 0, slat);
        p = F.W(-3, 0, -1.2);
        box(p[0], 0.065, p[2], 0.9, 0.03, 0.9, 0x6b5147, 0, slat);
      }
      // Brandmauer mit Treppengiebel aus gelbem Backstein, Decksteine, Eckpfeiler aus Bossenquadern mit Kugelaufsatz
      let sw = L + 0.15,
        W = place(...[F.W(sw, 0, 0)].map((p) => [p[0], p[2]])[0], F.r - PI / 2),
        step = (a, b, h) => {
          W.wall(goldBrick, a, 5.8, b, h, 0, 1);
          W.wall(goldBrick, a, 5.8, b, h, -0.5, 1);
          W.box((a + b) / 2, h + 0.1, -0.25, b - a + 0.22, 0.22, 0.78, 0x8f8b80);
          W.box((a + b) / 2, h - 0.05, -0.25, b - a + 0.08, 0.1, 0.64, 0x7d796f);
        };
      step(-3.45, -0.95, 14);
      step(-5.1, -3.45, 13.15);
      step(-0.95, 0.7, 13.15);
      step(0.7, 1.3, 12.35);
      for (let [u, h] of [
        [-3.45, 14],
        [-0.95, 14],
        [0.7, 13.15],
      ])
        W.side(goldBrick, u, 11, h, -0.5, 0, 1);
      W.box(1.72, 9.1, -0.25, 0.95, 6.8, 0.85, 0xd29b5c);
      for (let i = 0; i < 8; i++)
        W.box(1.72, 6.1 + i * 0.86, -0.22, 1.04, 0.4, 0.96, [0x8d897e, 0x9b978b, 0x85816f][i % 3]);
      W.box(1.72, 12.75, -0.22, 1.02, 0.7, 0.95, 0x8c887d);
      W.box(1.72, 13.16, -0.22, 1.3, 0.16, 1.2, 0x9b978b);
      W.box(1.72, 13.35, -0.22, 0.95, 0.26, 0.9, 0x807c71);
      {
        let p = W.W(1.72, 0, -0.22),
          h = game.ground(p[0], p[2]);
        box(p[0], 13.72 - h, p[2], 0.66, 0.72, 0.66, 0x77736a, 0, ball);
      }
      W.quad(
        label('MÜHLEGGBAHN', '#f4f5f2', '#2d57a8', {
          h: 112,
          size: 0.82,
          style: 'normal',
          border: '#2d57a8',
          font: '"Arial Narrow", Arial, sans-serif',
        }),
        [-3.42, 12.1, 0.05],
        [-0.68, 12.1, 0.05],
        [-0.68, 12.72, 0.05],
        [-3.42, 12.72, 0.05],
      );
      W.box(-0.05, y + 1.35, 0.05, 1.75, 2.7, 0.08, 0x2b3134);
      for (let u of [-0.46, 0.36]) W.kit('pane', u, y + 1.35, 0.11, 0.74, 2.5);
      W.box(-0.05, y + 2.3, 0.12, 1.7, 0.07, 0.05, 0x4b5357);
      // Betonkamin hinter dem First
      {
        let p = F.W(8.7, 0, -3.75);
        box(p[0], 11.9 - game.ground(p[0], p[2]), p[2], 0.62, 5.2, 0.62, 0x9a968a, F.r);
        box(p[0], 14.55 - game.ground(p[0], p[2]), p[2], 0.82, 0.2, 0.82, 0x8a867a, F.r);
        box(p[0], 14.8 - game.ground(p[0], p[2]), p[2], 0.56, 0.4, 0.56, 0x77736a, F.r);
      }
      // Maschinenhaus dahinter nach Vermessung
      let behind = (p) => p.every(([x, , z]) => (x - A[0]) * 0.553 + (z - A[1]) * 0.833 > 9.3);
      measuredShape(
        t,
        '309651702',
        (p, v, roof) =>
          !behind(p)
            ? null
            : roof
              ? slateRoof
              : Math.max(...p.map((q) => (q[0] - A[0]) * 0.553 + (q[2] - A[1]) * 0.833)) < 10.6 &&
                  v[0] * 0.553 + v[2] * 0.833 < -0.8
                ? null
                : goldBrick,
        1.6,
      );
      // Nachbarhaus: weisse Schindeln über verputztem Erdgeschoss, braune Fensterrahmen
      let win = (H, u, yy, w = 0.95, h = 1.5) => {
        H.box(u, yy, 0.46, w + 0.34, h + 0.34, 0.1, 0x5f3d33);
        H.kit('pane', u, yy, 0.53, w, h);
        H.box(u, yy, 0.53, 0.06, h, 0.03, 0xeeeae0);
        H.box(u, yy + h / 2 - 0.16, 0.54, w, 0.32, 0.05, 0x7c8a80);
        H.box(u, yy - h / 2 - 0.16, 0.55, w + 0.5, 0.09, 0.24, 0x553830);
      };
      {
        let H = place(50.97, 256.48, atan2(-0.561, -0.828)),
          b = 3.62;
        H.wall(plasterWhite, -b, 5.9, b, 9, 0.45, 3);
        H.quad(whiteShingle, [-b, 9, 0.45], [b, 9, 0.45], [b, 11.75, 0.45], [-b, 11.75, 0.45], 3.6, 1.4);
        H.tri(whiteShingle, [-b, 11.75, 0.45], [b, 11.75, 0.45], [0, 14.7, 0.45], [0, 0, 3.6, 0, 1.6, 1.5]);
        H.box(0, 9, 0.47, 2 * b, 0.12, 0.12, 0x5b5650);
        for (let u of [-2.2, 0.2, 2.4]) win(H, u, 10.5);
        win(H, -0.35, 12.7, 0.9, 1.2);
        H.box(1.5, 7.3, 0.47, 1.25, 2.5, 0.08, 0x23282a);
        H.kit('pane', 1.5, 7.3, 0.53, 1.05, 2.3);
        H.box(-1.4, 7.6, 0.47, 2.6, 1.9, 0.08, 0x3a3f41);
        H.kit('pane', -1.4, 7.6, 0.53, 2.45, 1.75);
        H.box(1.35, 7.7, 0.55, 0.26, 0.36, 0.02, 0xe7a9ac);
        H.beam([b + 0.1, 11.55, 0.55], [0, 14.85, 0.55], 0.28, 0.1, 0x8a4238);
        H.beam([-b - 0.1, 11.55, 0.55], [0, 14.85, 0.55], 0.28, 0.1, 0x8a4238);
        H.box(b - 0.15, 8.2, 0.55, 0.1, 6.6, 0.1, 0x54463f);
        let K = place(50.25, 261.55, atan2(-0.8, 0.6));
        K.quad(
          whiteShingle,
          [-3.8, 8.6, 0.45],
          [3.8, 8.6, 0.45],
          [3.8, 14.4, 0.45],
          [-3.8, 11.95, 0.45],
          3.8,
          2.3,
        );
        for (let u of [0.4, 2.5]) win(K, u, 12.55, 0.85, 1.35);
      }
      // Platz: graue Pflastersteine entlang der Halle, rotbraune Klinker auf dem Rest, rostige Lamellen vor dem Bach
      draped(setts, F, -6, 10, 0, 3, 0.055, 1.6);
      draped(setts, F, -6, -1, -6, 0, 0.055, 1.6);
      draped(klinker, F, -6, 10, 3, 12, 0.055, 1.7);
      {
        let a = [48.5, 271.2],
          b = [39.5, 277.6],
          l = hypot(b[0] - a[0], b[1] - a[1]),
          r = atan2(-(b[1] - a[1]), b[0] - a[0]);
        for (let i = 0; i < l / 0.19; i++) {
          let f = (i * 0.19) / l,
            X = a[0] + (b[0] - a[0]) * f,
            Z = a[1] + (b[1] - a[1]) * f;
          let lo = Math.min(game.ground(X, Z), 6.3) - 0.1,
            hi = 7.55 + f * -0.25;
          put('part', X, (lo + hi) / 2, Z, r + PI / 2, 0.11, hi - lo, 0.035, i % 3 ? 0x7a4a35 : 0x69402f);
        }
        solid(t, [
          [a[0] - 0.1, a[1] - 0.1],
          [b[0] - 0.1, b[1] - 0.1],
          [b[0] + 0.1, b[1] + 0.1],
          [a[0] + 0.1, a[1] + 0.1],
        ]);
      }
      F.solid(t, 0, L, -B, 0.1);
    }

    // ---- Bahn: Gleis auf schmaler Brücke über dem Bach, grauer Steg mit Staketengeländer, roter Wagen, Tunnelmund im Fels
    function railway(t) {
      let A = [61.1, 8.45, 278.4],
        d = [0.696, 0.718],
        q = [-0.718, 0.696],
        slope = 0.228,
        L = 21,
        pitch = Math.atan(slope),
        c = cos(pitch),
        n = sin(pitch),
        yaw = atan2(-d[1], d[0]);
      // s der Strecke nach, v quer (+ zum Bach), h senkrecht zum Gleis
      let P = (s, v = 0, h = 0) => [
          A[0] + d[0] * (s * c - h * n) + q[0] * v,
          A[1] + s * n + h * c,
          A[2] + d[1] * (s * c - h * n) + q[1] * v,
        ],
        bar = (a, b, h, w, col) => beam(P(...a), P(...b), h, w, col),
        face = (m, a, b, e, f, u = 1, v = 1) => quad(m, P(...a), P(...b), P(...e), P(...f), u, v);
      face(concrete, [-2, 1.35, 0], [L + 1, 1.35, 0], [L + 1, -1.5, 0], [-2, -1.5, 0], 7, 1);
      for (let v of [-1.5, 1.35])
        face(concrete, [-2, v, -0.55], [L + 1, v, -0.55], [L + 1, v, 0], [-2, v, 0], 7, 0.2);
      face(concrete, [-2, -1.5, -0.55], [L + 1, -1.5, -0.55], [L + 1, 1.35, -0.55], [-2, 1.35, -0.55], 7, 1);
      for (let v of [-0.5, 0.5]) {
        bar([-2, v, 0.05], [L + 1, v, 0.05], 0.05, 0.15, 0x6a4a3a);
        bar([-2, v, 0.13], [L + 1, v, 0.13], 0.1, 0.06, 0x7c5644);
      }
      for (let s = -1.5; s < L; s += 0.9)
        for (let v of [-0.5, 0.5]) bar([s - 0.07, v, 0.05], [s + 0.07, v, 0.05], 0.1, 0.34, 0x53504a);
      bar([-2, 0, 0.14], [L + 1, 0, 0.14], 0.035, 0.035, 0x3a3a3a);
      for (let s = 1; s < L; s += 3.5) {
        let p = P(s, 0, 0.1);
        put('part', ...p, yaw, 0.14, 0.16, 0.3, 0x6b6f70);
      }
      // Gitterrostweg am Rand, Geländer mit Staketen
      face(
        mat(null, 0x8b9091),
        [0, 2.15, -0.06],
        [L - 1, 2.15, -0.06],
        [L - 1, 1.35, -0.06],
        [0, 1.35, -0.06],
      );
      bar([0, 2.15, -0.12], [L - 1, 2.15, -0.12], 0.2, 0.07, STEEL);
      for (let h of [0.14, 1.02]) bar([0, 2.12, h], [L - 1, 2.12, h], 0.05, 0.05, STEEL);
      for (let s = 0; s < L - 1; s += 0.16) {
        let a = P(s, 2.12, 0.14);
        put('part', a[0], a[1] + 0.43, a[2], yaw, 0.02, 0.88, 0.02, STEEL);
      }
      for (let s = 0; s < L; s += 2) {
        let a = P(s, 2.12, 0);
        put('part', a[0], a[1] + 0.45, a[2], yaw, 0.07, 1.3, 0.07, STEEL);
      }
      // Widerlager und Pfeiler bis ins Bachbett, Konsolen unter dem Gitterrost
      for (let s of [0.3, 6.5, 12.5]) {
        let p = P(s, 0, -0.5),
          g = Math.min(game.ground(p[0], p[2]), game.ground(P(s, 1.4)[0], P(s, 1.4)[2])) - 0.6;
        put('part', p[0], (p[1] + g) / 2, p[2], yaw, s < 1 ? 1.2 : 0.8, p[1] - g, 2.9, 0xa39e92);
      }
      for (let s = 1; s < L - 1; s += 3) bar([s, 1.3, -0.5], [s + 0.01, 2.1, -0.16], 0.1, 0.1, STEEL);
      // Sockelmauer vor dem Nachbarhaus
      face(concrete, [0, -1.5, 0], [17, -1.5, 0], [17, -1.5, 0.95], [0, -1.5, 0.95], 6, 0.35);
      face(concrete, [0, -1.5, 0.95], [17, -1.5, 0.95], [17, -2.3, 0.95], [0, -2.3, 0.95], 6, 0.35);
      // Tunnelmund: Quadermauer mit Bogen, darüber Fels
      {
        let p = P(L),
          R = yaw - PI / 2,
          T0 = place(p[0], p[2], R),
          y = p[1];
        T0.wall(quarry, -3.6, y - 3, 3.6, y + 5, -0.3, 2.4);
        for (let s of [-1, 1]) T0.side(quarry, s * 3.6, y - 3, y + 5, -3.5, -0.3, 2.4);
        T0.box(0, y + 5.1, -0.6, 7.6, 0.3, 1.1, 0x8f8b7e);
        T0.kit('arch', 0, y + 1.75, -0.1, 2.9, 1.95, 0x0b0c0c);
        for (let i = 0; i < 9; i++) {
          let a = (PI * i) / 8;
          T0.box(
            1.62 * cos(a),
            y + 2.02 + 1.62 * sin(a),
            -0.1,
            0.5,
            0.42,
            0.45,
            i % 2 ? 0xa09a8a : 0x8f8978,
            a - PI / 2,
          );
        }
        for (let s of [-1, 1])
          for (let k = 0; k < 5; k++)
            T0.box(s * 1.62, y - 0.2 + k * 0.46, -0.1, 0.42, 0.42, 0.45, k % 2 ? 0x9c9686 : 0xaaa494);
      }
      // Wagen: roter Rahmen, grosse Fenster mit schräger Oberkante, gewölbtes graues Dach mit Schrift
      {
        let a = 5,
          b = 10.4,
          w = 1.16,
          f = 0.62,
          e = 2.85,
          ORA = 0xe23c1e,
          DK = 0x1f2326;
        for (let v of [-w, w]) {
          bar([a, v, f + 0.28], [b, v, f + 0.28], 0.5, 0.08, ORA);
          face(car.red, [a, v, 2.45], [b, v, 1.95], [b, v, e], [a, v, e]);
          for (let s of [a + 0.07, (a + b) / 2, b - 0.07]) bar([s, v, f], [s, v, e], 0.14, 0.09, ORA);
          face(car.glass, [a, v, f + 0.5], [b, v, f + 0.5], [b, v, 2.02], [a, v, 2.5]);
          bar([a + 0.1, v * 0.97, 1.5], [b - 0.1, v * 0.97, 1.42], 0.05, 0.04, 0xc9cdcd);
          face(
            car.text,
            ...(v > 0
              ? [
                  [b - 1.9, v + 0.05, 2.2],
                  [b - 0.35, v + 0.05, 2.2],
                  [b - 0.35, v + 0.05, 2.62],
                  [b - 1.9, v + 0.05, 2.62],
                ]
              : [
                  [b - 0.35, v - 0.05, 2.2],
                  [b - 1.9, v - 0.05, 2.2],
                  [b - 1.9, v - 0.05, 2.62],
                  [b - 0.35, v - 0.05, 2.62],
                ]),
          );
        }
        face(mat(null, 0x3a3d3e), [a, -w, f], [b, -w, f], [b, w, f], [a, w, f]);
        for (let i = 0; i < 4; i++)
          (bar(
            [a + 0.5 + i * 1.3, -0.9, f + 0.1 + i * 0.0],
            [a + 0.9 + i * 1.3, -0.9, f + 0.1],
            0.35,
            0.3,
            0x6b4a34,
          ),
            bar([a + 0.5 + i * 1.3, 0.9, f + 0.2], [a + 0.9 + i * 1.3, 0.9, f + 0.2], 0.35, 0.3, 0x6b4a34));
        for (let [s, o] of [
          [a, -1],
          [b, 1],
        ]) {
          for (let v of [-w + 0.06, w - 0.06]) bar([s, v, f], [s, v, e], 0.12, 0.14, ORA);
          face(car.red, [s, -w, 2.75], [s, w, 2.75], [s, w, e + 0.05], [s, -w, e + 0.05]);
          face(car.glass, [s, -w, f], [s, w, f], [s, w, 2.75], [s, -w, 2.75]);
          for (let v of [-0.52, 0, 0.52]) bar([s + o * 0.03, v, f], [s + o * 0.03, v, 2.75], 0.05, 0.07, DK);
          for (let h of [1.35, 1.75])
            for (let v = -0.9; v < 1; v += 0.18) {
              let p = P(s + o * 0.06, v, h);
              put('part', ...p, yaw, 0.02, 0.08, 0.09, 0xf0f0ec);
            }
        }
        let N = 8,
          X = (i) => [-w * 1.04 * cos((PI * i) / N), e + 0.52 * sin((PI * i) / N)];
        for (let i = 0; i < N; i++) {
          let [v0, h0] = X(i),
            [v1, h1] = X(i + 1);
          face(
            car.roof,
            [a - 0.12, v0, h0],
            [b + 0.12, v0, h0],
            [b + 0.12, v1, h1],
            [a - 0.12, v1, h1],
            3,
            0.3,
          );
          for (let s of [a, b])
            quad(car.red, P(s, v0, e), P(s, v1, e), P(s, v1, h1 - 0.03), P(s, v0, h0 - 0.03), 1, 1);
        }
        face(
          car.roofText,
          [b - 0.5, 0.3, e + 0.535],
          [a + 1.2, 0.3, e + 0.535],
          [a + 1.2, -0.3, e + 0.545],
          [b - 0.5, -0.3, e + 0.545],
        );
        bar([a + 0.1, 0, 0.38], [b - 0.1, 0, 0.38], 0.34, 1.7, DK);
        for (let s of [a + 0.8, b - 0.8])
          for (let v of [-0.5, 0.5]) bar([s - 0.3, v, 0.3], [s + 0.3, v, 0.3], 0.42, 0.12, 0x45484a);
      }
      let poly = [P(-1, -2.2), P(L, -2.2), P(L, 2.2), P(-1, 2.2)].map((p) => [p[0], p[2]]);
      solid(t, poly);
    }
    const car = {
      red: mat(null, 0xe23c1e),
      glass: new T.MeshStandardMaterial({
        color: 0x18222a,
        roughness: 0.1,
        transparent: true,
        opacity: 0.62,
        side: T.DoubleSide,
        depthWrite: false,
      }),
      roof: mat(
        tex(128, 32, (g, f) => {
          f(0, 0, 128, 32, '#6d7377');
          for (let x = 0; x < 128; x += 32) f(x, 0, 2, 32, '#4b5054');
          grain(g, 6);
        }),
      ),
      text: SOUTH.clearLabel('M—SG', '#33201c', { style: 'normal', size: 0.9 }),
      roofText: SOUTH.clearLabel('M———SG', '#f2f2ef', { style: 'bold', size: 0.9 }),
    };

    // ---- Steinach: Becken und kleine Stufen, Fälle wo das Gelände steil ist, Felsblöcke und Schichtfels am Rand
    const STEINACH = [
      [124, 550],
      [118.6, 530.2],
      [108.1, 512.1],
      [103.2, 506.9],
      [97.3, 498.5],
      [92.3, 484.4],
      [90.8, 472.9],
      [84.8, 463.2],
      [76.6, 462.7],
      [70.3, 449.5],
      [66.5, 429.5],
      [66.7, 421.6],
      [70.2, 413.4],
      [73.4, 409.4],
      [90.2, 394.8],
      [98.5, 382.5],
      [97, 368.3],
      [82.9, 343.7],
      [79, 331.5],
      [79, 317.4],
      [78.2, 309.8],
      [76.2, 303.8],
      [65.6, 288.2],
      [57.4, 282.8],
      [47.8, 277.5],
      [42.5, 273.2],
    ];
    const ROCK = [0x6f6a5c, 0x7d7768, 0x5f5b4f, 0x6c7048, 0x77804a, 0x86806f],
      LAYER = [0x7b7361, 0x8a816c, 0x6a6353, 0x948a74, 0x5f5a4b];
    // Gemalter Boden: Fels, Kies und Laub statt blauem Strich und Wiese
    const nearStream = (x, z) => {
      let m = 1e9;
      for (let i = 1; i < STEINACH.length; i++) {
        let [a, b] = STEINACH[i - 1],
          [c, d] = STEINACH[i],
          k = Math.max(
            0,
            Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
          );
        m = Math.min(m, hypot(a + (c - a) * k - x, b + (d - b) * k - z));
      }
      return m;
    };
    paintHooks.push((t, g, phase) => {
      if (phase || !['1,3', '2,3', '2,4'].includes(t.key)) return;
      t.streams = t.streams.filter(([, p]) => {
        for (let i = 0; i < p.length; i += 2)
          if (nearStream(t.cx + p[i] / 100, t.cz + p[i + 1] / 100) > 7) return true;
        return false;
      });
      let r = dice(t.i * 5 + t.j * 23);
      g.save();
      for (let i = 0; i < 2600; i++) {
        let x = r() * 200 - 100,
          z = r() * 200 - 100,
          d = nearStream(t.cx + x, t.cz + z);
        if (d > 17 || t.cz + z < 274) continue;
        let q = 1 + r() * 3.4;
        g.fillStyle =
          (d < 5
            ? ['#77705f', '#655f50', '#898170', '#5c6144']
            : ['#7c6a4a', '#5f6b3c', '#6d5f45', '#77794a'])[Math.floor(r() * 4)] + (d < 11 ? '99' : '55');
        g.beginPath();
        g.ellipse(x, z, q, q * 0.6, r() * 3, 0, 7);
        g.fill();
      }
      g.strokeStyle = '#5f5c4e';
      g.lineWidth = 3.6;
      g.lineJoin = g.lineCap = 'round';
      g.beginPath();
      for (let [X, Z] of STEINACH) g.lineTo(X - t.cx, Z - t.cz);
      g.stroke();
      g.restore();
    });
    function gorge(t) {
      let r = dice(t.i * 31 + t.j * 7 + 5),
        half = 100,
        inT = (x, z) => Math.abs(x - t.cx) <= half && Math.abs(z - t.cz) <= half,
        g = (x, z) => tileHeight(t, x, z),
        S = [];
      for (let i = 1; i < STEINACH.length; i++) {
        let [a, b] = STEINACH[i - 1],
          [c, d] = STEINACH[i],
          l = hypot(c - a, d - b),
          n = Math.max(1, Math.round(l));
        for (let k = 0; k < n; k++) {
          let x = a + ((c - a) * k) / n,
            z = b + ((d - b) * k) / n;
          if (inT(x, z)) S.push({ x, z, nx: -(d - b) / l, nz: (c - a) / l });
        }
      }
      if (S.length < 3) return;
      for (let i = 0; i < S.length; i++) {
        let a = S[Math.max(0, i - 1)],
          b = S[Math.min(S.length - 1, i + 1)];
        let dx = b.x - a.x,
          dz = b.z - a.z,
          l = hypot(dx, dz) || 1;
        S[i].nx = -dz / l;
        S[i].nz = dx / l;
      }
      let low = 1e9;
      for (let p of S) {
        let h = Math.min(...[-1.2, -0.6, 0, 0.6, 1.2].map((w) => g(p.x + p.nx * w, p.z + p.nz * w))) + 0.22;
        low = Math.min(low, h);
        p.y = low;
        p.top = Math.max(...[-0.9, 0, 0.9].map((w) => g(p.x + p.nx * w, p.z + p.nz * w))) + 0.1;
      }
      let lev = Math.max(S[0].y, S[0].y),
        Q = (p, w, y) => [p.x + p.nx * w, y, p.z + p.nz * w],
        rock = (x, z, y, s, c) =>
          box(
            x,
            y - game.ground(x, z),
            z,
            s * (1 + r() * 0.7),
            s * (0.55 + r() * 0.5),
            s * (1 + r() * 0.5),
            c,
            r() * 3,
            leafGeo,
          );
      for (let i = 1; i < S.length; i++) {
        let a = S[i - 1],
          b = S[i];
        if (hypot(a.x - b.x, a.z - b.z) > 4) {
          lev = b.y;
          continue;
        }
        let drop = a.y - b.y,
          W = a.x < 62 && a.z < 290 ? 1.9 : 1.35,
          v = i / 2.4;
        if (drop > 0.38) {
          let wob = 0.35 * sin(i * 1.7),
            w = W * (0.75 + 0.25 * sin(i * 2.3)),
            ya = Math.max(a.y, a.top - 0.1) + 0.1,
            yb = Math.max(b.y, b.top - 0.1) + 0.1;
          quad(brook, Q(a, -W, ya - 0.1), Q(a, W, ya - 0.1), Q(b, W, yb - 0.1), Q(b, -W, yb - 0.1), 1, 0.5);
          for (let [o, k] of [
            [wob, 1],
            [-wob * 1.4, 0.55],
          ]) {
            let A = Q(a, o - w * k, ya + 0.06),
              B = Q(a, o + w * k, ya + 0.06),
              C = Q(b, o + w * k, yb + 0.06),
              D = Q(b, o - w * k, yb + 0.06),
              h = hypot(1, drop) / 3.2;
            tri(foam, D, C, B, [0, -v * 1.6 - h, 1, -v * 1.6 - h, 1, -v * 1.6]);
            tri(foam, D, B, A, [0, -v * 1.6 - h, 1, -v * 1.6, 0, -v * 1.6]);
          }
          lev = b.y;
          for (let s of [-1, 1])
            if (r() < 0.8) {
              let o = s * (W + 0.4 + r() * 1.3),
                X = b.x + b.nx * o,
                Z = b.z + b.nz * o;
              rock(X, Z, Math.max(g(X, Z), b.y) + 0.1, 1 + r() * 1.5, ROCK[Math.floor(r() * 6)]);
            }
        } else {
          let y = lev;
          if (lev - b.y > 0.42) {
            // Stufe: Wasser fällt über eine Schwelle aus Blöcken
            quad(
              foam,
              Q(b, -W * 0.8, b.y - 0.02),
              Q(b, W * 0.8, b.y - 0.02),
              Q(a, W * 0.7, lev + 0.05),
              Q(a, -W * 0.7, lev + 0.05),
              1,
              0.3,
            );
            quad(
              foam,
              Q(b, -W * 0.7, b.y + 0.04),
              Q(b, W * 0.7, b.y + 0.04),
              Q({ x: b.x * 2 - a.x, z: b.z * 2 - a.z, nx: b.nx, nz: b.nz }, W * 0.5, b.y + 0.04),
              Q({ x: b.x * 2 - a.x, z: b.z * 2 - a.z, nx: b.nx, nz: b.nz }, -W * 0.5, b.y + 0.04),
              1,
              0.15,
            );
            for (let k = -2; k <= 2; k++) {
              let X = a.x + a.nx * k * 0.62,
                Z = a.z + a.nz * k * 0.62;
              rock(X, Z, lev - 0.32, 0.6 + r() * 0.25, ROCK[Math.floor(r() * 3)]);
            }
            lev = b.y;
          } else quad(brook, Q(a, -W, y), Q(a, W, y), Q(b, W, y), Q(b, -W, y), 1, 0.42);
          for (let s of [-1, 1])
            if (r() < 0.62) {
              let o = s * (W + 0.1 + r() * 0.7),
                X = b.x + b.nx * o,
                Z = b.z + b.nz * o;
              rock(X, Z, Math.max(g(X, Z), b.y - 0.1) + 0.05, 0.4 + r() * 0.8, ROCK[Math.floor(r() * 6)]);
            }
        }
        // Schichtfels: wo die Flanke steil ansteigt, waagrechte Bänke
        if (i % 3 == 0)
          for (let s of [-1, 1]) {
            let n = [3, 5, 7, 9].map((o) => g(b.x + b.nx * o * s, b.z + b.nz * o * s));
            for (let k = 1; k < 4; k++)
              if (n[k] - n[k - 1] > 1.7) {
                let o = 3 + k * 2 - 1,
                  X = b.x + b.nx * o * s,
                  Z = b.z + b.nz * o * s;
                if (
                  t.solids.some((q) => X > q[0] - 1.5 && X < q[1] + 1.5 && Z > q[2] - 1.5 && Z < q[3] + 1.5)
                )
                  continue;
                for (let y = n[k - 1] + 0.1; y < n[k] + 0.1; y += 0.42) {
                  let f = (y - n[k - 1]) / (n[k] - n[k - 1]),
                    oo = o - 1 + f * 2 + r() * 0.35;
                  put(
                    'part',
                    b.x + b.nx * oo * s,
                    y,
                    b.z + b.nz * oo * s,
                    atan2(b.nx * s, b.nz * s) + (r() - 0.5) * 0.22,
                    3.1 + r() * 0.9,
                    0.4,
                    1.1 + r() * 0.5,
                    LAYER[Math.floor(r() * 5)],
                    (r() - 0.5) * 0.04,
                  );
                }
              }
          }
      }
      // Schluchtweg: Holzgeländer auf der Bachseite, Schwellen an den Treppen
      for (let [name, kind, bridge, , p] of t.roads) {
        if (bridge || !/Schlucht|Mühlenweg/.test(name)) continue;
        for (let i = 2; i < p.length; i += 2) {
          let a = [t.cx + p[i - 2] / 100, t.cz + p[i - 1] / 100],
            b = [t.cx + p[i] / 100, t.cz + p[i + 1] / 100],
            l = hypot(b[0] - a[0], b[1] - a[1]);
          if (l < 0.8 || !inT((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
          let nx = -(b[1] - a[1]) / l,
            nz = (b[0] - a[0]) / l,
            mx = (a[0] + b[0]) / 2,
            mz = (a[1] + b[1]) / 2,
            s = g(mx + nx * 2.5, mz + nz * 2.5) < g(mx - nx * 2.5, mz - nz * 2.5) ? 1 : -1,
            n = Math.max(1, Math.round(l / 1.9)),
            E = (f) => {
              let X = a[0] + (b[0] - a[0]) * f + nx * s * 1.1,
                Z = a[1] + (b[1] - a[1]) * f + nz * s * 1.1;
              return [X, g(X, Z), Z];
            };
          for (let k = 0; k <= n; k++) {
            let q = E(k / n);
            put('part', q[0], q[1] + 0.5, q[2], 0, 0.1, 1.15, 0.1, 0x6b5138);
            if (k < n) {
              let e = E((k + 1) / n);
              for (let h of [0.55, 1.02])
                beam([q[0], q[1] + h, q[2]], [e[0], e[1] + h, e[2]], 0.08, 0.06, 0x7c6044);
            }
          }
          if (kind == 'steps')
            for (let k = 0; k < l / 0.42; k++) {
              let f = ((k + 0.5) * 0.42) / l,
                X = a[0] + (b[0] - a[0]) * f,
                Z = a[1] + (b[1] - a[1]) * f;
              if (f < 1)
                put('part', X, g(X, Z) + 0.04, Z, atan2(b[0] - a[0], b[1] - a[1]), 1.7, 0.16, 0.4, 0x9b9484);
            }
        }
      }
    }
    landmark('1,3', (t, g) => valleyHall(t, g));
    landmark('2,3', (t) => railway(t));
    for (let k of ['1,3', '2,3', '2,4']) landmark(k, gorge);
  }
}
