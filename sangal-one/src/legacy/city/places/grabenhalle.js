// SANGAL ONE · Grabenhalle, Unterer Graben 17: frühere Turnhalle mit Anbauten, Wandbildern, Plakaten, Velos, Pfosten mit Ketten und Sammelstelle
// Wände eines vermessenen Hauses, auf die vorderste Fläche gerückt (auch für blumenbergplatz.js)
import * as T from 'three';
import { game } from '../../core/state.js';
import { measured } from '../../core/loaded-data.js';
import { PI, atan2, cos, grain, grass, hypot, quad, sin, tex, tri } from '../../core/renderer.js';
import { Werk, wandRahmen } from '../old-town/oldtown-details.js';
import { dice, placed, put, signMat } from '../facades.js';
import { dunkleZiegel } from '../old-town/market-houses.js';
import { collisions } from '../trees.js';

export function waende(id) {
  let R = 0,
    S_ = measured.roofs,
    out = [];
  for (let h of measured.houses) {
    if (h[0] == id) {
      let T3 = [];
      for (let [o, n] of [
        [R, h[4]],
        [S_, h[5]],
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
    S_ += h[5];
  }
  return out;
}
export function setup() {
  {
    const putz = 0x8f887c,
      stein = 0xcfc9ba,
      dunkel = 0x202426,
      wrk = new Werk();
    // Wandbild: Blütenrad mit Figur, daneben schwarz-weisse Zickzackbänder
    const bild = placed(
      tex(1024, 256, (g, f) => {
        f(0, 0, 1024, 256, '#a7a69f');
        grain(g, 24);
        g.save();
        g.beginPath();
        g.rect(0, 0, 560, 256);
        g.clip();
        f(0, 0, 560, 256, '#2c6f86');
        for (let i = 0; i < 9; i++) {
          g.fillStyle = ['#e0a23a', '#c9473c', '#3f8f6a', '#e6dcc2'][i % 4];
          g.beginPath();
          g.ellipse(60 + i * 64, 236 - (i % 3) * 18, 46, 24, i, 0, 7);
          g.fill();
        }
        for (let r = 118; r > 12; r -= 21) {
          g.fillStyle = ['#f0e3c0', '#c8433a', '#e7a63c', '#3c8a78', '#f0e3c0'][((r / 21) | 0) % 5];
          g.beginPath();
          for (let a = 0; a <= 6.3; a += 0.05)
            g.lineTo(
              210 + (r + r * 0.14 * cos(a * 10)) * cos(a),
              124 + (r + r * 0.14 * cos(a * 10)) * sin(a),
            );
          g.fill();
        }
        g.fillStyle = '#1f2528';
        g.beginPath();
        g.arc(210, 112, 11, 0, 7);
        g.fill();
        g.beginPath();
        g.ellipse(210, 140, 17, 22, 0, 0, 7);
        g.fill();
        g.fillStyle = '#d8653c';
        g.beginPath();
        g.arc(430, 96, 58, 0, 7);
        g.fill();
        g.fillStyle = '#f0e3c0';
        for (let s of [-1, 1]) {
          g.beginPath();
          g.ellipse(430 + s * 22, 88, 13, 9, 0, 0, 7);
          g.fill();
        }
        g.fillStyle = '#1f2528';
        for (let s of [-1, 1]) {
          g.beginPath();
          g.arc(430 + s * 22, 88, 5, 0, 7);
          g.fill();
        }
        g.fillRect(404, 120, 52, 7);
        g.restore();
        g.save();
        g.beginPath();
        g.rect(560, 0, 330, 256);
        g.clip();
        for (let y = -60; y < 320; y += 36) {
          g.fillStyle = ((y / 36) | 0) % 2 ? '#f4f2ec' : '#17191b';
          g.beginPath();
          g.moveTo(560, y);
          for (let x = 560; x <= 900; x += 42) g.lineTo(x, y + (((x - 560) / 42) % 2 ? 26 : 0));
          for (let x = 896; x >= 560; x -= 42) g.lineTo(x, y + 36 + (((x - 560) / 42) % 2 ? 26 : 0));
          g.fill();
        }
        g.restore();
        g.lineWidth = 9;
        g.strokeStyle = '#4f9ac0';
        g.beginPath();
        g.moveTo(905, 190);
        g.bezierCurveTo(930, 80, 960, 240, 1010, 90);
        g.stroke();
        g.strokeStyle = '#d2517c';
        g.beginPath();
        g.moveTo(900, 90);
        g.bezierCurveTo(950, 30, 950, 170, 1015, 200);
        g.stroke();
      }),
      0xf3f1ea,
    );
    // Plakate im Weltformat, eigene Entwürfe
    const plakat = placed(
      tex(512, 128, (g, f) => {
        let w = [
          ['#e6412f', '#fff', 'KONZERT'],
          ['#f0c733', '#1b1b1b', 'DISCO'],
          ['#1d1f24', '#7fe0c0', 'LESUNG'],
          ['#3a6fb5', '#fff', 'FLOHMI'],
          ['#f3efe4', '#c02a5a', 'BÜHNE'],
          ['#3f8a5a', '#f7e9a6', 'TAUSCH'],
        ];
        w.forEach(([b, c, t], i) => {
          let x = i * 85.3;
          f(x, 0, 85.3, 128, '#d8d6ce');
          f(x + 4, 4, 77, 120, b);
          g.fillStyle = c;
          if (i % 3 == 0) {
            g.beginPath();
            g.arc(x + 42, 50, 24, 0, 7);
            g.fill();
          } else if (i % 3 == 1)
            for (let j = 0; j < 5; j++) g.fillRect(x + 12 + j * 13, 24 + j * 7, 8, 54 - j * 7);
          else {
            g.beginPath();
            g.moveTo(x + 42, 18);
            g.lineTo(x + 70, 76);
            g.lineTo(x + 14, 76);
            g.fill();
          }
          g.font = 'bold 15px Arial';
          g.textAlign = 'center';
          g.fillText(t, x + 42, 98);
          g.fillRect(x + 14, 106, 56, 3);
          g.fillRect(x + 22, 112, 40, 3);
        });
      }),
    );
    // Rundes schwarzes Logo voller Kleber
    const logo = placed(
      tex(256, 256, (g, f) => {
        g.clearRect(0, 0, 256, 256);
        g.fillStyle = '#131416';
        g.beginPath();
        g.arc(128, 128, 124, 0, 7);
        g.fill();
        let r = dice(1984);
        for (let i = 0; i < 46; i++) {
          let a = r() * 7,
            d = 40 + r() * 76;
          g.save();
          g.translate(128 + d * cos(a), 128 + d * sin(a));
          g.rotate(r() * 6);
          g.globalAlpha = 0.8;
          g.fillStyle = ['#e7e2d4', '#d2453a', '#e8bf3c', '#4c93b8', '#5aa06c', '#c9c4b6'][i % 6];
          g.fillRect(-9, -6, 10 + r() * 12, 7 + r() * 8);
          g.restore();
        }
        g.fillStyle = '#f4f1e8';
        g.font = 'bold 120px Arial';
        g.textAlign = 'center';
        g.fillText('gh', 128, 164);
      }),
    );
    logo.alphaTest = 0.5;
    function hoch(f, m, y, w, h) {
      f.add('pane', m, y, 0.06, w, h, 1, 0xe2e8ea);
      f.add('frame', m, y, 0.03, w, h, 1, stein);
      f.add('frameFar', m, y, 0.05, w, h, 1, stein);
      f.add('sash', m, y, 0.04, w, h, 1, 0xf6f4ec);
      for (let i of [-0.25, 0.25]) f.add('trim', m, y + i * h, 0.07, w, 0.05, 0.04, 0xf6f4ec);
    }
    const blatt = (f, m, y, i, w = 0.9) => {
      let a = i / 6 + 0.002,
        b = (i + 1) / 6 - 0.002,
        p = (r, s) => f.pt(m + (r * w) / 2, y + s * w * 0.72, 0.2);
      tri(plakat, p(-1, -1), p(1, -1), p(1, 1), [a, 0, b, 0, b, 1]);
      tri(plakat, p(-1, -1), p(1, 1), p(-1, 1), [a, 0, b, 1, a, 1]);
    };
    for (let [x, z, u, v, b, e, ridge, , raised] of waende('308388008')) {
      let f = wandRahmen(x, z, u, v, b, e),
        { l, H, add } = f,
        X = (x + u) / 2,
        Z = (z + v) / 2;
      if (l < 1.5 || H < 1.5) continue;
      if (e < 8) {
        // Flache Anbauten: roher Beton, im Süden mit Wandbild, Logo und Eingang
        add('part', 0, H - 0.12, 0.06, l + 0.1, 0.3, 0.24, 0x9b9c98);
        add('part', 0, 0.12, 0.04, l, 0.24, 0.1, 0x8d8c86);
        if (l > 8.5 && Z > -304) {
          let k = l / 2 - 0.2;
          f.flaeche(bild, -k, k - 1.6, 0.3, H - 0.35, 0.05);
          f.flaeche(signMat('Grabenhalle', '#17191b', '#f4f1e8'), -k, -k + 3.6, H - 0.78, H - 0.36, 0.12);
        } else if (l > 6.4 && l < 7) {
          f.flaeche(logo, -2.75, -0.35, 0.75, 3.15, 0.08);
          add('part', 1.7, 1.25, 0.06, 2.1, 2.5, 0.12, 0x2b2f31);
          for (let s of [-0.5, 0.5]) add('part', 1.7 + s, 1.2, 0.12, 0.94, 2.3, 0.06, 0x7c2e28);
          add('part', 1.7, 2.75, 0.6, 2.8, 0.12, 1.2, 0x6f7477);
          for (let i = 0; i < 3; i++)
            add('part', 1.7, 0.08 - i * 0.13, 0.5 + i * 0.3, 2.5, 0.14, 0.7 + i * 0.3, 0xa3a29b);
          add('part', 1.7, 2.3, 0.14, 0.4, 0.12, 0.06, 0xf3e9b8);
        } else if (l > 7 && l < 8.5) f.flaeche(bild, -l / 2 + 0.2, l / 2 - 0.2, 0.3, H - 0.3, 0.05, 0.55, 1);
        else if (l > 3) {
          add('part', 0, 1.1, 0.06, 1.1, 2.1, 0.1, 0x3b4446);
        }
        continue;
      }
      add('part', 0, H - 0.14, 0.2, l + 0.3, 0.26, 0.5, 0x5a4438);
      if (raised) {
        // Giebel: grosses Rundbogenfenster mit heller Einfassung
        add('part', 0, 0.55, 0.05, l, 0.18, 0.14, stein);
        let y = 2.35;
        if (l > 9) {
          let s = l > 11 ? 1 : 0.8;
          put('arch', ...f.pt(0, y, 0.09), f.rot, 3 * s, 2 * s, 1, 0xdfe6e8);
          put('ring', ...f.pt(0, y, 0.02), f.rot, 3 * s, 2 * s, 1, stein);
          for (let m of [-0.75, 0, 0.75]) add('part', m * s, y - 0.35, 0.1, 0.07, 3 * s, 0.05, 0xf4f2ea);
          for (let q of [-1, 0, 0.7]) add('part', 0, y + q * s, 0.1, 2.9 * s, 0.07, 0.05, 0xf4f2ea);
          for (let m of [-4.2, 4.2]) hoch(f, m * s, 1.55, 0.95, 1.5);
        }
      } else if (l > 4.5 && l < 5.4 && b < 5) {
        // Vorbau an der Strasse mit kleinem Giebel
        add('part', 0, 0.5, 0.06, l, 1, 0.14, 0xaaa598);
        for (let m of [-l / 2 + 0.3, l / 2 - 0.3]) add('part', m, H / 2, 0.08, 0.5, H, 0.16, 0x9a9386);
        add('part', 0, 1.75, 0.05, 2.3, 3.1, 0.12, stein);
        for (let s of [-0.52, 0.52]) {
          add('part', s, 1.55, 0.12, 1, 2.7, 0.08, 0x5a3327);
          add('pane', s, 2.25, 0.17, 0.7, 1, 1, 0xd8dfe0);
        }
        hoch(f, 0, 4.55, 1.5, 1.4);
        for (let i = 0; i < 3; i++) add('part', 0, 0.3 - i * 0.15, 0.45 + i * 0.32, 2.9, 0.15, 0.9, 0xb1aea4);
        let D = 0.95,
          a = H + 0.15,
          o = H + 1.55;
        for (let s of [-1, 1])
          quad(
            dunkleZiegel,
            f.pt(s * (l / 2 + 0.5), a - 0.25, D),
            f.pt(s * (l / 2 + 0.5), a - 0.25, -2.6),
            f.pt(0, o, -2.6),
            f.pt(0, o, D),
            1.4,
            1.2,
          );
        tri(
          placed(null, putz),
          f.pt(-l / 2, a - 0.2, 0.02),
          f.pt(l / 2, a - 0.2, 0.02),
          f.pt(0, o - 0.15, 0.02),
        );
        for (let s of [-1, 1]) {
          let w = hypot(l / 2 + 0.5, 1.65);
          add(
            'part',
            s * (l / 4 + 0.25),
            (a - 0.25 + o) / 2 - 0.07,
            D,
            w,
            0.16,
            0.1,
            0x5a4438,
            -s * atan2(1.65, l / 2 + 0.5),
          );
        }
        f.flaeche(signMat('Grabenhalle', '#17191b', '#f4f1e8'), -1.9, 1.9, 3.42, 3.8, 0.16);
      } else {
        let street = b < 5,
          n = Math.max(1, Math.round(l / 2.9)),
          s = l / n,
          y = street ? 3.5 : 2;
        add('part', 0, street ? 0.6 : 0.3, 0.06, l, street ? 1.2 : 0.6, 0.14, 0xaaa598);
        add('part', 0, street ? 1.25 : 0.65, 0.08, l, 0.14, 0.18, stein);
        for (let j = 0; j <= n; j++)
          add(
            'part',
            Math.max(-l / 2 + 0.22, Math.min(l / 2 - 0.22, j * s - l / 2)),
            H / 2,
            0.06,
            0.42,
            H,
            0.13,
            0x9a9386,
          );
        if (l > 2.5) for (let j = 0; j < n; j++) hoch(f, (j + 0.5) * s - l / 2, y, 1.25, street ? 2.9 : 2.1);
        add('part', 0, H - 0.75, 0.06, l, 0.12, 0.12, stein);
        if (street && l > 4)
          for (let i = 0; i < Math.floor(l / 1.25); i++)
            blatt(f, (i + 0.5) * 1.25 - l / 2 + 0.1, 1.05 + (i % 2) * 0.06, (i * 5 + Math.round(l)) % 6);
      }
    }
    // Begrünte Flachdächer der Anbauten
    const gruen = placed(grass.map, 0x9fb36a);
    for (let P of [
      [
        [-223.3, -305.9],
        [-216.5, -299.9],
        [-213, -304.8],
        [-223.4, -311.6],
        [-229.3, -310.3],
        [-224.3, -305.2],
      ],
      [
        [-202.5, -320.9],
        [-200.2, -324.6],
        [-202.4, -326.3],
        [-206.3, -328.6],
        [-210.3, -327.2],
      ],
    ])
      for (let t of T.ShapeUtils.triangulateShape(
        P.map(([x, z]) => new T.Vector2(x, z)),
        [],
      )) {
        let q = t.map((i) => P[i]);
        tri(
          gruen,
          ...q.map(([x, z]) => [x, 7.58, z]),
          q.flat().map((v) => v / 4),
        );
      }
    // Eisenpfosten mit Ketten am Trottoir
    {
      let K = [
          [-213.3, -300.6],
          [-211.1, -304],
          [-208.9, -307.4],
        ],
        A = null;
      for (let [x, z] of K) {
        let y = game.ground(x, z);
        wrk.at(x, y, z).put('rund', 0x34393b, 0, 0.5, 0, 0.1, 1).put('kugel', 0x34393b, 0, 1.02, 0, 0.15);
        collisions.push([x, z, 0.15]);
        if (A)
          for (let i = 0; i < 7; i++) {
            let p = (t) => [
              A[0] + (x - A[0]) * t,
              A[1] + (y - A[1]) * t + 0.88 - 0.3 * (1 - (2 * t - 1) ** 2),
              A[2] + (z - A[2]) * t,
            ];
            wrk.at(0, 0, 0).glied(p(i / 7), p((i + 1) / 7), 0.018, 0x34393b);
          }
        A = [x, y, z];
      }
    }
    // Veloständer und Velos
    const rad = new T.TorusGeometry(0.33, 0.028, 5, 16);
    function velo(x, z, a, c) {
      wrk.at(x, game.ground(x, z), z, a);
      for (let i of [-0.54, 0.54]) wrk.put(rad, 0x1b2225, i, 0.36, 0);
      for (let [a, b, u, v] of [
        [-0.54, 0.36, -0.18, 0.8],
        [-0.54, 0.36, 0, 0.32],
        [0, 0.32, -0.18, 0.92],
        [-0.15, 0.77, 0.4, 0.8],
        [0, 0.32, 0.4, 0.8],
        [0.54, 0.36, 0.34, 1.01],
      ]) {
        let l = hypot(u - a, v - b);
        wrk.put('wuerfel', c, (a + u) / 2, (b + v) / 2, 0, l, 0.04, 0.04, 0, 0, atan2(v - b, u - a));
      }
      wrk
        .put('wuerfel', 0x3a2a22, -0.2, 0.95, 0, 0.28, 0.06, 0.15)
        .put('wuerfel', 0x22282a, 0.34, 1.02, 0, 0.04, 0.04, 0.56);
    }
    for (let i = 0; i < 7; i++) {
      let t = i / 6,
        x = -218.2 - 4.4 * t,
        z = -298.3 - 3 * t;
      velo(x, z, 0.9 + (i % 3) * 0.1, [0x29506b, 0x8a2f2b, 0x2f3436, 0x4f7a5a][i % 4]);
      let y = game.ground(x, z);
      wrk
        .at(x + 0.35, y, z + 0.25, 0.95)
        .glied([-0.3, 0, 0], [-0.3, 0.75, 0], 0.03, 0x7d8588)
        .glied([-0.3, 0.75, 0], [0.3, 0.75, 0], 0.03, 0x7d8588)
        .glied([0.3, 0.75, 0], [0.3, 0, 0], 0.03, 0x7d8588);
    }
    collisions.push([-218.6, -298.6, 0.7], [-220.4, -299.8, 0.7], [-222.2, -301, 0.7]);
    // Sammelstelle, Parkuhr
    for (let [x, z, c] of [
      [-224.4, -292.6, 0x3c6b4b],
      [-223.1, -290.8, 0x8f9694],
      [-221.8, -289, 0x3c6b4b],
    ]) {
      let y = game.ground(x, z);
      wrk
        .at(x, y, z, 0.95)
        .put('wuerfel', c, 0, 0.85, 0, 1.5, 1.7, 1.25)
        .put('wuerfel', 0x2a2f30, 0, 1.76, 0, 1.55, 0.12, 1.3)
        .put('rund', 0x171a1b, 0, 1.3, 0.64, 0.3, 0.06, 0.3, 0, PI / 2);
      collisions.push([x, z, 1]);
    }
    {
      let [x, z] = [-234.6, -295.5],
        y = game.ground(x, z);
      wrk
        .at(x, y, z, 0.6)
        .put('wuerfel', 0x4f5a60, 0, 0.8, 0, 0.38, 1.6, 0.3)
        .put('wuerfel', 0x2456a4, 0, 1.85, 0, 0.5, 0.5, 0.06)
        .put('wuerfel', 0xdfe5e6, 0, 1.2, 0.16, 0.26, 0.3, 0.02);
      collisions.push([x, z, 0.3]);
    }
    wrk.fertig();
  }
}
