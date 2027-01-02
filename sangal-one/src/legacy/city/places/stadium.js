// SANGAL ONE · Fussballstadion in Winkeln (grün-weiss) mit Einkaufsarena im Sockel, begehbar bis aufs Spielfeld
// Das vermessene Haus wird ausgeblendet, das Stadion hier auf demselben Grundriss neu gebaut: Süden zur Zürcher Strasse
// mit schräg ausladender Tribüne über dem Betonsockel, Norden mit blauer Glasfassade, dunkles Ringdach über offenem Spalt.
import * as T from 'three';
import { game } from '../../core/state.js';
import { PI, atan2, box, cos, grain, hypot, mesh, rand, sin, tex } from '../../core/renderer.js';
import { dice, plasterTex, put, shopGlasses } from '../facades.js';
import { QUARTER_HOUSES, boxMat, landmark } from '../district-build.js';
import { districts } from '../districts.js';
import { bodyGeo, shirtGeo, trousers } from '../../people/people.js';
import { slat } from '../../core/parts.js';

export const placeBuilder = () => {
  let lots = new Map(),
    C = new Map(),
    col = (c) => C.get(c) || (C.set(c, new T.Color(c)), C.get(c));
  let tri = (M, c, A, B, D, a, b, d) => {
    let L = lots.get(M);
    if (!L) lots.set(M, (L = { p: [], u: [], c: [] }));
    let k = col(c);
    for (let [q, w] of [
      [A, a],
      [B, b],
      [D, d],
    ]) {
      L.p.push(...q);
      L.u.push(...w);
      L.c.push(k.r, k.g, k.b);
    }
  };
  let quad = (M, c, A, B, C2, D, a = [0, 0], b = [1, 0], c2 = [1, 1], d = [0, 1]) => {
    tri(M, c, A, B, C2, a, b, c2);
    tri(M, c, A, C2, D, a, c2, d);
  };
  return {
    tri,
    quad,
    flush(group, shadow = true) {
      let out = [];
      for (let [M, L] of lots) {
        let g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(L.p, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(L.u, 2));
        g.setAttribute('color', new T.Float32BufferAttribute(L.c, 3));
        g.computeVertexNormals();
        let o = mesh(g, M, 0, 0, 0, group);
        o.castShadow = shadow && !M.transparent;
        out.push(o);
      }
      lots.clear();
      return out;
    },
  };
};
export const placeFrame = (X, Z, U, V, y0, y1, ridge = y1, street = false, raised = false) => {
  let l = hypot(U - X, V - Z),
    rot = atan2(Z - V, U - X),
    at = (m, y, d = 0) => [
      (X + U) / 2 + m * cos(rot) + d * sin(rot),
      y0 + y,
      (Z + V) / 2 - m * sin(rot) + d * cos(rot),
    ];
  return {
    X,
    Z,
    U,
    V,
    l,
    y0,
    y1,
    ridge,
    H: y1 - y0,
    rot,
    street,
    raised,
    cx: (X + U) / 2,
    cz: (Z + V) / 2,
    at,
    add: (k, m, y, d, w, h, T2, c, tilt) => put(k, ...at(m, y, d), rot, w, h, T2, c, tilt),
    face: (B, M, c, a, b, ya, yb, d = 0.05, su = 4, sv = su) =>
      B.quad(
        M,
        c,
        at(a, ya, d),
        at(b, ya, d),
        at(b, yb, d),
        at(a, yb, d),
        [a / su, ya / sv],
        [b / su, ya / sv],
        [b / su, yb / sv],
        [a / su, yb / sv],
      ),
  };
};
export const placeWalls = (t, id) => {
  let h = t.houses.find((h) => h.id == id);
  if (!h) return [];
  h.s = 'small';
  return h.p.map((w) => {
    let v = w.map((v, k) => (k < 4 ? v / 100 + (k % 2 ? t.cz : t.cx) : k < 7 ? v / 100 : v));
    return placeFrame(...v.slice(0, 7), !!(v[7] & 1), !!(v[7] & 2));
  });
};
export const placeMat = (map, o = {}) =>
  new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.9, ...o });
export function setup() {
  {
    const Y0 = -11.65,
      CX = -5387.22,
      CZ = 1796.02,
      ANG = (23 * PI) / 180,
      CO = cos(ANG),
      SI = sin(ANG);
    const HOUSE = '9094091',
      KEYS = ['-26,11', '-26,10', '-25,10', '-25,11'];
    QUARTER_HOUSES[HOUSE] = { hide: true };
    // Längsachse u des Spielfelds (Osten), Querachse v (Süden); Höhe y absolut
    const WP = (u, v) => [CX + u * CO + v * SI, CZ - u * SI + v * CO],
      LOC = (X, Z) => [(X - CX) * CO - (Z - CZ) * SI, (X - CX) * SI + (Z - CZ) * CO];
    const PT = (u, v, y) => {
      let [X, Z] = WP(u, v);
      return [X, y, Z];
    };
    // Vermessener Umriss [u,v,Höhe des Bodens davor]
    const RAW = [
      [83.2, -3, -11.4],
      [83.2, 3, -11.4],
      [83.1, 31.8, -11.4],
      [81, 38, -11.4],
      [76, 41.5, -11.4],
      [73.4, 45, -11.4],
      [70.6, 49, -11.4],
      [66, 53, -11.4],
      [62, 55.3, -11.4],
      [50, 59, -11.4],
      [43, 60.5, -11.4],
      [35, 61.6, -11.4],
      [25.3, 62.8, -11.5],
      [-3.3, 62.8, -11.5],
      [-11.5, 62.7, -13.8],
      [-18.7, 62.6, -15],
      [-25.5, 61.6, -16],
      [-32.4, 60.3, -16.8],
      [-40, 58.5, -16.4],
      [-47.5, 56.4, -15.5],
      [-58, 52.5, -13],
      [-68.4, 48.7, -11.7],
      [-75, 45.6, -11.6],
      [-81.3, 42.3, -11.6],
      [-83.2, 32.6, -11.65],
      [-82.8, -32.9, -11.65],
      [-81, -42, -11.65],
      [-76.7, -50.8, -11.9],
      [-69.8, -57.2, -11.3],
      [-63.9, -60.1, -14.2],
      [-52, -62.8, -18.3],
      [52.5, -62.8, -16.9],
      [62, -60.5, -13.5],
      [70, -56.3, -12],
      [77.5, -50.5, -11.4],
      [81.6, -40.5, -11.3],
    ];
    const HA = 59.2,
      HB = 39.4,
      HC = 9;
    // Zwei Zugänge: Osten in der Achse, Westen neben dem Anbau
    const GATES = [
      { s: 1, a: -3, b: 3, u: 83.2 },
      { s: -1, a: 15.6, b: 21.2, u: 83.05 },
    ];
    const TUN = 4.6;
    // Tore einsetzen und lange Seiten in Felder von höchstens 8,5 m teilen
    const OUT = [],
      gateAt = new Map();
    {
      let raw = RAW.flatMap((p, i) =>
        i == 24 ? [p, [-83.05, GATES[1].b, -11.65], [-83.05, GATES[1].a, -11.65]] : [p],
      );
      raw.forEach((p, i) => {
        let q = raw[(i + 1) % raw.length],
          gate = GATES.findIndex(
            (g) => Math.sign(p[0]) == g.s && Math.min(p[1], q[1]) == g.a && Math.max(p[1], q[1]) == g.b,
          ),
          n = gate >= 0 ? 1 : Math.max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / 8.5));
        if (gate >= 0) gateAt.set(OUT.length, GATES[gate]);
        for (let k = 0; k < n; k++) OUT.push([0, 1, 2].map((j) => p[j] + ((q[j] - p[j]) * k) / n));
      });
    }
    const N = OUT.length;
    const isGateEdge = ([u, v]) =>
      GATES.some((g) => Math.sign(u) == g.s && Math.abs(Math.abs(u) - g.u) < 0.01 && (v == g.a || v == g.b));
    // Innere Kante (Spielfeldrand) entlang des Strahls vom Mittelpunkt
    const IN = OUT.map((p) => {
      let [u, v] = p;
      if (isGateEdge(p)) return [HA * Math.sign(u), v];
      if (u < -83 && v > 21.2 && v < 32.5) return [-HA, 21.2 + (v - 21.2) * 0.175]; // dicht neben dem Westtor
      let s = Math.min(
        HA / Math.abs(u || 1e-6),
        HB / Math.abs(v || 1e-6),
        (HA + HB - HC) / (Math.abs(u) + Math.abs(v)),
      );
      return [u * s, v * s];
    });
    // Haupttribüne im Norden mit Logen, sonst ein einziger steiler Rang
    const MAIN = (i) => {
      let a = OUT[i],
        b = OUT[(i + 1) % N];
      return a[1] < -62 && b[1] < -62;
    };
    const RAKE = (t) => 1.1 + 17.9 * t,
      LOGE = 0.56,
      DECK = 5.6,
      SLAB = 3.5,
      MESH = 18.4,
      GAP = 20.5,
      ROOF_O = 22.6,
      ROOF_I = 23.5,
      EDGE = 0.1;
    const gruen = 0x0b7a3e,
      stahl = 0x33393d,
      BETON = 0xc9c7c0;
    let mt = null;
    function materials() {
      if (mt) return mt;
      const shaped = placeMat,
        clamp = (m) => {
          m.map.wrapS = m.map.wrapT = T.ClampToEdgeWrapping;
          m.map.anisotropy = 8;
          return m;
        };
      // Sitze: Reihen mit dunkler Stufe, leicht wechselndes Grün
      const row = (g, f, x, y, w, h, c) => {
        f(x, y, w, h, '#173c28');
        f(x + w * 0.08, y + h * 0.08, w * 0.84, h * 0.62, c);
      };
      const greens = ['#168a4b', '#138247', '#1a9152', '#118044'],
        seats = shaped(
          tex(256, 256, (g, f) => {
            for (let r = 0; r < 16; r++)
              for (let c = 0; c < 16; c++) row(g, f, c * 16, r * 16, 16, 16, greens[Math.floor(rand() * 4)]);
            grain(g, 8);
          }),
          { roughness: 0.75 },
        );
      seats.map.anisotropy = 8;
      // Schrift aus weissen Sitzen: Text klein rastern und als Sitze malen
      const letters = (text) => {
        let c = document.createElement('canvas');
        c.width = 200;
        c.height = 38;
        let q = c.getContext('2d', { willReadFrequently: true });
        q.fillStyle = '#fff';
        q.font = 'bold 27px Arial';
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.fillText(text, 100, 18);
        let d = q.getImageData(0, 0, 200, 38).data;
        return clamp(
          shaped(
            tex(2048, 608, (g, f) => {
              for (let r = 0; r < 38; r++)
                for (let c = 0; c < 200; c++)
                  row(
                    g,
                    f,
                    c * 10.24,
                    r * 16,
                    10.3,
                    16,
                    d[(r * 200 + c) * 4 + 3] > 110 ? '#f1f1ea' : greens[Math.floor(rand() * 4)],
                  );
            }),
            { roughness: 0.75 },
          ),
        );
      };
      const concrete = shaped(plasterTex(12));
      // Untersicht der Tribüne: Stufen als waagrechte Bänder
      const tiers = shaped(
        tex(128, 512, (g, f) => {
          f(0, 0, 128, 512, '#8b8f91');
          for (let i = 0; i < 15; i++) {
            let y = i * 34;
            f(0, y, 128, 6, '#b9bdbe');
            f(0, y + 6, 128, 13, '#85898b');
            f(0, y + 19, 128, 15, '#54585b');
          }
          f(0, 0, 2, 512, '#5d6164');
          grain(g, 10);
        }),
      );
      // Gelochtes Blech über der Tribüne
      const perf = shaped(
        tex(128, 128, (g, f) => {
          f(0, 0, 128, 128, '#a7acae');
          for (let y = 0; y < 128; y += 4) f(0, y, 128, 1, '#8f9597');
          for (let x = 0; x < 128; x += 32) f(x, 0, 2, 128, '#dfe2e2');
          f(0, 0, 128, 4, '#d5d8d8');
          f(0, 122, 128, 6, '#6b7073');
          grain(g, 8);
        }),
        { roughness: 0.5, metalness: 0.2 },
      );
      const clad = shaped(
          tex(128, 128, (g, f) => {
            f(0, 0, 128, 128, '#c4c9cb');
            for (let y = 0; y < 128; y += 16) {
              f(0, y, 128, 2, '#868d90');
              f(0, y + 2, 128, 1, '#e6eaeb');
            }
            f(0, 0, 2, 128, '#9aa1a4');
            grain(g, 9);
          }),
          { roughness: 0.45, metalness: 0.25 },
        ),
        roofM = shaped(
          tex(128, 128, (g, f) => {
            f(0, 0, 128, 128, '#f0f1ee');
            for (let x = 0; x < 128; x += 32) f(x, 0, 2, 128, '#c3c7c4');
            for (let y = 0; y < 128; y += 32) f(0, y, 128, 1, '#d4d7d4');
            grain(g, 8);
          }),
          { roughness: 0.55 },
        );
      // Blaue Glasfassade der Nordseite: fünf Geschosse mit Stützen und Brüstungsbändern
      const office = shaped(
        tex(512, 512, (g, f) => {
          let c = ['#4f86b4', '#3f76a6', '#5c95c2', '#35689a', '#477fae'];
          for (let r = 0; r < 10; r++)
            for (let k = 0; k < 12; k++)
              f(
                k * 42.7,
                r * 51.2,
                42.7,
                51.2,
                r % 2 ? c[Math.floor(rand() * 5)] : ['#7fb0d3', '#8fbcda', '#74a6cc'][Math.floor(rand() * 3)],
              );
          for (let r = 0; r < 5; r++) {
            f(0, r * 102.4 + 48, 512, 5, '#1d2f42');
            f(0, r * 102.4, 512, 6, '#21364a');
          }
          for (let k = 0; k < 12; k++) f(k * 42.7, 0, 3, 512, '#233a50');
          f(0, 0, 7, 512, '#1a2836');
          f(256, 0, 7, 512, '#1a2836');
          let l = g.createLinearGradient(0, 0, 512, 512);
          l.addColorStop(0, '#ffffff30');
          l.addColorStop(0.5, '#ffffff00');
          l.addColorStop(1, '#0a1a2a40');
          f(0, 0, 512, 512, l);
        }),
        { roughness: 0.22, metalness: 0.15 },
      );
      office.map.anisotropy = 8;
      const glass = shaped(
        tex(128, 128, (g, f) => {
          let l = g.createLinearGradient(0, 0, 0, 128);
          l.addColorStop(0, '#5f7886');
          l.addColorStop(1, '#2a383f');
          f(0, 0, 128, 128, l);
          f(0, 0, 4, 128, '#3a4146');
          f(64, 0, 3, 128, '#3a4146');
          f(0, 38, 128, 3, '#3a4146');
        }),
        { roughness: 0.25, metalness: 0.2 },
      );
      const words = [
        ['SANGAL ONE', '#ffffff', '#0b7a3e'],
        ['ST. GALLEN', '#0b7a3e', '#ffffff'],
        ['GALLUSSTADT', '#f0c32c', '#1d2326'],
        ['GRÜEN-WIISS', '#ffffff', '#b3202c'],
        ['OSTSCHWEIZ', '#b3202c', '#ffffff'],
        ['SEIT 1879', '#1d3f73', '#ffffff'],
        ['HOPP SANGAL', '#f0c32c', '#0b5a2e'],
        ['BODENSEE', '#ffffff', '#1d3f73'],
      ];
      const boards = shaped(
        tex(2048, 64, (g, f) => {
          g.textAlign = 'center';
          words.forEach(([t, bg, fg], i) => {
            f(i * 256, 0, 256, 64, bg);
            g.fillStyle = fg;
            g.font = 'bold 38px Arial';
            g.fillText(t, i * 256 + 128, 46, 236);
          });
        }),
        { roughness: 0.5 },
      );
      boards.map.anisotropy = 8;
      // Spielfeld samt Umlauf: 17,3 Pixel je Meter, Mähstreifen, Linien
      const K = 17.3,
        pitch = new T.MeshStandardMaterial({
          roughness: 0.95,
          side: T.DoubleSide,
          map: (() => {
            let t = tex(2048, 1363, (g, f, w, h) => {
              f(0, 0, w, h, '#3f7a30');
              let px = (w - 105 * K) / 2,
                py = (h - 68 * K) / 2;
              for (let i = 0; i < 14; i++)
                f(px + i * 7.5 * K, py, 7.5 * K, 68 * K, i % 2 ? '#58943c' : '#609e42');
              f(px - 3 * K, py - 3 * K, 111 * K, 3 * K, '#467f33');
              f(px - 3 * K, py + 68 * K, 111 * K, 3 * K, '#467f33');
              f(px - 3 * K, py, 3 * K, 68 * K, '#467f33');
              f(px + 105 * K, py, 3 * K, 68 * K, '#467f33');
              grain(g, 9);
              g.strokeStyle = '#f6f6f0';
              g.lineWidth = 0.17 * K;
              let X = px,
                Y = py,
                R = (a, b, c, d) => g.strokeRect(X + a * K, Y + b * K, c * K, d * K);
              R(0, 0, 105, 68);
              R(52.5, 0, 0, 68);
              R(0, 13.84, 16.5, 40.32);
              R(88.5, 13.84, 16.5, 40.32);
              R(0, 24.84, 5.5, 18.32);
              R(99.5, 24.84, 5.5, 18.32);
              g.beginPath();
              g.arc(X + 52.5 * K, Y + 34 * K, 9.15 * K, 0, 7);
              g.stroke();
              g.beginPath();
              g.arc(X + 11 * K, Y + 34 * K, 9.15 * K, -0.93, 0.93);
              g.stroke();
              g.beginPath();
              g.arc(X + 94 * K, Y + 34 * K, 9.15 * K, PI - 0.93, PI + 0.93);
              g.stroke();
              g.fillStyle = '#f6f6f0';
              for (let [a, b] of [
                [52.5, 34],
                [11, 34],
                [94, 34],
              ]) {
                g.beginPath();
                g.arc(X + a * K, Y + b * K, 0.28 * K, 0, 7);
                g.fill();
              }
            });
            t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
            t.anisotropy = 16;
            return t;
          })(),
        });
      const net = new T.MeshBasicMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        map: tex(64, 64, (g, f) => {
          for (let i = 0; i < 64; i += 16) {
            f(i, 0, 3, 64, '#ffffffb0');
            f(0, i, 64, 3, '#ffffffb0');
          }
        }),
      });
      const screen = new T.MeshBasicMaterial({
        map: tex(512, 256, (g, f) => {
          f(0, 0, 512, 256, '#0e1417');
          f(10, 10, 492, 236, '#0f7c42');
          f(10, 10, 492, 48, '#0a5a30');
          g.fillStyle = '#ffffff';
          g.textAlign = 'center';
          g.font = 'bold 34px Arial';
          g.fillText('SANGAL ONE', 256, 46);
          g.font = 'bold 44px Arial';
          g.fillText('ST. GALLEN', 256, 112);
          g.font = 'bold 92px Arial';
          g.fillText('2 : 1', 256, 202);
          g.font = 'bold 26px Arial';
          g.fillText("78'", 256, 236);
        }),
        side: T.DoubleSide,
      });
      const sign = (text, bg, fg, w = 1024) =>
        new T.MeshBasicMaterial({
          map: tex(w, 128, (g, f) => {
            f(0, 0, w, 128, bg);
            g.fillStyle = fg;
            g.font = 'bold 84px Arial';
            g.textAlign = 'center';
            g.fillText(text, w / 2, 94, w - 40);
          }),
          side: T.DoubleSide,
        });
      const free = (text, fg) =>
        new T.MeshBasicMaterial({
          transparent: true,
          alphaTest: 0.45,
          side: T.DoubleSide,
          map: tex(2048, 128, (g, f) => {
            g.fillStyle = fg;
            g.font = 'bold 128px Arial';
            g.textAlign = 'center';
            let n = text.length;
            [...text].forEach((c, i) => g.fillText(c, (2048 * (i + 0.5)) / n, 110));
          }),
        });
      const lamp = new T.MeshBasicMaterial({ color: 0xfffbe8, side: T.DoubleSide });
      return (mt = {
        seats,
        south: letters('ST. GALLEN'),
        ends: letters('1879'),
        concrete,
        tiers,
        perf,
        clad,
        roofM,
        office,
        glass,
        boards,
        pitch,
        net,
        screen,
        lamp,
        gateSign: sign('ST. GALLEN', '#0b7a3e', '#f4f4ef'),
        shop: sign('SHOPPING ARENA', '#1f4fa0', '#ffffff'),
        roofLetters: free('ST. GALLEN', '#f4f4ef'),
        roofShade: free('ST. GALLEN', '#3a4246'),
        pylon: new T.MeshBasicMaterial({
          side: T.DoubleSide,
          map: tex(128, 1024, (g, f) => {
            f(0, 0, 128, 1024, '#f1f1ec');
            f(0, 0, 128, 150, '#ffffff');
            g.fillStyle = '#1f4fa0';
            g.textAlign = 'center';
            g.font = 'bold 27px Arial';
            g.fillText('Shopping', 64, 64, 118);
            g.fillText('Arena', 64, 104, 118);
            [
              ['MÖBEL', '#1f4fa0', '#f0c32c'],
              ['MARKT', '#e0701f', '#ffffff'],
              ['SPORT', '#ffffff', '#b3202c'],
              ['MODE', '#22282b', '#ffffff'],
              ['BUECH', '#ffffff', '#22282b'],
              ['CAFÉ', '#6b3d2a', '#ffffff'],
              ['OPTIK', '#ffffff', '#1f4fa0'],
              ['BLUEME', '#3f7a3a', '#ffffff'],
              ['KINO', '#b3202c', '#ffffff'],
              ['BANK', '#ffffff', '#22282b'],
            ].forEach(([t, b, c], i) => {
              f(10, 170 + i * 78, 108, 62, b);
              g.fillStyle = c;
              g.font = 'bold 27px Arial';
              g.fillText(t, 64, 211 + i * 78, 96);
            });
          }),
        }),
      });
    }
    // Boden im Spielfeld und im Spielertunnel eben legen, damit man dort laufen kann
    function flatten(t) {
      let { step, n } = districts,
        ch = false,
        g = t.floor?.geometry,
        pos = g?.attributes.position;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          let X = t.x0 + i * step,
            Z = t.z0 + j * step,
            [u, v] = LOC(X, Z);
          if (Math.abs(u) > 150 || Math.abs(v) > 80) continue;
          let w = 0;
          if (Math.abs(u) <= HA + 5 && Math.abs(v) <= HB + 5) w = 1;
          else
            for (let g of GATES)
              if (u * g.s > HA - 6 && v >= g.a - 3.5 && v <= g.b + 3.5) {
                let d = u * g.s;
                w = d <= 92 ? 1 : Math.max(0, 1 - (d - 92) / 20);
              }
          if (!w) continue;
          let k = j * n + i,
            h = t.ground[k] / 100;
          t.ground[k] = Math.round((Y0 + (h - Y0) * (1 - w)) * 100);
          ch = true;
          pos?.setY(k, t.ground[k] / 100);
        }
      if (ch && pos) {
        pos.needsUpdate = true;
        g.computeVertexNormals();
        g.computeBoundingSphere();
      }
    }
    // Vermessene Umrisse des Hauses entfernen und eigene Hindernisse einsetzen
    function solids(t) {
      // Eigene Umrisse des Hauses nach Kennung, fremde Kacheln reichen es als Umriss herein (nach Lage)
      let idx = 0,
        own = [];
      for (let h of t.houses) {
        if (h.id == HOUSE) own.push([idx, idx + h.f.length]);
        idx += h.f.length;
      }
      let inBox = (b) => {
        let r = b[4],
          X = 0,
          Z = 0,
          m = r.length / 2;
        for (let i = 0; i < r.length; i += 2) {
          X += r[i];
          Z += r[i + 1];
        }
        let [u, v] = LOC(X / m, Z / m);
        return (Math.abs(u) <= 100 && Math.abs(v) <= 70) || (u >= -142 && u <= -82 && v >= -63 && v <= 16);
      };
      // Schmale Dreiecke eines Nachbarhauses vor dem Tor weg
      let edge = (b) => {
        let r = b[4],
          X = 0,
          Z = 0,
          m = r.length / 2;
        for (let i = 0; i < r.length; i += 2) {
          X += r[i];
          Z += r[i + 1];
        }
        let [u, v] = LOC(X / m, Z / m);
        return u > 82 && u < 135 && Math.abs(v) <= 22;
      };
      t.solids = t.solids.filter(
        (b, k) => !(own.some(([a, c]) => k >= a && k < c) || (k >= idx && inBox(b)) || edge(b)),
      );
      let add = (r) => {
        let xs = r.filter((_, i) => !(i & 1)),
          zs = r.filter((_, i) => i & 1);
        t.solids.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), r]);
      };
      let out = (i, f) => {
        let [a, b] = IN[i],
          [c, d] = OUT[i];
        return WP(a + (c - a) * f, b + (d - b) * f);
      };
      for (let i = 0; i < N; i++) {
        if (gateAt.has(i)) continue;
        let k = (i + 1) % N,
          f = MAIN(i) ? 1 : 0.93;
        add([...out(i, f), ...out(k, f), ...WP(...IN[k]), ...WP(...IN[i])]);
      }
      add([...WP(-140, -61), ...WP(-86, -61), ...WP(-86, 14), ...WP(-140, 14)]);
      // Bäume und Pfosten im Stadion weg
      t.trunks = t.trunks.filter(([X, Z]) => {
        let [u, v] = LOC(X, Z);
        return !((Math.abs(u) <= 90 && Math.abs(v) <= 68) || (u >= -145 && u <= -80 && v >= -65 && v <= 18));
      });
      if (t.leaves) {
        let z = new T.Matrix4().makeScale(0, 0, 0);
        t.trees.forEach(([a, b], i) => {
          let [u, v] = LOC(t.cx + a / 100, t.cz + b / 100);
          if ((Math.abs(u) <= 90 && Math.abs(v) <= 68) || (u >= -145 && u <= -80 && v >= -65 && v <= 18)) {
            for (let o of Object.values(t.leaves)) {
              o.setMatrixAt(i, z);
              o.instanceMatrix.needsUpdate = true;
            }
          }
        });
      }
    }
    for (let key of KEYS)
      landmark(key, (t, group) => {
        flatten(t);
        solids(t);
        if (key == '-26,11') build(t, group);
      });

    // Spieler und Trainer beim Einlaufen: stehende Figuren aus den Körperteilen der Passanten, je Form eine Serie
    function squad(group) {
      let lots = new Map(),
        O = new T.Object3D(),
        base = new T.Object3D(),
        add = (geo, m, c, rx = 0) => {
          O.position.set(...m.slice(0, 3));
          O.scale.set(...m.slice(3));
          O.rotation.set(rx, 0, 0);
          O.updateMatrix();
          if (!lots.has(geo)) lots.set(geo, []);
          lots.get(geo).push(base.matrix.clone().multiply(O.matrix), c);
        };
      let r = dice(1879);
      for (let i = 0; i < 22; i++) {
        let team = i % 2,
          u = -44 + r() * 88,
          v = -26 + r() * 52,
          coach = i > 19;
        if (coach) {
          u = i * 8 - 164;
          v = -36.3;
        }
        let [X, Z] = WP(u, v),
          g = i == 0 ? -50 : i == 1 ? 50 : null;
        if (g != null) [X, Z] = WP((u = g), (v = r() * 3 - 1.5));
        let run = coach ? 0.05 : r() < 0.6 ? 0.35 + r() * 0.45 : 0.08,
          shirt = coach ? 0x1d2326 : g != null ? 0xf0c32c : team ? 0x0f8a47 : 0xf2f2ec,
          hose = coach ? 0x1d2326 : team ? 0xf2f2ec : 0x1d2326,
          skin = [0xe2ac86, 0xb97a55, 0x8a5a3c][Math.floor(r() * 3)],
          hair = [0x2b211a, 0x5a3d26, 0xb08d52][Math.floor(r() * 3)];
        base.position.set(X, Y0 + 0.06, Z);
        base.rotation.y = r() * 7;
        base.updateMatrix();
        add(shirtGeo, [0, 0, 0, 1.1, 1, 0.9], shirt);
        add(bodyGeo, [0, 1.59, 0.01, 0.2, 0.28, 0.22], skin);
        add(bodyGeo, [0, 1.67, -0.03, 0.22, 0.19, 0.24], hair);
        add(bodyGeo, [0, 0.89, 0, 0.34, 0.26, 0.26], hose);
        for (let s of [-1, 1]) {
          let w = s * run;
          add(trousers, [s * 0.1, 0.68, -Math.sin(w) * 0.2, 0.2, 0.42, 0.22], hose, w);
          add(
            trousers,
            [s * 0.1, 0.27, -Math.sin(w) * 0.5 - (s < 0 ? run * 0.25 : 0), 0.13, 0.5, 0.14],
            coach ? hose : skin,
            w + (s < 0 ? run * 1.1 : 0),
          );
          add(
            bodyGeo,
            [s * 0.1, 0.05, -Math.sin(w) * 0.62 - (s < 0 ? run * 0.45 : 0) + 0.05, 0.11, 0.1, 0.28],
            0xf2f2ec,
          );
          add(trousers, [s * 0.25, 1.13, Math.sin(w) * 0.22, 0.11, 0.55, 0.11], r() < 0.5 ? skin : shirt, -w);
        }
      }
      for (let i = 0; i < 9; i++) {
        let [X, Z] = WP(-40 + r() * 80, -24 + r() * 48);
        base.position.set(X, Y0 + 0.16, Z);
        base.updateMatrix();
        add(bodyGeo, [0, 0, 0, 0.23, 0.23, 0.23], 0xffffff);
      }
      let c = new T.Color();
      for (let [geo, l] of lots) {
        let o = new T.InstancedMesh(geo, boxMat, l.length / 2);
        for (let i = 0; i < l.length; i += 2) {
          o.setMatrixAt(i / 2, l[i]);
          o.setColorAt(i / 2, c.set(l[i + 1]));
        }
        o.computeBoundingSphere();
        o.castShadow = geo === shirtGeo || geo === trousers;
        group.add(o);
      }
    }

    // Westcenter gegenüber: Glasfront, blaugraues Wellblech darüber, oranger Treppenturm mit Glasstreifen
    QUARTER_HOUSES['392791893'] = { wall: 0x8ea6b6, roof: 0x6c767c };
    function westcenter(t, B, M) {
      for (let w of placeWalls(t, '392791893')) {
        if (w.H < 3) continue;
        let { l, H, raised } = w,
          a = -l / 2,
          b = l / 2,
          g = raised ? 0 : Math.max(0, -17 - w.y0),
          k = raised ? g : g + (H - g) * 0.6;
        if (!raised) {
          w.face(B, M.glass, 0xe2f2f0, a, b, g + 0.4, k, 0.08, 2.6, 2.6);
          w.add('part', 0, g + 0.2, 0.1, l, 0.5, 0.3, 0x6f7476);
          let n = Math.max(1, Math.round(l / 5.2));
          for (let i = 0; i <= n; i++)
            w.add('part', a + (i * l) / n, (g + k) / 2, 0.12, 0.18, k - g, 0.24, 0x4f5c5e);
          w.add('part', 0, k, 0.25, l + 0.2, 0.25, 0.5, 0x4d5d68);
        }
        w.face(B, M.clad, 0x8fb0c8, a, b, k, H + 0.9, 0.14, 3, 3);
        w.add('part', 0, H + 0.9, 0.1, l + 0.1, 0.22, 0.4, 0x4d6474);
        if (Math.abs(l - 11.4) < 0.2 && w.cx < -5395) {
          let T2 = H + 4.6,
            f = (m, ww) => w.add('part', m, T2 / 2, 1.4, ww, T2, 5.6, 0xe07a4a);
          f(-3.6, 1.4);
          f(1.9, 5.4);
          w.add('part', -1.85, T2 / 2, 1.2, 2.2, T2 - 0.6, 5.4, 0x2e3a40);
          for (let y = 2; y < T2; y += 1.9) w.add('part', -1.85, y, 1.5, 2.2, 0.09, 5, 0x8f9a9c);
          w.add('part', -1.85, T2 - 0.3, 1.4, 2.3, 0.6, 5.6, 0xe07a4a);
          w.add('part', 0.5, T2 + 0.05, 1.4, 8.8, 0.14, 5.8, 0x6b3322);
          for (let s of [0, 1]) w.add('part', -4.2 + s * 9, (T2 + H) / 2, -2, 0.3, T2 - H, 4, 0xe07a4a);
        }
      }
    }

    function build(t, group) {
      let M = materials(),
        B = placeBuilder(),
        Q = B.quad,
        cum = [0],
        cumI = [0];
      for (let i = 1; i <= N; i++) {
        let a = OUT[i - 1],
          b = OUT[i % N],
          c = IN[i - 1],
          d = IN[i % N];
        cum.push(cum[i - 1] + hypot(a[0] - b[0], a[1] - b[1]));
        cumI.push(cumI[i - 1] + hypot(c[0] - d[0], c[1] - d[1]));
      }
      // Punkt am Strahl i: t=0 Spielfeldrand, t=1 Aussenwand; y über dem Spielfeld
      const uv = (i, t) => {
        let q = IN[i % N],
          p = OUT[i % N];
        return [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t];
      };
      const pt = (i, t, y) => PT(...uv(i, t), Y0 + y),
        sx = (i, t) => cumI[i] * (1 - t) + cum[i] * t;
      const band = (m, c, i, t0, t1, y0, y1, su = 4, sv = 4) => {
        let k = i + 1,
          l = hypot((t1 - t0) * 24, y1 - y0) / sv;
        Q(
          m,
          c,
          pt(i, t0, y0),
          pt(k, t0, y0),
          pt(k, t1, y1),
          pt(i, t1, y1),
          [sx(i, t0) / su, 0],
          [sx(k, t0) / su, 0],
          [sx(k, t1) / su, l],
          [sx(i, t1) / su, l],
        );
      };
      const wall = (m, c, i, t, y0, y1, su = 4, sv = 4) =>
        Q(
          m,
          c,
          pt(i, t, y0),
          pt(i + 1, t, y0),
          pt(i + 1, t, y1),
          pt(i, t, y1),
          [sx(i, t) / su, y0 / sv],
          [sx(i + 1, t) / su, y0 / sv],
          [sx(i + 1, t) / su, y1 / sv],
          [sx(i, t) / su, y1 / sv],
        );
      // Stab von a nach b (Weltpunkte)
      const bar = (a, b, w, h, c, kind = 'part') => {
        let dx = b[0] - a[0],
          dz = b[2] - a[2],
          l = hypot(dx, dz),
          L = hypot(l, b[1] - a[1]);
        put(
          kind,
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          (a[2] + b[2]) / 2,
          atan2(-dz, dx),
          L,
          h,
          w,
          c,
          atan2(b[1] - a[1], l),
        );
      };
      const rotOf = (i) => {
        let a = pt(i, 1, 0),
          b = pt(i, 0, 0);
        return atan2(-(b[2] - a[2]), b[0] - a[0]);
      };
      const SEAT = 30;
      for (let i = 0; i < N; i++) {
        let k = i + 1,
          [u0, v0] = OUT[i],
          [u1, v1] = OUT[k % N],
          gate = gateAt.get(i),
          main = MAIN(i);
        // Ränge
        let south = v0 > 50 && v1 > 50,
          end = Math.abs(u0) > 75 && Math.abs(u1) > 75;
        const seat = (t0, t1) => {
          let y0 = RAKE(t0),
            y1 = RAKE(t1);
          if (south || end) {
            let c = (j, t) => {
              let [a, b] = uv(j, t);
              return [south ? -a / 100 + 0.5 : (b * Math.sign(a)) / 100 + 0.5, t];
            };
            Q(
              south ? M.south : M.ends,
              0xffffff,
              pt(i, t0, y0),
              pt(k, t0, y0),
              pt(k, t1, y1),
              pt(i, t1, y1),
              c(i, t0),
              c(k, t0),
              c(k, t1),
              c(i, t1),
            );
          } else
            Q(
              M.seats,
              0xffffff,
              pt(i, t0, y0),
              pt(k, t0, y0),
              pt(k, t1, y1),
              pt(i, t1, y1),
              [sx(i, t0) / 8, (t0 * SEAT) / 12.8],
              [sx(k, t0) / 8, (t0 * SEAT) / 12.8],
              [sx(k, t1) / 8, (t1 * SEAT) / 12.8],
              [sx(i, t1) / 8, (t1 * SEAT) / 12.8],
            );
        };
        if (!gate) {
          seat(0, main ? LOGE - 0.06 : 1);
          wall(M.boards, 0xffffff, i, 0, 0, 1.1, 24, 1.1);
          if (main) {
            // Logen: drei verglaste Geschosse mit hellen Brüstungen
            let y = RAKE(LOGE - 0.06);
            band(M.concrete, 0xb5b5af, i, LOGE - 0.06, LOGE, y, y);
            for (let f = 0; f < 3; f++) {
              let a = y + f * 3.5;
              wall(M.glass, 0xffffff, i, LOGE + 0.05, a, a + 3.5, 3, 3.5);
              band(M.concrete, 0xd8d8d2, i, LOGE - 0.03, LOGE + 0.05, a + 3.1, a + 3.1);
              wall(M.concrete, f == 2 ? gruen : 0xe2e2dc, i, LOGE - 0.03, a + 3.1, a + 4.1);
              band(M.concrete, 0xb9b9b3, i, LOGE - 0.03, LOGE + 0.05, a + 3.5, a + 3.5);
            }
            wall(M.concrete, stahl, i, LOGE + 0.02, y + 10.5, ROOF_O + 0.6);
          } else wall(M.concrete, 0xb9b9b4, i, 1, RAKE(1), RAKE(1) + 1);
        } else {
          // Zugang: Boden, Wände und Decke unter den Rängen
          let s = gate.s,
            ts = [0, 0.2, 0.4, 0.6, 0.8, 1],
            ux = (a) => s * (HA + (gate.u + 0.9 - HA) * a),
            top = (a) => Math.max(TUN, RAKE(a));
          Q(
            M.concrete,
            0x9b9b96,
            PT(ux(0), gate.a, Y0 + 0.03),
            PT(ux(1), gate.a, Y0 + 0.03),
            PT(ux(1), gate.b, Y0 + 0.03),
            PT(ux(0), gate.b, Y0 + 0.03),
            [0, 0],
            [6, 0],
            [6, 1],
            [0, 1],
          );
          for (let v of [gate.a, gate.b])
            Q(
              M.concrete,
              0xcfcfc8,
              PT(ux(0), v, Y0),
              PT(ux(1), v, Y0),
              PT(ux(1), v, Y0 + TUN),
              PT(ux(0), v, Y0 + TUN),
              [0, 0],
              [6, 0],
              [6, 1],
              [0, 1],
            );
          Q(
            M.concrete,
            0x8d8d88,
            PT(ux(0.195), gate.a, Y0 + TUN),
            PT(ux(1), gate.a, Y0 + TUN),
            PT(ux(1), gate.b, Y0 + TUN),
            PT(ux(0.195), gate.b, Y0 + TUN),
            [0, 0],
            [6, 0],
            [6, 1],
            [0, 1],
          );
          for (let v of [gate.a, gate.b])
            B.tri(
              M.concrete,
              0xcfcfc8,
              PT(ux(0), v, Y0 + 1.1),
              PT(ux(0.195), v, Y0 + TUN),
              PT(ux(0), v, Y0 + TUN),
              [0, 0],
              [1, 1],
              [0, 1],
            );
          seat(0.195, 1);
          wall(M.concrete, 0xb9b9b4, i, 1, RAKE(1), RAKE(1) + 1);
          // Ränder des Ausschnitts und Lampen an der Decke
          put(
            'part',
            ...PT(ux(0.2), (gate.a + gate.b) / 2, Y0 + TUN + 0.3),
            ANG,
            0.3,
            1,
            gate.b - gate.a + 0.6,
            gruen,
          );
          for (let q = 1; q < 6; q++)
            put(
              'part',
              ...PT(ux(q / 6), (gate.a + gate.b) / 2, Y0 + TUN - 0.08),
              ANG,
              0.25,
              0.08,
              2.4,
              0xfff8de,
            );
          // Portal und Drehkreuze
          for (let v of [gate.a, gate.b])
            put(
              'part',
              ...PT(ux(1) + s * 0.2, v + (v == gate.a ? -0.35 : 0.35), Y0 + 2.9),
              ANG,
              0.9,
              5.8,
              0.7,
              gruen,
            );
          put(
            'part',
            ...PT(ux(1) + s * 0.2, (gate.a + gate.b) / 2, Y0 + 5.3),
            ANG,
            0.9,
            1.3,
            gate.b - gate.a + 1.4,
            gruen,
          );
          let m = (gate.a + gate.b) / 2,
            w = (s * (gate.b - gate.a)) / 2;
          Q(
            M.gateSign,
            0xffffff,
            PT(ux(1) + s * 0.68, m + w, Y0 + 4.85),
            PT(ux(1) + s * 0.68, m - w, Y0 + 4.85),
            PT(ux(1) + s * 0.68, m - w, Y0 + 5.75),
            PT(ux(1) + s * 0.68, m + w, Y0 + 5.75),
          );
          for (let d of [-1.9, 0, 1.9])
            put('part', ...PT(ux(1) + s * 2, m + d, Y0 + 0.5), ANG, 0.5, 1, 0.14, 0x8b9194);
        }
        // Dach: dunkle Oberseite, Untersicht, Randblende mit rotem Strich
        band(M.roofM, 0x7b8185, i, EDGE, 1.03, ROOF_I + 0.7, ROOF_O + 0.75, 6, 6);
        band(M.roofM, 0x5c6367, i, EDGE, 1.03, ROOF_I, ROOF_O, 6, 6);
        wall(M.roofM, 0x30373b, i, EDGE, ROOF_I, ROOF_I + 0.55);
        wall(M.roofM, 0x9a3229, i, EDGE, ROOF_I + 0.55, ROOF_I + 0.8);
        wall(M.roofM, 0x3a4145, i, 1.03, ROOF_O - 0.1, ROOF_O + 0.85);
        // Aussen
        if (main) {
          let g = (OUT[i][2] + OUT[k % N][2]) / 2;
          Q(
            M.concrete,
            0xb4b4ae,
            PT(u0, v0, -22),
            PT(u1, v1, -22),
            PT(u1, v1, Y0 + 0.9),
            PT(u0, v0, Y0 + 0.9),
            [cum[i] / 4, 0],
            [cum[k] / 4, 0],
            [cum[k] / 4, 3],
            [cum[i] / 4, 3],
          );
          wall(M.office, 0xffffff, i, 1, 0.9, 20.9, 24, 20);
          wall(M.roofM, 0x1f262b, i, 0.93, 20.9, ROOF_O);
          band(M.concrete, 0x6c7275, i, 0.93, 1.01, 20.9, 20.9);
          let rot = atan2(-(-(u1 - u0) * SI + (v1 - v0) * CO), (u1 - u0) * CO + (v1 - v0) * SI);
          put('part', ...PT((u0 + u1) / 2, (v0 + v1) / 2 - 0.22, Y0 - 2), rot + PI, 3.4, 2.6, 0.25, 0x22282c);
        } else {
          // Sockel: Läden unter der auskragenden Betonplatte, darüber die Terrasse
          let gl = !gate;
          if (gl) {
            wall(M.concrete, 0xa5a59f, i, 0.93, -12, 0.1);
            Q(
              shopGlasses[i % 6],
              0xffffff,
              pt(i, 0.93, 0.1),
              pt(k, 0.93, 0.1),
              pt(k, 0.93, SLAB),
              pt(i, 0.93, SLAB),
              [0, 0],
              [2, 0],
              [2, 1],
              [0, 1],
            );
            wall(M.concrete, 0x33393c, i, 0.928, 2.95, SLAB);
            if (OUT[i][2] < -13 && OUT[k % N][2] < -12.5) {
              Q(
                shopGlasses[(i + 2) % 6],
                0xffffff,
                pt(i, 0.94, -4.3),
                pt(k, 0.94, -4.3),
                pt(k, 0.94, -0.35),
                pt(i, 0.94, -0.35),
                [0, 0],
                [2, 0],
                [2, 1],
                [0, 1],
              );
            }
            band(M.concrete, 0x9b9b95, i, 0.93, 1.06, SLAB, SLAB);
            wall(M.concrete, BETON, i, 1.06, SLAB, DECK + 0.5, 8, 8);
            band(M.concrete, 0xb2b0a9, i, 1.045, 1.06, DECK + 0.5, DECK + 0.5);
            wall(M.concrete, BETON, i, 1.045, DECK, DECK + 0.5);
          }
          band(M.concrete, 0x9f9e98, i, 0.66, 1.06, DECK, DECK);
          wall(M.concrete, 0x777b7d, i, 0.7, DECK, DECK + 2);
          // Schräge Untersicht und Lochblech
          Q(
            M.tiers,
            0xf4f6f6,
            pt(i, 0.7, DECK + 1.4),
            pt(k, 0.7, DECK + 1.4),
            pt(k, 1, MESH),
            pt(i, 1, MESH),
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          );
          wall(M.perf, 0xffffff, i, 1.005, MESH, GAP, 8, 2.1);
        }
      }
      // Tragwerk an jeder Achse
      for (let i = 0; i < N; i++) {
        let main = MAIN(i) && MAIN((i + N - 1) % N),
          edge = isGateEdge(OUT[i]),
          rot = rotOf(i);
        // Dachträger und Stützen im offenen Spalt
        bar(pt(i, 1.03, ROOF_O - 0.3), pt(i, EDGE + 0.01, ROOF_I - 0.3), 0.32, 0.6, stahl);
        if (edge) continue;
        if (main) bar(pt(i, 0.985, 20.9), pt(i, 1.02, ROOF_O), 0.3, 0.3, 0x5b6266);
        else {
          bar(pt(i, 0.735, DECK + 0.1), pt(i, 1.045, MESH + 0.3), 0.6, 1.3, 0x54595d);
          bar(pt(i, 1.03, MESH - 0.3), pt(i, 1.03, ROOF_O), 0.34, 0.3, 0xa9aeb0);
          bar(pt(i, 0.86, 12.6), pt(i, 0.99, ROOF_O - 0.5), 0.24, 0.28, 0x6a7073);
          let [X, Z] = WP(...uv(i, 1)),
            h = Y0 + SLAB - game.ground(X, Z);
          if (h > 1) {
            box(X, h / 2, Z, 0.62, h, 0.62, 0xaeada6, 0, slat);
            t.trunks.push([X, Z, 0.32]);
          }
        }
        // Treppen in den Rängen, Mundlöcher
        let gateNear = isGateEdge(OUT[(i + 1) % N]) || isGateEdge(OUT[(i + N - 1) % N]);
        if (i % 2 == 0 || gateNear) {
          let e = MAIN(i) || MAIN((i + N - 1) % N) ? LOGE - 0.07 : 0.99;
          bar(pt(i, 0.01, RAKE(0.01) + 0.03), pt(i, e, RAKE(e) + 0.03), 1.15, 0.16, 0xb9bbb6);
        } else {
          let y = RAKE(0.2) + 0.95,
            p = pt(i, 0.2, y);
          put('part', ...p, rot, 2.6, 2.1, 2.9, 0xc3c3bd);
          let q = pt(i, 0.143, y - 0.05);
          put('part', ...q, rot, 0.2, 1.75, 2.1, 0x15191b);
          bar(
            pt(i, 0.3, RAKE(0.3) + 0.03),
            pt(i, MAIN(i) ? LOGE - 0.07 : 0.99, RAKE(MAIN(i) ? LOGE - 0.07 : 0.99) + 0.03),
            1,
            0.16,
            0xb9bbb6,
          );
        }
      }
      // Seitenwände der Logen
      for (let i = 0; i < N; i++) {
        if (MAIN(i) == MAIN((i + N - 1) % N)) continue;
        let a = LOGE - 0.03;
        Q(
          M.concrete,
          0xc9c9c3,
          pt(i, a, RAKE(a) - 3),
          pt(i, 1, RAKE(a) - 3),
          pt(i, 1, ROOF_O),
          pt(i, a, ROOF_O + 0.4),
          [0, 0],
          [3, 0],
          [3, 3],
          [0, 3],
        );
      }
      // Terrassengeländer und Lampenreihen am Dachrand
      let L = placeBuilder();
      for (let i = 0; i < N; i++) {
        if (gateAt.has(i)) continue;
        let n = Math.max(2, Math.round((cumI[i + 1] - cumI[i]) / 1.7)),
          a = pt(i, EDGE + 0.035, ROOF_I - 0.32),
          b = pt(i + 1, EDGE + 0.035, ROOF_I - 0.32),
          a2 = pt(i, EDGE + 0.012, ROOF_I - 0.14),
          b2 = pt(i + 1, EDGE + 0.012, ROOF_I - 0.14);
        if (!MAIN(i)) {
          let p = pt(i, 1.05, DECK + 1.35),
            q = pt(i + 1, 1.05, DECK + 1.35);
          bar(p, q, 0.07, 0.07, 0xb9bfc1);
        }
        if (i % 3 != 2)
          for (let j = 0; j < n; j++) {
            let m = (P, Q2, f) => P.map((v, k) => v + (Q2[k] - v) * f),
              f = (j + 0.25) / n,
              g = (j + 0.75) / n;
            L.quad(M.lamp, 0xffffff, m(a, b, f), m(a, b, g), m(a2, b2, g), m(a2, b2, f));
          }
      }
      // Flutlichtrahmen auf dem Dach: zwei Pfosten, schräge Streben, Lampenfeld
      for (let [u, v, w] of [
        [-27, -42, 1],
        [27, -42, 1],
        [-27, 42, -1],
        [27, 42, -1],
        [-61.5, -10, 2],
        [61.5, 10, -2],
      ]) {
        let along = Math.abs(w) == 1,
          P = (m, d, y) =>
            along ? PT(u + m, v - d * w, Y0 + y) : PT(u - d * Math.sign(w) * -1 * -1, v + m, Y0 + y),
          b = ROOF_I + 0.5,
          T2 = b + 5.2;
        for (let m of [-3.2, 3.2]) {
          bar(P(m, 0, b), P(m * 1.02, -0.6, T2), 0.16, 0.16, 0xc5cacc);
          bar(P(m, 4, b), P(m, -0.3, T2 - 1), 0.12, 0.12, 0xc5cacc);
        }
        for (let y of [T2 - 1.5, T2]) bar(P(-4.1, -0.5, y), P(4.1, -0.5, y), 0.14, 0.14, 0xc5cacc);
        for (let y of [T2 - 1.5, T2])
          for (let m = -3.8; m < 4; m += 1.08) {
            let c = P(m, -0.75, y);
            put('part', ...c, ANG, 0.62, 0.55, 0.5, 0x596064);
            let q = (dm, dy) => P(m + dm, -1.05, y + dy);
            L.quad(M.lamp, 0xffffff, q(-0.26, -0.24), q(0.26, -0.24), q(0.26, 0.24), q(-0.26, 0.24));
          }
      }
      L.flush(group, false);
      // Grosse Buchstaben auf dem Dachrand, Norden und Süden
      for (let s of [-1, 1]) {
        let v = s * (s < 0 ? 63.3 : 61.9),
          y = Y0 + ROOF_O + 0.9,
          w = 29,
          h = 3.5,
          f = (m, o, c) =>
            Q(
              m,
              c,
              PT(-w * s, v + o, y),
              PT(w * s, v + o, y),
              PT(w * s, v + o, y + h),
              PT(-w * s, v + o, y + h),
            );
        f(M.roofLetters, 0, 0xffffff);
        f(M.roofShade, -s * 0.35, 0xffffff);
        put('part', ...PT(0, v - s * 0.18, y - 0.05), ANG, w * 2, 0.14, 0.3, stahl);
        for (let m = -26; m <= 26; m += 5.8)
          bar(PT(m, v - s * 0.3, y + 2.2), PT(m, v - s * 2.4, y - 0.3), 0.1, 0.1, stahl);
      }
      // Schild über den Läden, Werbesäule an der Strasse
      for (let [u, w] of [
        [-52, 9],
        [14, 10],
      ]) {
        let i = OUT.findIndex((p, k) => p[1] > 40 && p[0] >= u && OUT[(k + 1) % N][0] < u),
          a = uv(i, 1.065),
          b = uv(i + 1, 1.065),
          d = [b[0] - a[0], b[1] - a[1]],
          l = hypot(...d),
          e = d.map((v) => v / l),
          m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (i >= 0)
          Q(
            M.shop,
            0xffffff,
            PT(m[0] - (e[0] * -w) / 2, m[1] - (e[1] * -w) / 2, Y0 + 4.2),
            PT(m[0] + (e[0] * -w) / 2, m[1] + (e[1] * -w) / 2, Y0 + 4.2),
            PT(m[0] + (e[0] * -w) / 2, m[1] + (e[1] * -w) / 2, Y0 + 5.5),
            PT(m[0] - (e[0] * -w) / 2, m[1] - (e[1] * -w) / 2, Y0 + 5.5),
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          );
      }
      {
        let X = -5337,
          Z = 1873,
          g = -17.3,
          w = 1.5,
          e = [cos(0.1) * w, sin(0.1) * w],
          h = 17;
        for (let s of [-1, 1]) {
          let d = [-0.35 * s * sin(0.1), 0.35 * s * cos(0.1)];
          Q(
            M.pylon,
            0xffffff,
            [X - e[0] * s + d[0], g, Z - e[1] * s + d[1]],
            [X + e[0] * s + d[0], g, Z + e[1] * s + d[1]],
            [X + e[0] * s + d[0], g + h, Z + e[1] * s + d[1]],
            [X - e[0] * s + d[0], g + h, Z - e[1] * s + d[1]],
          );
        }
        put('part', X, g + h / 2, Z, -0.1, 3.1, h + 0.1, 0.6, 0xd7dad8);
        t.trunks.push([X, Z, 1.5]);
      }
      // Anbau im Westen (Kassen, Fanshop, Rampe zum Parkhaus): Ladenband, graublaues Blech, Dachrand
      const annex = (ua, ub, va, vb, top) => {
        for (let [a, b, c, d] of [
          [ua, va, ub, va],
          [ub, va, ub, vb],
          [ub, vb, ua, vb],
          [ua, vb, ua, va],
        ]) {
          let l = hypot(c - a, d - b),
            n = Math.max(1, Math.round(l / 5)),
            h = (top - Y0 - 4.6) / 4;
          Q(M.concrete, 0x9a9a94, PT(a, b, -22), PT(c, d, -22), PT(c, d, Y0 + 0.3), PT(a, b, Y0 + 0.3));
          Q(
            M.glass,
            0xffffff,
            PT(a, b, Y0 + 0.3),
            PT(c, d, Y0 + 0.3),
            PT(c, d, Y0 + 4.6),
            PT(a, b, Y0 + 4.6),
            [0, 0],
            [n, 0],
            [n, 1],
            [0, 1],
          );
          Q(
            M.clad,
            0x9db3b0,
            PT(a, b, Y0 + 4.6),
            PT(c, d, Y0 + 4.6),
            PT(c, d, top),
            PT(a, b, top),
            [0, 0],
            [l / 4, 0],
            [l / 4, h],
            [0, h],
          );
          Q(M.roofM, 0x3f474b, PT(a, b, top), PT(c, d, top), PT(c, d, top + 0.7), PT(a, b, top + 0.7));
        }
        Q(
          M.roofM,
          0x9a9fa2,
          PT(ua, va, top),
          PT(ub, va, top),
          PT(ub, vb, top),
          PT(ua, vb, top),
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
        );
      };
      westcenter(t, B, M);
      annex(-140, -99, -61, 14, 7.02);
      annex(-99, -86, -58, 14, 4);
      // Einfahrt ins Parkhaus an der Südseite des Anbaus
      put('part', ...PT(-120, 14.1, -14.2), ANG, 9, 3.6, 0.3, 0x15191b);
      put('part', ...PT(-120, 14.3, -12.1), ANG, 9.8, 0.7, 0.5, 0xf0c32c);
      B.flush(group);
      // Spielfeld mit Umlauf; wirft keinen Schatten auf sich selbst
      let P2 = placeBuilder(),
        q = (u, v) => PT(u, v, Y0 + 0.09);
      P2.quad(
        M.pitch,
        0xffffff,
        q(-HA, -HB),
        q(HA, -HB),
        q(HA, HB),
        q(-HA, HB),
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      );
      P2.flush(group, false);
      // Tore mit Netz
      let B3 = placeBuilder();
      for (let s of [-1, 1]) {
        let u = 52.5 * s,
          d = 2.3 * s,
          h = 2.44;
        for (let v of [-3.66, 3.66]) {
          put('part', ...PT(u, v, Y0 + h / 2), ANG, 0.12, h, 0.12, 0xf6f6f0);
          bar(PT(u + d, v, Y0), PT(u + d, v, Y0 + h - 0.3), 0.06, 0.06, 0xd5d8d8);
          bar(PT(u, v, Y0 + h), PT(u + d, v, Y0 + h - 0.3), 0.06, 0.06, 0xd5d8d8);
        }
        put('part', ...PT(u, 0, Y0 + h), ANG, 0.12, 0.12, 7.44, 0xf6f6f0);
        B3.quad(
          M.net,
          0xffffff,
          PT(u + d, -3.66, Y0),
          PT(u + d, 3.66, Y0),
          PT(u + d, 3.66, Y0 + h - 0.3),
          PT(u + d, -3.66, Y0 + h - 0.3),
          [0, 0],
          [12, 0],
          [12, 4],
          [0, 4],
        );
        for (let v of [-3.66, 3.66])
          B3.quad(
            M.net,
            0xffffff,
            PT(u, v, Y0),
            PT(u + d, v, Y0),
            PT(u + d, v, Y0 + h - 0.3),
            PT(u, v, Y0 + h),
            [0, 0],
            [4, 0],
            [4, 4],
            [0, 4],
          );
        B3.quad(
          M.net,
          0xffffff,
          PT(u, -3.66, Y0 + h),
          PT(u, 3.66, Y0 + h),
          PT(u + d, 3.66, Y0 + h - 0.3),
          PT(u + d, -3.66, Y0 + h - 0.3),
          [0, 0],
          [12, 0],
          [12, 4],
          [0, 4],
        );
      }
      // Werbebanden rund ums Feld, offen vor den Zugängen und den Trainerbänken
      let run = 0,
        bande = (a, b, c, d) => {
          let l = hypot(c - a, d - b),
            e = [(c - a) / l, (d - b) / l],
            n = [-e[1] * 0.3, e[0] * 0.3];
          for (let [o, x0, x1] of [
            [1, 0, 1],
            [0, 1, 0],
          ])
            B3.quad(
              M.boards,
              0xffffff,
              PT(a + n[0] * o, b + n[1] * o, Y0),
              PT(c + n[0] * o, d + n[1] * o, Y0),
              PT(c + n[0] * o, d + n[1] * o, Y0 + 0.95),
              PT(a + n[0] * o, b + n[1] * o, Y0 + 0.95),
              [(run + l * x0) / 24, 0],
              [(run + l * x1) / 24, 0],
              [(run + l * x1) / 24, 1],
              [(run + l * x0) / 24, 1],
            );
          run += l;
          B3.quad(
            M.boards,
            0x1d2326,
            PT(a, b, Y0 + 0.95),
            PT(c, d, Y0 + 0.95),
            PT(c + n[0], d + n[1], Y0 + 0.95),
            PT(a + n[0], b + n[1], Y0 + 0.95),
            [0.01, 0],
            [0.011, 0],
            [0.011, 0.1],
            [0.01, 0.1],
          );
          let r = [a, b, c, d].reduce((s, v, i, A) => (i & 1 ? [...s, ...WP(A[i - 1], v)] : s), []),
            [X, Z, U, W] = r,
            p = 0.25;
          t.solids.push([
            Math.min(X, U) - p,
            Math.max(X, U) + p,
            Math.min(Z, W) - p,
            Math.max(Z, W) + p,
            [
              ...WP(a - e[1] * -0.2, b - e[0] * 0.2),
              ...WP(c - e[1] * -0.2, d - e[0] * 0.2),
              ...WP(c - e[1] * 0.5, d + e[0] * 0.5),
              ...WP(a - e[1] * 0.5, b + e[0] * 0.5),
            ],
          ]);
        };
      bande(46, 37, -46, 37);
      bande(-51, 36.4, -56.4, 31);
      bande(-56.4, 31, -56.4, 22.5);
      bande(-56.4, 14, -56.4, -31);
      bande(-56.4, -31, -51, -36.4);
      bande(51, -36.4, 56.4, -31);
      bande(-46, -37, -17, -37);
      bande(17, -37, 46, -37);
      bande(56.4, -31, 56.4, -4.5);
      bande(56.4, 4.5, 56.4, 31);
      bande(56.4, 31, 51, 36.4);
      B3.flush(group);
      // Spielertunnel zwischen den Trainerbänken, mit ausgefahrenem Zelt
      for (let v = 0; v < 5; v++)
        put('part', ...PT(0, -38.6 + v * 0.8, Y0 + 2.55), ANG, 3.3, 0.12, 0.82, v % 2 ? 0xf4f4ef : gruen);
      for (let s of [-1, 1])
        for (let v = 0; v < 5; v++)
          put(
            'part',
            ...PT(s * 1.6, -38.6 + v * 0.8, Y0 + 1.25),
            ANG,
            0.1,
            2.5,
            0.82,
            v % 2 ? 0xf4f4ef : gruen,
          );
      put('part', ...PT(0, -39.2, Y0 + 1.3), ANG, 3.1, 2.5, 0.3, 0x0f1214);
      for (let u of [-9.5, 9.5]) {
        put('part', ...PT(u, -38.9, Y0 + 1.1), ANG, 10, 2.2, 0.12, 0x2c3236);
        put('pane', ...PT(u, -38.8, Y0 + 1.25), ANG, 9.8, 1.7, 1, 0xcfe3ea);
        put('part', ...PT(u, -37.9, Y0 + 2.25), ANG, 10.4, 0.12, 2.1, 0xdfe7e9);
        for (let s of [-1, 1]) put('part', ...PT(u + s * 4.9, -38, Y0 + 1.1), ANG, 0.12, 2.2, 1.9, 0xb9c4c8);
        for (let k = -4; k <= 4; k++) {
          put('part', ...PT(u + k * 1.02, -38.2, Y0 + 0.5), ANG, 0.55, 0.14, 0.5, gruen);
          put('part', ...PT(u + k * 1.02, -38.5, Y0 + 0.9), ANG, 0.55, 0.75, 0.12, gruen);
        }
      }
      // Eckfahnen
      for (let [u, v] of [
        [-52.5, -34],
        [52.5, -34],
        [52.5, 34],
        [-52.5, 34],
      ]) {
        put('part', ...PT(u, v, Y0 + 0.75), 0, 0.05, 1.5, 0.05, 0xf6f6f0);
        put('part', ...PT(u + 0.2, v, Y0 + 1.3), ANG, 0.42, 0.32, 0.02, 0xf2c232);
      }
      // Videowände unter dem Dachrand an den Schmalseiten
      let V = placeBuilder();
      for (let s of [-1, 1]) {
        let u = (HA + 4.2) * s,
          v = s < 0 ? -6 : 6,
          y0 = Y0 + 17.2,
          y1 = Y0 + 22.6,
          w = 6.4;
        V.quad(
          M.screen,
          0xffffff,
          PT(u, v - w * s, y0),
          PT(u, v + w * s, y0),
          PT(u, v + w * s, y1),
          PT(u, v - w * s, y1),
        );
        put('part', ...PT(u + 0.35 * s, v, (y0 + y1) / 2), ANG, 0.5, y1 - y0 + 0.5, w * 2 + 0.5, 0x22282b);
        for (let m of [-4, 4])
          bar(PT(u + 0.35 * s, v + m, y1), PT(u + 0.35 * s, v + m, Y0 + ROOF_I), 0.16, 0.16, stahl);
      }
      V.flush(group, false);
      squad(group);
    }
  }
}
