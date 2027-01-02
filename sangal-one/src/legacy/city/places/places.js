// SANGAL ONE · Wahrzeichen im Westen, Norden und Osten: Universität, Square, Olma, Kantonsspital, Theater, Tonhalle, Kunstmuseum
// Die Mauern kommen aus den vermessenen Daten (placeWalls), Gliederung und Fenster werden hier aufgesetzt.
import * as T from 'three';
import { game } from '../../core/state.js';
import { placeBuilder, placeFrame, placeMat, placeWalls } from './stadium.js';
import { PI, S, atan2, cos, grain, hypot, rand, sin, tex } from '../../core/renderer.js';
import { dice, plasterTex, put } from '../facades.js';
import { QUARTER_HOUSES, collect, landmark } from '../district-build.js';
import { placeRoof } from './churches.js';
import { HAND } from '../old-town/market-houses.js';
import { measured } from '../../core/loaded-data.js';
import { coreParts } from '../districts.js';

export function setup() {
  {
    const key = (x, z) => Math.floor((x + 345) / 200) + ',' + Math.floor((z + 415) / 200);
    let mt = null;
    function materials() {
      if (mt) return mt;
      const S = placeMat;
      // Sichtbeton mit Abdruck der Schalbretter
      const beton = S(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#dedcd6');
          for (let y = 0; y < 256; y += 8) {
            let v = (212 + rand() * 22) | 0;
            f(0, y, 256, 8, `rgb(${v},${v},${v - 5})`);
            f(0, y, 256, 1, '#a9a7a050');
          }
          for (let i = 0; i < 16; i++) {
            let X = rand() * 256;
            f(X, rand() * 256, 3 + rand() * 9, 40 + rand() * 130, '#6f6d6818');
          }
          for (let y = 0; y < 256; y += 64) f(0, y, 256, 1.5, '#77757080');
          grain(g, 14);
        }),
      );
      const platten = S(
        tex(256, 256, (g, f) => {
          for (let y = 0; y < 4; y++)
            for (let x = 0; x < 4; x++) {
              let v = (86 + rand() * 30) | 0;
              f(x * 64, y * 64, 64, 64, `rgb(${v + 8},${v},${v - 10})`);
              f(x * 64, y * 64, 64, 1.5, '#2a2622');
              f(x * 64, y * 64, 1.5, 64, '#2a2622');
              f(x * 64 + 5, y * 64 + 5, 2, 2, '#1a1816');
              f(x * 64 + 57, y * 64 + 5, 2, 2, '#1a1816');
            }
          grain(g, 20);
        }),
      );
      const bossen = S(
        tex(256, 128, (g, f) => {
          f(0, 0, 256, 128, '#dddad2');
          for (let y = 0; y < 4; y++) {
            f(0, y * 32, 256, 3, '#8d8a82');
            for (let x = 0; x < 3; x++) f((x * 86 + (y % 2) * 43) % 256, y * 32, 3, 32, '#99968e');
            f(0, y * 32 + 3, 256, 2, '#f4f2ec');
          }
          grain(g, 12);
        }),
      );
      const putz = S(plasterTex(12));
      const glas = S(
        tex(128, 128, (g, f) => {
          let l = g.createLinearGradient(0, 0, 60, 128);
          l.addColorStop(0, '#8fa9b6');
          l.addColorStop(0.5, '#4f6672');
          l.addColorStop(1, '#31434d');
          f(0, 0, 128, 128, l);
          f(0, 0, 128, 4, '#20272b');
          f(0, 0, 4, 128, '#20272b');
        }),
        { roughness: 0.25, metalness: 0.15 },
      );
      // Milchig grünes Glas des Square: fünf Felder, zwei Geschosse, einzelne klare Scheiben
      const wuerfel = S(
        tex(512, 512, (g, f) => {
          for (let r = 0; r < 2; r++) {
            let l = g.createLinearGradient(0, r * 256, 300, r * 256 + 256);
            l.addColorStop(0, '#bcd6d6');
            l.addColorStop(0.55, '#9dbfc0');
            l.addColorStop(1, '#a9caca');
            f(0, r * 256, 512, 256, l);
            for (let c = 0; c < 5; c++) {
              let X = c * 102.4,
                k = (c * 3 + r * 2) % 5;
              f(X, r * 256, 102.4, 256, ['#ffffff14', '#5f8a8c24', '#ffffff00', '#dff0ee30', '#4f7a7c1c'][k]);
              if (k == 1 || k == 3) {
                let q = g.createLinearGradient(X, r * 256 + 50, X + 102, r * 256 + 250);
                q.addColorStop(0, '#86a9ab');
                q.addColorStop(1, '#587c7e');
                f(X + 6, r * 256 + 52, 92, 204, q);
              }
              f(X, r * 256 + 40, 102.4, 3, '#d5e6e466');
              f(X, r * 256, 4, 256, '#dcebe8');
              f(X + 4, r * 256, 2, 256, '#6d8f90');
            }
            f(0, r * 256, 512, 8, '#eef4f2');
          }
        }),
        { roughness: 0.2, metalness: 0.1 },
      );
      wuerfel.map.anisotropy = 8;
      const gruenglas = S(
        tex(256, 256, (g, f) => {
          for (let c = 0; c < 4; c++)
            for (let r = 0; r < 2; r++) {
              let X = c * 64,
                Y = r * 128,
                l = g.createLinearGradient(X, Y, X + 40, Y + 128),
                k = (c + r * 3) % 4;
              l.addColorStop(0, ['#dff3ec', '#a8d6c6', '#c6e6dc', '#8cc0a8'][k]);
              l.addColorStop(0.5, ['#9fcdbc', '#6fa890', '#e6f4f0', '#6f9a68'][k]);
              l.addColorStop(1, ['#5f8a72', '#4f7a5f', '#8fb8a8', '#456b48'][k]);
              f(X, Y, 64, 128, l);
            }
        }),
        { roughness: 0.2, metalness: 0.1 },
      );
      const schrift = (t, w, fg, bg, font = 'bold 88px Arial') =>
        new T.MeshBasicMaterial({
          transparent: !bg,
          alphaTest: bg ? 0 : 0.4,
          side: T.DoubleSide,
          map: tex(w, 128, (g, f) => {
            if (bg) f(0, 0, w, 128, bg);
            g.fillStyle = fg;
            g.font = font;
            g.textAlign = 'center';
            g.fillText(t, w / 2, 96, w - 30);
          }),
        });
      return (mt = {
        beton,
        platten,
        bossen,
        putz,
        glas,
        wuerfel,
        gruenglas,
        olma: schrift('OLMA MESSEN', 1024, '#ffffff', '#1e6b3e'),
        museum: schrift('MUSEUM', 512, '#6a675f', '', 'bold 80px Georgia'),
        tonhalle: schrift('TONHALLE', 512, '#6a675f', '', 'bold 76px Georgia'),
        spital: schrift('KANTONSSPITAL', 1024, '#ffffff', '#2a5f8f'),
        blech: S(
          tex(128, 128, (g, f) => {
            f(0, 0, 128, 128, '#d8dcdd');
            for (let x = 0; x < 128; x += 8) {
              f(x, 0, 1.6, 128, '#8f9799');
              f(x + 1.6, 0, 1.4, 128, '#f2f5f5');
            }
            grain(g, 8);
          }),
          { roughness: 0.5, metalness: 0.2 },
        ),
      });
    }
    // Wand um d nach aussen schieben, wenn die vermessene Fläche vor der Grundlinie steht
    const vor = (w, d) => ({
      ...w,
      at: (m, y, e = 0) => w.at(m, y, e + d),
      add: (k, m, y, e, ...r) => w.add(k, m, y, e + d, ...r),
      face: (B, M, c, a, b, ya, yb, e = 0.05, su = 4, sv = su) =>
        w.face(B, M, c, a, b, ya, yb, e + d, su, sv),
    });
    const an = (w) => (k, m, Y, d, W, H, t, c, tilt) => w.add(k, m, Y - w.y0, d, W, H, t, c, tilt);
    const reihe = (w, step, fn, rand = 0) => {
      let n = Math.max(1, Math.round((w.l - rand) / step)),
        s = (w.l - rand) / n;
      for (let i = 0; i < n; i++) fn((i + 0.5) * s - (w.l - rand) / 2, i, n, s);
      return s;
    };
    const gurt = (w, A, Y, h, t, c) => A('part', 0, Y, t / 2 - 0.02, w.l + t * 0.9, h, t, c);
    const ort = (X, Z, fn) =>
      landmark(key(X, Z), (t, g) => {
        let B = placeBuilder();
        fn(t, materials(), B, g);
        B.flush(g, false);
      });
    // Haut über die ganze Wand, mit absoluten Höhen
    const haut = (w, B, M, c, a, b, d = 0.05, su = 4, sv = su) => {
      if (b > a + 0.03)
        w.face(
          B,
          M,
          c,
          -w.l / 2 - (d > 0.2 ? d : 0),
          w.l / 2 + (d > 0.2 ? d : 0),
          a - w.y0,
          b - w.y0,
          d,
          su,
          sv,
        );
    };
    // Bandfenster: dunkle Nische mit Pfosten
    const band = (w, A, Y, h, W, c = 0x5f7480, pf = 2.2, m0 = 0, pc = 0x34383a) => {
      A('pane', m0, Y, 0.09, W, h, 1, c);
      let n = Math.max(1, Math.round(W / pf));
      for (let i = 0; i <= n; i++) A('part', m0 - W / 2 + (i * W) / n, Y, 0.12, 0.12, h, 0.14, pc);
      A('part', m0, Y - h / 2 - 0.06, 0.16, W + 0.2, 0.14, 0.26, pc);
    };

    // Universität: Hauptgebäude von 1963, gestapelte Sichtbetonkuben mit weit ausladenden Brüstungen und tief liegenden Fenstern
    QUARTER_HOUSES['77480283'] = { wall: 0xb9b6ae, roof: 0x8a8780 }; // Hauptgebäude
    QUARTER_HOUSES['452838094'] = { wall: 0xb9b6ae, roof: 0x8a8780 }; // Aula
    QUARTER_HOUSES['77480247'] = { wall: 0xb9b6ae, roof: 0x8a8780 }; // Mensa
    QUARTER_HOUSES['77480279'] = { wall: 0xb9b6ae, roof: 0x8a8780 };
    QUARTER_HOUSES['253800885'] = { wall: 0xb9b6ae, roof: 0x8a8780 };
    const BT = 0xd6d2c8,
      BD = 0xa8a59c;
    function kubus(w, B, M, A, { fh = 4, brust = 1.25, tief = 0.55, pf = 3.6, sockel = 0 } = {}) {
      let { l, y0, y1 } = w,
        H = y1 - y0;
      if (l < 1) return;
      if (l < 2.6 || H < 2.2) {
        haut(w, B, M.beton, BT, y0, y1);
        return;
      }
      let n = Math.max(1, Math.round(H / fh)),
        g = H / n;
      for (let i = 0; i < n; i++) {
        let a = y0 + i * g,
          voll = i == 0 && sockel;
        // Brüstung vorgezogen, darüber Glas in der Tiefe mit Betonlisenen
        haut(w, B, M.beton, BT, a, voll ? a + g - 0.1 : a + brust, tief);
        if (voll) continue;
        A('part', 0, a + brust - 0.06, tief / 2, l + tief, 0.12, tief, BD);
        A('pane', 0, a + (brust + g) / 2, 0.06, l - 0.2, g - brust, 1, 0x6f838c);
        A('part', 0, a + g - 0.14, 0.2, l + 0.3, 0.28, 0.4, BD);
        reihe(w, pf, (m, j, k, s) => {
          A('part', m - s / 2, a + (brust + g) / 2, 0.2, 0.3, g - brust, 0.44, 0xc2beb4);
          A('part', m, a + (brust + g) / 2, 0.1, 0.07, g - brust, 0.1, 0x2e3335);
          A('part', m, a + g - 1, 0.1, s, 0.06, 0.1, 0x2e3335);
        });
      }
      haut(w, B, M.beton, BT, y1 - 0.2, y1 + 0.75, tief + 0.12);
      A('part', 0, y1 + 0.77, tief / 2 - 0.1, l + tief * 2 + 0.3, 0.08, tief + 0.6, 0x8d8a82);
    }
    ort(-177, -806, (t, M, B) => {
      for (let w of placeWalls(t, '77480283')) {
        let A = an(w),
          { l, y0, y1 } = w;
        if (y0 > 79) {
          // oberster Kubus: geschlossener Beton über einem zurückliegenden Fensterband
          if (l < 20) {
            haut(w, B, M.beton, BT, y0, y1);
            continue;
          }
          if (y1 > 87.4) {
            haut(w, B, M.beton, BT, 82.3, y1 + 0.5, 0.5, 5);
            A('part', 0, 82.26, 0.25, l + 1, 0.1, 0.6, BD);
            band(w, A, 81.2, 1.9, l - 1.2, 0x6f838c, 1.8);
          } else haut(w, B, M.beton, BT, y0, y1);
        } else if (y1 > 79) {
          let a = Math.max(y0, 74.1);
          if (y0 < 74) kubus({ ...w, y1: a, H: a - y0 }, B, M, A, { fh: 3.5 });
          haut(w, B, M.beton, BT, 77.9, 80.7, 1.15, 5);
          A('part', 0, 77.86, 0.6, l + 2.2, 0.12, 1.2, BD);
          A('pane', 0, (a + 77.9) / 2, 0.06, l - 0.4, 77.9 - a, 1, 0x6f838c);
          haut(w, B, M.beton, BT, a, a + 0.7, 0.5);
          reihe(w, 4.1, (m, i, n, s) => {
            A('part', m - s / 2, (a + 77.9) / 2, 0.5, 0.45, 77.9 - a, 0.95, 0xc2beb4);
            for (let q of [-0.25, 0.25])
              A('part', m + q * s, (a + 77.9) / 2, 0.1, 0.08, 77.9 - a, 0.1, 0x2e3335);
          });
          A('part', w.l / 2, (a + 77.9) / 2, 0.5, 0.45, 77.9 - a, 0.95, 0xc2beb4);
        } else kubus(w, B, M, A, { fh: 3.9, brust: 1.3, tief: 0.6 });
      }
      for (let w of placeWalls(t, '77480279')) kubus(w, B, M, an(w), { fh: 3.6 });
      for (let w of placeWalls(t, '452838094')) {
        let A = an(w);
        haut(w, B, M.beton, BT, w.y0, w.y1 + 0.5, 0.12, 5);
        if (w.l > 12) band(w, A, w.y1 - 1.1, 1.1, w.l - 2);
      }
      for (let w of placeWalls(t, '77480247')) kubus(w, B, M, an(w), { fh: 4.2, brust: 1.1, tief: 0.8 });
    });
    ort(-116, -793, (t, M, B) => {
      for (let w of placeWalls(t, '253800885')) kubus(w, B, M, an(w), { fh: 3.6 });
    });
    // Bibliothek (1989): dunkle Quarzitplatten, Fensterbänder, zwei Glaspyramiden auf dem Dach
    QUARTER_HOUSES['43334440'] = { wall: 0x77695c, roof: 0x6c6a66 };
    QUARTER_HOUSES['916392204'] = { wall: 0xdfe9ea, roof: 0xe4e8e6 };
    ort(-165, -914, (t, M, B) => {
      for (let w of placeWalls(t, '43334440')) {
        let A = an(w),
          { l, y0, y1 } = w;
        haut(w, B, M.platten, 0xffffff, y0, y1 + 0.5, 0.08, 4.6);
        A('part', 0, y1 + 0.5, 0.1, l + 0.2, 0.2, 0.5, 0x3a3632);
        if (l < 10) continue;
        let W = l * 0.62;
        band(w, A, y1 - 2.1, 1.5, W, 0x5f7480, 1.5, -l * 0.1);
        if (y1 - y0 > 6.5) band(w, A, y1 - 5.6, 1.5, W, 0x5f7480, 1.5, l * 0.08);
        A('part', l * 0.36, (y0 + y1) / 2, 0.05, 0.9, y1 - y0, 0.12, 0x23211f);
      }
      placeRoof(t, '43334440', B, (n) => (n[1] < 0.93 && n[1] > 0.2 ? [M.glas, 0xa8dcd6, 1.4] : null));
      // Square (2022): gestapelte Glaskuben von 10 m, nach oben zurückgestaffelt
      for (let w of placeWalls(t, '916392204')) {
        let { l, y0, y1 } = w,
          n = Math.max(1, Math.round(l / 10));
        if (l < 3) {
          haut(w, B, M.putz, 0xf1f4f2, y0, y1);
          continue;
        }
        for (let a = 70.5; a < y1 - 1; a += 4.95) {
          let lo = a < 71 ? y0 : Math.max(y0, a),
            hi = Math.min(y1, a + 4.95);
          if (hi < lo + 1) continue;
          let F = an(w);
          B.quad(
            M.wuerfel,
            0xffffff,
            w.at(-l / 2, lo - y0, 0.07),
            w.at(l / 2, lo - y0, 0.07),
            w.at(l / 2, hi - y0, 0.07),
            w.at(-l / 2, hi - y0, 0.07),
            [0, 0],
            [n, 0],
            [n, 0.5],
            [0, 0.5],
          );
          F('part', 0, hi, 0.05, l + 0.1, 0.34, 0.3, 0xf4f6f4);
        }
        let F = an(w);
        for (let i = 0; i <= n; i++)
          F('part', -l / 2 + (i * l) / n, (y0 + y1) / 2, 0.05, 0.2, y1 - y0, 0.3, 0xf4f6f4);
      }
    });
    // Runde Holzbänke auf dem Vorplatz
    ort(-165, -980, (t) => {
      for (let [X, Z] of [
        [-206, -951],
        [-203, -986],
      ]) {
        let y = game.ground(X, Z);
        if (game.districtSolid(X, Z)) continue;
        for (let i = 0; i < 8; i++) {
          let a = (i * PI) / 4;
          put('part', X + 1.9 * cos(a), y + 0.45, Z + 1.9 * sin(a), -a + PI / 2, 1.5, 0.09, 0.5, 0xb0552c);
          put('part', X + 1.9 * cos(a), y + 0.2, Z + 1.9 * sin(a), -a + PI / 2, 0.08, 0.42, 0.4, 0x6a7074);
        }
        t.trunks.push([X, Z, 2.1]);
      }
    });
    // Zentrales Institutsgebäude: dunkle Stahlrahmen, schräg gestelltes grünliches Glas
    QUARTER_HOUSES['56915671'] = { wall: 0x3a4044, roof: 0x77806a };
    ort(-47, -928, (t, M, B) => {
      for (let w of placeWalls(t, '56915671')) {
        let A = an(w),
          { l, y0, y1 } = w;
        if (l < 2) continue;
        let n = Math.max(1, Math.round((y1 - y0) / 3.5)),
          g = (y1 - y0) / n;
        for (let i = 0; i < n; i++) {
          let y = y0 + (i + 0.5) * g;
          A('part', 0, y0 + i * g + 0.18, 0.2, l, 0.42, 0.42, 0x3a4147);
          reihe(w, 1.55, (m, j, k, s) => {
            if (!j)
              w.face(
                B,
                M.gruenglas,
                0xffffff,
                -l / 2,
                l / 2,
                i * g + 0.35,
                i * g + g - 0.1,
                0.09,
                s * 4,
                g * 2,
              );
            A('part', m - s / 2, y + 0.15, 0.18, 0.13, g - 0.5, 0.34, 0x2a2f33);
          });
        }
        A('part', 0, y1 - 0.05, 0.25, l + 0.3, 0.7, 0.55, 0x434b51);
      }
    });

    // Olma Messen: helle Hallen mit Blech, Glasband und grünem Schild
    for (let id of ['42956419', '421083099', '421083104', '421083105', '125286600'])
      QUARTER_HOUSES[id] = { wall: 0xd3d6d4, roof: 0x8d9093 };
    function halle(t, M, B, id, c, schild) {
      let W = placeWalls(t, id),
        lang = W.filter((w) => w.street && w.l > 20)
          .sort((a, b) => b.l - a.l)
          .slice(0, schild || 0);
      for (let w of W) {
        let A = an(w),
          { l, y0, y1 } = w,
          H = y1 - y0;
        if (l < 1 || H < 1) continue;
        if (w.raised || l < 5 || H < 5) {
          haut(w, B, M.blech, c, y0, y1);
          A('part', 0, y1, 0.1, l + 0.1, 0.25, 0.35, 0x5a6165);
          continue;
        }
        let e = Math.min(y0 + 4.6, y1 - 1.5);
        haut(w, B, M.beton, 0xcac8c2, y0, y0 + 0.6, 0.1);
        haut(w, B, M.glas, 0xffffff, y0 + 0.6, e, 0.07, 2.6, e - y0);
        haut(w, B, M.blech, c, e, y1 + 0.7, 0.3, 4);
        A('part', 0, e, 0.2, l + 0.5, 0.22, 0.5, 0x4d5458);
        A('part', 0, y1 + 0.7, 0.2, l + 0.6, 0.22, 0.55, 0x4d5458);
        reihe(w, 5.2, (m, i, n, s) => {
          A('part', m - s / 2, (y0 + e) / 2, 0.2, 0.3, e - y0, 0.3, 0xd8dad8);
          if (i % 5 == 2) A('part', m, y0 + 1.5, 0.14, 2.6, 3, 0.2, 0x23292c);
        });
        if (H > 12) {
          let F = an(vor(w, 0.26));
          band(w, F, y1 - 2.2, 1.5, l * 0.84, 0x6f8894, 2.6);
          for (let m = -l / 2 + 2.6; m < l / 2; m += 5.2)
            F('part', m, (e + y1) / 2, 0.15, 0.22, y1 - e, 0.3, 0xbfc4c3);
        }
        let k = lang.indexOf(w);
        if (k >= 0) {
          let sw = Math.min(20, l * 0.45),
            sh = sw / 8,
            y = Math.min(y1 - 0.3 - sh, e + 1);
          B.quad(
            M.olma,
            0xffffff,
            w.at(-sw / 2, y - y0, 0.42),
            w.at(sw / 2, y - y0, 0.42),
            w.at(sw / 2, y - y0 + sh, 0.42),
            w.at(-sw / 2, y - y0 + sh, 0.42),
          );
          A('part', 0, y + sh / 2, 0.3, sw + 0.5, sh + 0.4, 0.2, 0x174f2f);
          if (k == 0)
            for (let q = -3; q <= 3; q++) {
              let p = w.at(q * 3.2, 0, 7),
                g0 = game.ground(p[0], p[2]);
              put('part', p[0], g0 + 4, p[2], 0, 0.1, 8, 0.1, 0xc9cdcf);
              put(
                'part',
                p[0],
                g0 + 6.4,
                p[2],
                w.rot,
                1.1,
                2.9,
                0.04,
                [0x1e6b3e, 0xffffff, 0xd8a92c][(q + 3) % 3],
              );
              t.trunks.push([p[0], p[2], 0.15]);
            }
        }
      }
    }
    ort(561, -838, (t, M, B) => {
      halle(t, M, B, '42956419', 0xe9ebe8, 2);
      halle(t, M, B, '421083105', 0xd6dad8, 1);
    });
    ort(411, -794, (t, M, B) => halle(t, M, B, '421083099', 0xdcd8cc, 2));
    ort(450, -864, (t, M, B) => halle(t, M, B, '421083104', 0xe2ded2, 1));
    ort(464, -749, (t, M, B) => halle(t, M, B, '125286600', 0xd6dad8, 1));

    // Kantonsspital: Hochhaus mit hellen Brüstungsbändern, dazu die Nachbarhäuser
    for (let id of [
      '480275859',
      '1309121837',
      '480275863',
      '480275862',
      '480275861',
      '480275864',
      '220600265',
      '480275860',
      '1329719837',
    ])
      QUARTER_HOUSES[id] = { wall: 0xe0ddd3, roof: 0x9a9c98 };
    for (let id of ['125286605', '125286570', '125286592'])
      QUARTER_HOUSES[id] = { wall: 0xe9dfc6, roof: 0x9a6248 };
    QUARTER_HOUSES['89580409'] = { wall: 0xe2dccb, roof: 0x8f5a48 };
    function spital(
      t,
      M,
      B,
      id,
      { c = 0xf0eee6, d = 0x5f7480, fh = 3.5, bh = 1.35, pf = 1.9, vor = 0.3, dach = 0.9, ecken = true } = {},
    ) {
      for (let w of placeWalls(t, id)) {
        let A = an(w),
          { l, y0, y1 } = w,
          H = y1 - y0;
        if (l < 1.2 || H < 1) continue;
        let n = Math.max(1, Math.round(H / fh)),
          g = H / n;
        if (l < 2.6) {
          haut(w, B, M.putz, c, y0, y1);
          continue;
        }
        for (let i = 0; i < n; i++) {
          let a = y0 + i * g;
          haut(w, B, M.putz, c, a, a + bh, vor, 6);
          A('part', 0, a + bh, vor / 2, l + vor * 2, 0.06, vor, 0xb9bab4);
          haut(w, B, M.glas, 0xffffff, a + bh, a + g, 0.07, pf, g - bh);
        }
        if (l > 6)
          reihe(w, 7.6, (m, i, k, s) => {
            if (i) A('part', m - s / 2, (y0 + y1) / 2, vor / 2, 0.35, H, vor + 0.14, 0xdad8d0);
          });
        if (ecken)
          for (let s of [-1, 1])
            A('part', s * (l / 2 - 0.3), (y0 + y1) / 2, vor / 2 + 0.02, 0.7, H, vor + 0.06, c);
        haut(w, B, M.putz, c, y1 - 0.1, y1 + dach, vor + 0.06, 6);
        A('part', 0, y1 + dach, vor / 2, l + vor * 2 + 0.1, 0.1, vor + 0.5, 0x8f918d);
      }
    }
    ort(779, -702, (t, M, B) => {
      spital(t, M, B, '480275864', { fh: 3.3, bh: 1.5 });
      spital(t, M, B, '480275862');
      // Blaues Schild mit weissem Kreuz oben am Hochhaus
      let w = placeWalls(t, '480275864').find((w) => w.l > 15 && w.y1 > 60 && w.y0 < 0);
      if (w) {
        let y = 62.2 - w.y0;
        w.add('part', 0, y, 0.5, 3.6, 3.6, 0.2, 0x2a5f8f);
        w.add('part', 0, y, 0.62, 2.4, 0.75, 0.12, 0xffffff);
        w.add('part', 0, y, 0.62, 0.75, 2.4, 0.12, 0xffffff);
      }
    });
    ort(730, -637, (t, M, B) => {
      spital(t, M, B, '480275861', { fh: 3.3, bh: 1.5 });
      spital(t, M, B, '480275863');
      spital(t, M, B, '480275860');
    });
    ort(752, -770, (t, M, B) => {
      spital(t, M, B, '480275859', { c: 0xf3f2ee, d: 0x6f8795, bh: 0.9, vor: 0.16 });
      spital(t, M, B, '1309121837', { bh: 1.1 });
      spital(t, M, B, '220600265');
      let w = placeWalls(t, '480275859').find((w) => w.l > 28 && w.y0 < -11);
      if (w) {
        let a = -10.2 - w.y0;
        B.quad(
          M.spital,
          0xffffff,
          w.at(-9, a + 2.2, 0.5),
          w.at(9, a + 2.2, 0.5),
          w.at(9, a + 4.4, 0.5),
          w.at(-9, a + 4.4, 0.5),
        );
        w.add('part', 0, a + 1.7, 2.4, 12, 0.3, 4.8, 0xf3f2ee);
        for (let m of [-5, 5]) w.add('part', m, a - 0.1, 4.2, 0.3, 3.6, 0.3, 0xc9ccca);
      }
    });
    ort(758, -573, (t, M, B) =>
      spital(t, M, B, '1329719837', { c: 0xf6f5f1, fh: 3.6, bh: 0.85, vor: 0.14, pf: 1.5, ecken: false }),
    );

    // Theater St. Gallen (1968): gefaltete Kuben aus Sichtbeton mit wenigen tiefen Fenstern; gegen die Museumstrasse
    // ein offener Gang auf Pfeilern mit bepflanzter Brüstung
    QUARTER_HOUSES['33118383'] = { wall: 0xc6c4bd, roof: 0xa3a19a };
    ort(264, -278, (t, M, B) => {
      const C = 0xf1efe9,
        W = placeWalls(t, '33118383'),
        PINK = [0xd98fb8, 0xc873a4, 0xe8b4cf];
      // Tiefes Fenster: dunkle Öffnung mit schrägen Leibungen
      const tief = (w, A, m, Y, b, h) => {
        A('part', m, Y, 0.07, b, h, 0.14, 0x1b2226);
        A('pane', m, Y, 0.15, b - 0.3, h - 0.3, 1, 0x4f6068);
        A('part', m - b / 2 - 0.12, Y, 0.2, 0.24, h + 0.5, 0.4, 0xb5b3ac);
        A('part', m + b / 2 + 0.12, Y, 0.2, 0.24, h + 0.5, 0.4, 0xd3d1ca);
        A('part', m, Y + h / 2 + 0.12, 0.28, b + 0.5, 0.24, 0.56, 0xa9a7a0);
        A('part', m, Y - h / 2 - 0.1, 0.2, b + 0.5, 0.2, 0.4, 0xdad8d1);
      };
      for (let w of W) {
        let A = an(w),
          { l, y0, y1 } = w;
        if (l < 0.4) continue;
        let dir = Math.round(((Math.atan2(sin(w.rot), -cos(w.rot)) * 180) / PI + 360) % 360),
          gang = Math.abs(dir - 239) < 4 && !w.raised && l > 12 && w.cx < 250;
        haut(w, B, M.beton, C, gang ? y0 + 3.5 : y0, y1 + 0.25, 0.06, 5);
        if (l > 2) A('part', 0, y1 + 0.28, 0.05, l + 0.1, 0.1, 0.4, 0x9d9b94);
        if (gang) {
          let u = w.y0 + 3.3;
          // Rückwand mit Glastüren, Decke, Pfeiler und Blumentrog
          A('part', 0, u - 1.7, 0.02, l, 3.4, 0.06, 0x20262a);
          A('pane', 0, u - 1.9, 0.06, l - 0.6, 2.7, 1, 0x55656c);
          reihe(w, 1.7, (m, i, n, s) => A('part', m - s / 2, u - 1.7, 0.1, 0.12, 3.3, 0.1, 0x6b5a46));
          A('part', 0, u + 0.1, 1.6, l + 0.02, 0.25, 3.2, 0x9f9d96);
          A('part', 0, u + 0.75, 3.2, l + 0.02, 1.5, 0.3, 0xd0cec7);
          haut(w, B, M.beton, C, u, u + 1.52, 3.37, 5);
          reihe(w, 3.4, (m) => {
            A('part', m, u - 1.9, 3, 0.55, 4.2, 0.55, 0xc4c2bb);
            let p = w.at(m, 0, 3);
            t.trunks.push([p[0], p[2], 0.3]);
          });
          let r = dice(w.cx * 10);
          for (let m = -l / 2 + 0.3; m < l / 2; m += 0.42) {
            A(
              'laub',
              m,
              u + 1.65 + r() * 0.25,
              3.05 + r() * 0.35,
              0.9,
              0.75,
              0.9,
              [0x3f6a2c, 0x4f7d34, 0x35591f][Math.floor(r() * 3)],
            );
            A(
              'laub',
              m + r() * 0.3,
              u + 1.35 - r() * 0.45,
              3.5,
              0.55,
              0.5,
              0.5,
              r() < 0.5 ? 0x4f7d34 : 0x3f6a2c,
            );
            if (r() < 0.75)
              A('laub', m, u + 1.75 + r() * 0.35, 3.4, 0.34, 0.3, 0.3, PINK[Math.floor(r() * 3)]);
          }
          for (let m = -l / 2 + 1.5; m < l / 2; m += 3.4)
            A('part', m, u - 0.05, 1.7, 0.3, 0.08, 0.3, 0xffe2a0);
          if (y1 > u + 2.6) band(w, A, y1 - 1.1, 1, l * 0.7, 0x8a7a58, 1.9);
        } else if (y1 > 20 && y1 - y0 > 9 && l > 6 && Math.abs(dir - 119) > 4) {
          if (l > 12) tief(w, A, l * 0.22, y0 + 2.6, 1.6, 1.2);
        } else if (w.raised && y1 - y0 < 5 && l > 7)
          band(w, A, y0 + 1.2, 1.1, l * 0.72, 0x8a7a58, 2, l * 0.06);
        else if (!w.raised && l > 6) {
          tief(w, A, -l * 0.22, y0 + 2.2, 1.6, 1.5);
          if (y1 - y0 > 8) {
            tief(w, A, l * 0.2, y0 + 6, 1.3, 1.1);
            tief(w, A, l * 0.2, y0 + 9.4, 1.3, 1.1);
          }
        }
      }
      // Kleine Aufbauten auf dem Bühnenturm
      put('part', 262, 25.2, -280, 1.05, 7, 2.6, 4, 0xbcbab3);
      put('part', 268, 24.8, -274, 1.05, 1.2, 2, 1.2, 0xa9a7a0);
    });

    // Klassisches Fenster: Gewände, Flügel und je nach Art Giebel, Bogen oder Gebälk
    const fenster = (A, m, Y, W, H, c, art, holz = 0xf4f1ea) => {
      if (art == 'bogen') {
        A('arch', m, Y, 0.06, W, H / 1.9, 1, 0xcfd8dc);
        A('rund', m, Y, 0, W, H / 1.9, 1.2, c);
        A('part', m, Y, 0.1, 0.07, H * 0.9, 0.06, holz);
        A('part', m, Y + H * 0.16, 0.1, W, 0.07, 0.06, holz);
        return;
      }
      A('pane', m, Y, 0.07, W, H, 1, 0xcfd8dc);
      A('frame', m, Y, 0.05, W, H, 1, c);
      A('sash', m, Y, 0.07, W, H, 1, holz);
      if (art == 'giebel') {
        A('part', m, Y + H / 2 + 0.25, 0.14, W * 1.5, 0.16, 0.4, c);
        for (let s of [-1, 1])
          A('part', m + s * W * 0.38, Y + H / 2 + 0.56, 0.14, W * 0.86, 0.14, 0.4, c, -s * 0.42);
      }
      if (art == 'sims') A('part', m, Y + H / 2 + 0.22, 0.14, W * 1.45, 0.24, 0.4, c);
    };
    // Statue in einer Nische
    const nische = (A, m, Y, c) => {
      A('nische', m, Y, 0.06, 1.1, 1.5, 1, 0xa9977c);
      A('rund', m, Y, 0, 1.1, 1.5, 1.3, c);
      A('kugel', m, Y - 0.45, 0.22, 0.5, 1.2, 0.42, 0xb89a72);
      A('kugel', m, Y + 0.35, 0.22, 0.42, 0.7, 0.36, 0xb89a72);
      A('kugel', m, Y + 0.85, 0.24, 0.25, 0.3, 0.26, 0xb89a72);
    };

    // Kunstmuseum (1877): Neurenaissance mit Bossensockel, Pilastern, Statuen und Giebel, Eingang gegen den Stadtpark
    QUARTER_HOUSES['125066644'] = { wall: 0xe4e1d8, roof: 0x8b8f90 };
    ort(346, -368, (t, M, B) => {
      const C = 0xf3f0e7,
        C2 = 0xd2cec3;
      for (let w of placeWalls(t, '125066644')) {
        let mitte = w.l > 13 && w.ridge > 6.5;
        if (mitte) w = vor(w, 0.35);
        let A = an(w),
          { l, y0, y1 } = w,
          Z = -1.2,
          Au = (k, m, Y, d, ...r) => A(k, m, Y, d + 0.14, ...r);
        if (l < 0.6) continue;
        haut(w, B, M.bossen, C2, y0, Z, 0.14, 2.6, 1.3);
        haut(w, B, M.putz, mitte ? 0xdcd9cf : 0xe9e6dd, Z, y1, 0.05);
        for (let [Y, h, d] of [
          [y0 + 0.35, 0.7, 0.4],
          [Z, 0.45, 0.45],
          [Z + 0.75, 0.2, 0.25],
          [4.35, 0.3, 0.3],
          [5.35, 0.5, 0.75],
        ])
          if (Y < y1) gurt(w, A, Y, h, d, C);
        if (l > 3) reihe(w, 0.7, (m) => A('part', m, 5.05, 0.2, 0.22, 0.2, 0.55, C));
        if (l < 2.4) continue;
        for (let s of [-1, 1]) {
          A('part', s * (l / 2 - 0.4), 2, 0.12, 0.7, 5, 0.3, C);
          A('part', s * (l / 2 - 0.4), 4.1, 0.14, 0.85, 0.35, 0.4, C);
        }
        if (mitte) {
          let eingang = w.cx < 330;
          for (let m of [-4.8, -1.6, 1.6, 4.8]) {
            if (eingang && Math.abs(m) < 2)
              (Au('tor', m, y0 + 2.1, 0.1, 1.7, 2, 1, 0xd8b48a), Au('rund', m, y0 + 2.1, 0, 1.7, 2, 1.4, C));
            else fenster(Au, m, y0 + 2.5, 1.5, 3, C, 'bogen', 0xb07a48);
          }
          for (let m = -4.5; m <= 4.6; m += 3)
            for (let q of [-0.55, 0.55]) fenster(A, m + q, 1.9, 0.85, 3.4, C, '', 0xb07a48);
          for (let m = -6; m <= 6.1; m += 3) A('part', m, 2, 0.18, 0.5, 4.5, 0.35, C);
          if (eingang)
            for (let i = 0; i < 4; i++)
              A('part', 0, y0 + 0.12 + i * 0.16, 2 - i * 0.4, 8.5 - i * 0.5, 0.24, 2.6 - i * 0.4, 0xcac6bb);
          B.quad(
            M.museum,
            0xffffff,
            w.at(-2.6, 4.55 - y0, 0.4),
            w.at(2.6, 4.55 - y0, 0.4),
            w.at(2.6, 5.2 - y0, 0.4),
            w.at(-2.6, 5.2 - y0, 0.4),
          );
          // Dreiecksgiebel mit Akroterion
          let g = 2.3;
          B.tri(
            M.putz,
            0xe4e0d5,
            w.at(-l / 2, 5.6 - y0, 0.35),
            w.at(l / 2, 5.6 - y0, 0.35),
            w.at(0, 5.6 + g - y0, 0.35),
            [0, 0],
            [3, 0],
            [1.5, 1],
          );
          for (let s of [-1, 1])
            A(
              'part',
              (s * l) / 4,
              5.7 + g / 2,
              0.3,
              hypot(l / 2, g) + 0.4,
              0.35,
              0.9,
              C,
              -s * Math.atan2(g, l / 2),
            );
          A('kugel', 0, 6.3, 0.4, 2.2, 0.8, 0.3, C2);
          A('kugel', 0, 5.7 + g + 0.5, 0.3, 0.6, 1, 0.5, 0x9a8f78);
        } else if (l < 7.5 && Math.abs(w.cx - 345) > 25 && (w.cx < 330 || w.cx > 364) && l > 5.5) {
          nische(A, 0, 1.9, C);
          fenster(Au, 0, y0 + 2.5, 1.2, 2.6, C, 'bogen', 0xb07a48);
        } else {
          reihe(
            w,
            3.1,
            (m) => {
              fenster(A, m, 1.9, 1.35, 2.9, C, l > 11 ? 'giebel' : 'sims', 0x8a5f3c);
              fenster(Au, m, y0 + 2.5, 1.3, 2.5, C, 'bogen', 0x8a5f3c);
            },
            1,
          );
        }
      }
    });

    // Kirchhoferhaus an der Ecke Museumstrasse/Blumenaustrasse: Sandstein, abgeschrägte Ecke, Bossen im Erdgeschoss, vergitterte Kellerfenster.
    // Es ist nur ein Teil der Häuserzeile 260765631; seine Wände verlieren die Standardfassade, die übrige Zeile behält sie
    ort(275, -365, (t, M, B) => {
      const C = 0xd8cfb6,
        C2 = 0xc9c0a8,
        C3 = 0xe0d8c1,
        H = 0.25;
      let haus = t.houses.find(
        (h) =>
          h.id == '260765631' &&
          h.p.some((w) => hypot(w[0] / 100 + t.cx - 255.7, w[1] / 100 + t.cz + 359.8) < 1),
      );
      if (!haus) return;
      let vorn = (w) => {
          let x = (w[0] + w[2]) / 200 + t.cx,
            z = (w[1] + w[3]) / 200 + t.cz;
          return z > -366 && x < 289 && !(x > 266.5 && z < -368);
        },
        rest = haus.p.filter((w) => !vorn(w));
      if (rest.length == haus.p.length) return;
      haus.p = rest;
      // Blumenaustrasse, Ecke, Museumstrasse
      let Y = -6.9,
        O = 5.75,
        W = [
          [255.7, -359.8, 263.2, -350.55, 4],
          [263.2, -350.55, 266.2, -350.3, 1],
          [266.2, -350.3, 289.25, -369.7, 9],
        ];
      W.forEach(([a, b, c, d, n], k) => {
        let w = vor(placeFrame(a, b, c, d, Y, O), H),
          A = an(w),
          l = w.l,
          s = l / n;
        haut(w, B, M.bossen, C2, Y, -4.4, 0.12, 2.6, 1.3);
        haut(w, B, M.bossen, C, -4.4, 0, 0.06, 3.2, 1.1);
        haut(w, B, M.putz, C3, 0, O, 0.03);
        for (let [y, h, t2] of [
          [-4.45, 0.28, 0.3],
          [0, 0.3, 0.34],
          [0.45, 0.12, 0.16],
          [4.55, 0.16, 0.18],
          [5.25, 0.2, 0.3],
          [5.7, 0.34, 0.75],
        ])
          gurt(w, A, y, h, t2, C);
        reihe(w, 0.55, (m) => A('part', m, 5.44, 0.2, 0.24, 0.2, 0.36, C3));
        for (let i = 0; i < n; i++) {
          let m = (i + 0.5) * s - l / 2;
          if (k == 2 && i == n - 1) {
            A('tor', m, -4.9, 0.36, 1.9, 3.5, 1, 0x9a6a48);
            A('rund', m, -4.9, 0.28, 1.9, 3.5, 1.4, C);
          } else {
            A('pane', m, -5.45, 0.16, 1.15, 0.8, 1, 0x39424a);
            A('sturz', m, -4.95, 0.16, 1.5, 0.25, 0.3, C);
            for (let q of [-0.4, -0.2, 0, 0.2, 0.4]) A('part', m + q, -5.45, 0.22, 0.04, 0.8, 0.05, 0x23272a);
            fenster(A, m, -2.3, k == 1 ? 1.45 : 1.2, 2.5, C, 'sims', 0x6b4b35);
          }
          fenster(A, m, 2.25, k == 1 ? 1.45 : 1.15, 2.6, C, 'sims', 0x6b4b35);
        }
        for (let e of [-1, 1]) {
          A('part', e * (l / 2 - 0.02), -3.3, -0.02, 0.62, 7.2, 0.34, C2);
          A('part', e * (l / 2 - 0.02), 2.8, -0.04, 0.56, 5.7, 0.28, C3);
        }
      });
      let schrift = (k, m, b) => {
        let [a, z, c, d] = W[k],
          w = vor(placeFrame(a, z, c, d, Y, O), H);
        B.quad(
          M.museum,
          0xffffff,
          w.at(m - b, 4.05, 0.13),
          w.at(m + b, 4.05, 0.13),
          w.at(m + b, 4.6, 0.13),
          w.at(m - b, 4.6, 0.13),
        );
      };
      schrift(0, 2.98, 0.8);
      schrift(2, -11.73, 0.85);
      placeRoof(t, haus, B, (n, y) => (n[1] > 0.15 && y > 5 ? [M.platten, 0x6a6462] : null));
      // Steiler Schieferhang vor dem zurückgesetzten Dachgeschoss: [unten x,z, oben x,y,z]
      let D = [
          [255.5, -360.1, 256.2, 8.45, -360.4],
          [263.1, -350.3, 263.2, 8.45, -351.5],
          [266.3, -350, 265.3, 8.45, -351.25],
          [277.9, -359.75, 276.7, 8.45, -360.3],
          [289.45, -369.45, 288.2, 8.75, -371.1],
        ],
        u = 0;
      for (let k = 1; k < D.length; k++) {
        let [a, b, c, y, d] = D[k - 1],
          [e, f, g, h, i] = D[k],
          v = u + hypot(e - a, f - b) / 2.4;
        B.quad(
          M.platten,
          0x6a6462,
          [a, 5.86, b],
          [e, 5.86, f],
          [g, h, i],
          [c, y, d],
          [u, 0],
          [v, 0],
          [v, 1.2],
          [u, 1.2],
        );
        u = v;
      }
    });

    // Tonhalle (1909): heller Saalbau mit rundem Eingangsrisalit, grossen Bogenfenstern und Mansarddach.
    // Sie steht in der Altstadt (measured.js), HAND in market-houses.js nimmt ihr die Standardfassade
    if (HAND['33118382']) {
      let B = placeBuilder(),
        M = materials(),
        C = 0xf1eadb,
        C2 = 0xd9d0bd,
        C3 = 0xe9e0cf,
        halle = collect('tonhalle', (g) => {
          let ring = (A, m, Y, b, h, c, art) => {
            fenster(A, m, Y, b, h, c, 'bogen');
            for (let s of [-1, 1]) A('part', m + (s * b) / 6, Y, 0.1, 0.06, h * 0.92, 0.05, 0xf4f1ea);
            A('part', m, Y + h / 2 + 0.15, 0.16, 0.5, 0.6, 0.4, c);
            if (art) A('part', m, Y - h / 2 - 0.35, 0.2, b * 1.25, 0.5, 0.45, c);
          };
          for (let h of measured.houses)
            if (h[0] == '33118382')
              for (let q of h[6]) {
                let w = placeFrame(...q.slice(0, 7), !!q[7], !!q[8]),
                  A = an(w),
                  { l, y0, y1 } = w;
                if (l < 1.5) continue;
                let dach = w.raised && y0 < 0;
                if (dach) {
                  // Glasdach der Terrasse gegen den Park
                  haut(w, B, M.putz, C, y0, y1, 0.05);
                  reihe(
                    w,
                    3.2,
                    (m) => {
                      for (let s of [-0.7, 0.7]) fenster(A, m + s, (y0 + y1) / 2 + 0.3, 1.1, 2, C2, '');
                    },
                    1,
                  );
                  gurt(w, A, y1 - 0.15, 0.35, 0.4, C);
                  continue;
                }
                haut(w, B, M.putz, C, Math.max(y0, w.raised ? y0 : y0 + 1), y1, 0.05);
                if (!w.raised) {
                  haut(w, B, M.bossen, C2, y0, y0 + 1, 0.16, 2.6, 1.3);
                  haut(w, B, M.bossen, 0xf4ecdc, y0 + 1, Math.min(y1, -0.6), 0.1, 2.6, 1.3);
                  if (y1 > 0) gurt(w, A, -0.5, 0.35, 0.4, C);
                }
                gurt(w, A, y1 - 0.5, 0.3, 0.35, C2);
                gurt(w, A, y1 - 0.1, 0.4, 0.75, C);
                if (l < 2.5) continue;
                for (let s of [-1, 1])
                  if (y1 > 3)
                    A(
                      'part',
                      s * (l / 2 - 0.35),
                      (Math.max(y0, -0.3) + y1 - 0.5) / 2,
                      0.16,
                      0.6,
                      y1 - 0.5 - Math.max(y0, -0.3),
                      0.3,
                      C2,
                    );
                if (y1 < 0) {
                  reihe(w, 2.6, (m) => {
                    A('pane', m, (y0 + y1) / 2, 0.18, 2.2, y1 - y0 - 0.8, 1, 0xc4d0d4);
                    A('part', m - 1.3, (y0 + y1) / 2, 0.2, 0.2, y1 - y0, 0.24, C);
                  });
                  let z = y1 + 0.1;
                  B.quad(
                    M.putz,
                    0xfaf8f2,
                    w.at(-l / 2, z - y0, 0),
                    w.at(l / 2, z - y0, 0),
                    w.at(l / 2, z - y0 - 1, 3.6),
                    w.at(-l / 2, z - y0 - 1, 3.6),
                  );
                  A('part', 0, z - 1.1, 3.5, l, 0.5, 0.1, 0xf6f3ea);
                  for (let s of [-1, 0, 1])
                    A('part', s * (l / 2 - 0.2), (z - 1 + y0) / 2, 3.4, 0.1, z - 1 - y0, 0.1, 0x55595a);
                } else if (w.raised && l > 12)
                  reihe(w, 3.5, (m) => ring(A, m, (y0 + y1) / 2 - 0.1, 1.7, 2.9, C2));
                else if (l > 6.5 && !w.raised) {
                  ring(A, 0, 2.6, 2.8, 4.4, C2, 1);
                  fenster((k, m, Y, d, ...r) => A(k, m, Y, d + 0.12, ...r), 0, y0 + 2, 1.7, 2.9, C2, 'bogen');
                  // geschwungener Giebel über den Eckbauten
                  if (l < 8.8) {
                    B.quad(
                      M.putz,
                      C,
                      w.at(-l * 0.36, y1 - y0, 0.1),
                      w.at(l * 0.36, y1 - y0, 0.1),
                      w.at(l * 0.3, y1 - y0 + 1.5, 0.1),
                      w.at(-l * 0.3, y1 - y0 + 1.5, 0.1),
                    );
                    A('sturz', 0, y1 - 0.1, 0.05, l * 0.72, l * 0.5, 2.4, C3);
                    A('auge', 0, y1 + 0.9, 0.14, 1.5, 1.2, 1, 0xb9c4c8);
                    A('augenring', 0, y1 + 0.9, 0.1, 1.5, 1.2, 2, C2);
                  }
                } else if (l > 12)
                  reihe(w, 3.4, (m) => {
                    fenster(A, m, 3, 1.4, 2.8, C2, 'sims');
                    fenster(
                      (k, mm, Y, d, ...r) => A(k, mm, Y, d + 0.12, ...r),
                      m,
                      y0 + 2.6,
                      1.3,
                      2.2,
                      C2,
                      '',
                    );
                  });
                else if (l > 2.5 && !w.raised) {
                  fenster(A, 0, 3, 1, 1.9, C2, 'sims');
                  fenster((k, mm, Y, d, ...r) => A(k, mm, Y, d + 0.12, ...r), 0, y0 + 2.6, 0.9, 1.7, C2, '');
                }
              }
          // Runder Risalit: drei Achsen auf dem Bogen um (224.3,-342.7), Radius 13
          let achse = (grad, r) => {
              let a = (grad * PI) / 180,
                X = 224.3 + r * sin(a),
                Z = -342.7 - r * cos(a),
                U = cos(a) * 0.5,
                V = sin(a) * 0.5;
              return placeFrame(X + U, Z + V, X - U, Z - V, -4.6, 10.2);
            },
            grund = -4.6;
          // Haut des Risalits und Gesimse in schmalen Feldern
          for (let g1 = 110; g1 < 172; g1 += 6.2) {
            let w = achse(g1 + 3.1, 13.05);
            w.l = 1.44;
            let A = an(w);
            haut(w, B, M.bossen, 0xf4ecdc, grund, -0.5, 0.06, 2.6, 1.3);
            haut(w, B, M.putz, C, -0.5, 9.6, 0.05);
            for (let [Y, h, d, c] of [
              [grund + 0.4, 0.8, 0.5, C2],
              [-0.4, 0.45, 0.6, C],
              [7.2, 0.35, 0.5, C2],
              [7.9, 0.6, 1, C],
              [9.6, 0.3, 0.4, C2],
            ])
              A('part', 0, Y, d / 2, 1.56, h, d, c);
            A('part', 0, 8.9, 0.1, 0.9, 1.1, 0.15, C3);
          }
          for (let g1 of [120, 141, 162]) {
            let w = achse(g1, 13.12),
              A = an(w);
            ring(A, 0, 3.4, 2.9, 6.2, C2, 1);
            A('tor', 0, grund + 2, 0.16, 2, 1.9, 1, 0xa88a6a);
            A('rund', 0, grund + 2, 0.05, 2, 1.9, 2.2, C2);
            // Vordach aus Glas und Eisen, Treppe
            for (let i = -3; i <= 3; i++) {
              let a = i * 0.36;
              A('part', sin(a) * 1.9, grund + 3.9 + cos(a) * 0.7, 1.2, 0.75, 0.05, 2.3, 0x8fa3a8, -a * 0.7);
            }
            for (let s of [-1, 1]) A('part', s * 1.9, grund + 3.9, 1.2, 0.07, 0.07, 2.3, 0x2c3133);
            for (let i = 0; i < 5; i++)
              A(
                'part',
                0,
                grund + 0.1 + i * 0.17 - 0.3,
                2.6 - i * 0.35,
                4.4 - i * 0.25,
                0.2,
                3 - i * 0.4,
                0xbdb6a6,
              );
          }
          for (let g1 of [110.5, 130.5, 151.5, 171.5]) {
            let w = achse(g1, 13.05),
              A = an(w);
            A('part', 0, 3.5, 0.25, 0.75, 7.4, 0.5, C2);
            A('part', 0, 6.8, 0.35, 1, 0.7, 0.7, C);
            A('kugel', 0, 8.4, 0.5, 0.9, 0.7, 0.4, C3);
          }
          // Krönender Rundgiebel mit Ovalfenster und Aufschrift
          {
            let w = achse(141, 13.3),
              A = an(w),
              n = 14,
              P = (i) => {
                let a = (PI * i) / n;
                return [-3.9 * cos(a), 8.1 + 4.7 * sin(a)];
              };
            for (let i = 0; i < n; i++) {
              let [a, b] = P(i),
                [c, d] = P(i + 1);
              B.quad(
                M.putz,
                C,
                w.at(a, 8 - w.y0, 0.1),
                w.at(c, 8 - w.y0, 0.1),
                w.at(c, d - w.y0, 0.1),
                w.at(a, b - w.y0, 0.1),
              );
              let L = hypot(c - a, d - b);
              A('part', (a + c) / 2, (b + d) / 2, 0.3, L + 0.14, 0.5, 1, C2, atan2(d - b, c - a));
            }
            A('auge', 0, 10.3, 0.2, 2.6, 1.7, 1, 0xb9c8d0);
            A('augenring', 0, 10.3, 0.14, 2.6, 1.7, 2.6, C2);
            for (let s of [-1, 1]) for (let y of [9, 9.8]) A('kugel', s * 2.5, y, 0.25, 1, 0.8, 0.5, C3);
            A('kugel', 0, 12.2, 0.5, 1.2, 1, 0.6, C3);
            B.quad(
              M.tonhalle,
              0xffffff,
              w.at(-2, 8.25 - w.y0, 0.5),
              w.at(2, 8.25 - w.y0, 0.5),
              w.at(2, 8.95 - w.y0, 0.5),
              w.at(-2, 8.95 - w.y0, 0.5),
            );
          }
          // Dachreiter
          put('part', 214.5, 15.4, -352, 0.68, 1.4, 2, 1.4, 0x4a4f52);
          put('hip', 214.5, 16.3, -352, 0.68, 1.6, 1.3, 1.6, 0x3f4447);
          B.flush(g, false);
        });
      S.add(halle);
      coreParts.push(halle);
    }
  }
}
