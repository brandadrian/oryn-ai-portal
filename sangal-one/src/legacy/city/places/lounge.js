// SANGAL ONE · Roter Platz (Stadtlounge) im Bleicheli: roter Gummiboden über Strassen und Möbel, Leuchten an Seilen, Häuser der Raiffeisen
// Umriss des Bodens nach OpenStreetMap (Belag tartan), Lage der Möbel aus freien Fotos zurückgerechnet
import * as T from 'three';
import { game } from '../../core/state.js';
import { QUARTER_HOUSES, landmark, nearCrown, stemGeo, stemMat } from '../district-build.js';
import { inCore, inRing } from '../districts.js';
import { KIT, dice, plasterTex, put } from '../facades.js';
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
import { drape, footprint } from '../terrain.js';
import { leafMat } from '../trees.js';
import { slat } from '../../core/parts.js';
import { umbrella } from '../street.js';
import { measured } from '../../core/loaded-data.js';

export function setup() {
  {
    const ROT = 0xc8302b;
    // Häuser der Kachel: Form bleibt vermessen, Fassade entsteht hier (hide) oder mit dem Baukasten
    Object.assign(QUARTER_HOUSES, {
      145470765: { hide: true },
      145467078: { hide: true },
      145467068: { hide: true },
      145470761: {
        wall: 0xc4b393,
        roof: 0x7d6a5c,
        stone: 0xb5a384,
        shutter: null,
        kind: 'plain',
        hood: true,
        axis: 2.3,
        w: 1.15,
        h: 1.9,
        floors: 5,
        shop: false,
        group: 1,
      },
      1470025088: {
        wall: 0xb7a49f,
        roof: 0x77716c,
        stone: 0xa3928d,
        shutter: null,
        kind: 'plain',
        hood: false,
        axis: 2.4,
        w: 1.1,
        h: 1.25,
        floors: 4,
        shop: false,
        group: 1,
      },
      145470811: {
        wall: 0xd6d0c4,
        roof: 0x8b8a86,
        stone: 0xbdb7ab,
        shutter: null,
        kind: 'plain',
        hood: false,
        axis: 3.2,
        w: 2,
        h: 1.6,
        floors: 6,
        group: 1,
        signColor: '#e4dccb',
        signText: '#4a3a2c',
        shops: ['Mamma Assunta'],
      },
      1470026302: {
        wall: 0xa9a49b,
        roof: 0x8a8780,
        stone: 0x98938a,
        shutter: null,
        kind: 'plain',
        axis: 2.8,
        w: 1.5,
        h: 1.5,
        shop: false,
        group: 1,
      },
      145470767: {
        wall: 0x8d8c87,
        roof: 0x80807c,
        stone: 0x777670,
        shutter: null,
        kind: 'plain',
        axis: 2.1,
        w: 1.6,
        h: 1.8,
        shop: false,
        group: 1,
      },
      145467083: {
        wall: 0x9ca09f,
        roof: 0x868985,
        stone: 0x8a8e8d,
        shutter: null,
        kind: 'plain',
        axis: 2.6,
        w: 1.7,
        h: 1.9,
        shop: false,
        group: 1,
      },
    });

    // Umrisse [x,z,x,z,...]: Platz mit Schreiner-, Frongarten- und Bleichestrasse, Hof im Westen, Gartenstrasse
    const PLATZ = [
      -310, 253, -302.3, 282.3, -332.1, 290.2, -336.3, 291.3, -343.9, 297.3, -342.1, 302.3, -339.2, 305.8,
      -328.3, 302.9, -323.6, 324, -310.8, 320.6, -315.8, 301.6, -298.8, 297, -278.2, 291.5, -271.7, 316.1,
      -267.8, 313.9, -251.8, 304.5, -246.4, 299.8, -281, 268.6, -288.3, 266.5, -299.2, 251.4, -292.2, 246.8,
      -288.8, 244.3, -287.9, 239, -293.6, 233, -295.5, 233.6, -303.8, 209.2, -305.9, 204.8, -315.9, 191.8,
      -318.3, 189.6, -326.2, 195.5, -321.2, 199.2, -313, 208, -310.1, 219.4, -307.6, 229.1, -304.6, 240.5,
      -311.6, 242.3, -318.2, 243.9, -330.7, 246.4, -336.7, 248, -334.4, 256.5, -333.7, 259.2,
    ];
    const HOF = [
      -337.5, 247.8, -334, 259.5, -328.8, 289.5, -332, 290.6, -338.2, 290.4, -344.7, 283, -344.9, 262, -341,
      256,
    ];
    const GARTEN = [
      -335.5, 326.5, -333, 334.2, -316, 332, -304, 328.5, -293, 324.5, -280, 318.5, -271.5, 312.2, -267.8,
      313, -251.8, 304.2, -250, 299, -243.6, 293.6, -231.2, 300.4, -241.5, 309.4, -233, 315.5, -231.5, 326,
      -254, 336.6, -256, 339.8, -267.3, 330.6, -275.5, 337, -281.5, 340.4, -300, 344.5, -318, 347, -334,
      347.6,
    ];
    const FAHRBAHN = [
      -334, 342, -326, 341.1, -317.7, 339.8, -308.3, 337.7, -297.9, 334.2, -287.3, 330.1, -276.1, 324.5,
      -266.1, 318.7, -257.5, 313.3, -248, 307.2, -240, 300.6, -236.4, 297.9,
    ];
    const inRed = (X, Z) => [PLATZ, HOF, GARTEN].some((r) => inRing(r, X, Z));

    // Gummi: feines Korn, Farbe je Ecke; zwei Lagen gegen Flimmern auf dem Gelände
    const korn = plasterTex(34),
      gummi = (k, c, rauh = 46) => {
        let m = new T.MeshStandardMaterial({
          map: tex(256, 256, (g, f) => {
            f(0, 0, 256, 256, '#f2f2f2');
            for (let i = 0; i < 5; i++) {
              let X = rand() * 256,
                Y = rand() * 256,
                r = 40 + rand() * 70,
                l = g.createRadialGradient(X, Y, 0, X, Y, r);
              l.addColorStop(0, rand() < 0.5 ? '#ffffff55' : '#8a8a8a30');
              l.addColorStop(1, '#ffffff00');
              f(0, 0, 256, 256, l);
            }
            grain(g, rauh);
          }),
          color: c,
          roughness: 0.86,
          side: T.DoubleSide,
        });
        if (k) {
          m.polygonOffset = true;
          m.polygonOffsetFactor = m.polygonOffsetUnits = -k;
        }
        return m;
      };
    const boden = gummi(6, 0xcd3d35),
      fahrbahn = gummi(8, 0xbc8f88),
      moebel = gummi(0, ROT, 14),
      glatt = new T.MeshStandardMaterial({ color: 0xc2352a, roughness: 0.16, side: T.DoubleSide });
    // Leuchtenhaut, Beton, Metallkleid, Klinker
    const haut = new T.MeshStandardMaterial({
      map: tex(128, 64, (g, f) => {
        f(0, 0, 128, 64, '#f6ecdd');
        for (let i = 0; i < 26; i++) {
          let X = rand() * 128,
            Y = rand() * 64,
            r = 8 + rand() * 22,
            l = g.createRadialGradient(X, Y, 0, X, Y, r);
          l.addColorStop(0, i % 2 ? '#e6cfb03a' : '#ffffff44');
          l.addColorStop(1, '#ffffff00');
          f(X - r, Y - r, 2 * r, 2 * r, l);
        }
        grain(g, 9);
      }),
      roughness: 0.55,
      emissive: 0x4a3c2e,
    });
    const lamellen = mat(
      tex(128, 256, (g, f) => {
        f(0, 0, 128, 256, '#9ba1a0');
        for (let y = 0; y < 256; y += 32) {
          f(0, y, 128, 5, '#5f6565');
          f(0, y + 5, 128, 4, '#c0c6c4');
          f(0, y + 20, 128, 12, '#8f9594');
        }
        grain(g, 10);
      }),
      0xe2e6e4,
    );
    const klinker = mat(
      tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, '#3a3635');
        for (let y = 0; y < 256; y += 8)
          for (let x = -(y % 24) * 3; x < 256; x += 44 + rand() * 26) {
            let l = 52 + rand() * 34;
            f(x, y + 1, 42, 6, `rgb(${l | 0},${(l * 0.93) | 0},${(l * 0.92) | 0})`);
          }
        grain(g, 16);
      }),
    );
    const beton = mat(plasterTex(16), 0xb3aea7),
      flachdach = mat(plasterTex(26), 0x8d8c87);
    const strich = (w, h, fn) => {
      let m = new T.MeshStandardMaterial({
        map: tex(w, h, (g, f) => {
          g.clearRect(0, 0, w, h);
          g.lineCap = g.lineJoin = 'round';
          fn(g, f);
        }),
        transparent: true,
        roughness: 0.8,
        polygonOffset: true,
        polygonOffsetFactor: -12,
        polygonOffsetUnits: -12,
        depthWrite: false,
        side: T.DoubleSide,
      });
      return m;
    };
    // Gemalte Zeichen: Velos und Roller weiss, Autos gelb
    const zeichen = (farbe, auto) =>
      strich(512, 512, (g) => {
        g.strokeStyle = farbe;
        g.lineWidth = 8;
        let kreis = (x, y, r) => {
            g.beginPath();
            g.arc(x, y, r, 0, 7);
            g.stroke();
          },
          zug = (p) => {
            g.beginPath();
            for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
            g.stroke();
          };
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++) {
            g.save();
            g.translate(12 + i * 126, 24 + j * 124);
            g.scale(0.84, 0.84);
            if (auto) {
              kreis(28, 72, 14);
              kreis(92, 72, 14);
              zug([10, 72, 6, 50, 24, 42, 40, 20, 78, 18, 96, 42, 116, 50, 118, 70, 108, 72]);
              zug([44, 72, 76, 72]);
            } else if ((i + j) % 2) {
              kreis(24, 66, 24);
              kreis(98, 66, 24);
              zug([24, 66, 48, 28, 86, 28, 98, 66]);
              zug([48, 28, 62, 66, 86, 28]);
              zug([62, 66, 24, 66]);
              zug([40, 16, 54, 16]);
              zug([86, 28, 82, 10, 98, 8]);
            } else {
              zug([
                20, 10, 30, 12, 34, 24, 12, 62, 14, 74, 110, 74, 106, 40, 96, 26, 70, 26, 70, 46, 58, 58, 44,
                56, 34, 36,
              ]);
              kreis(32, 80, 12);
              kreis(92, 80, 12);
            }
            g.restore();
          }
      });
    const veloZeichen = zeichen('#f5efe8'),
      autoZeichen = zeichen('#e6bf3c', true),
      gelb = mat(null, 0xe3b93a),
      steinband = mat(null, 0x8e9696);
    for (let m of [gelb, steinband]) {
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = -12;
    }
    const plakat = tex(1024, 512, (g, f) => {
      f(0, 0, 1024, 512, '#d8d4c8');
      let r = dice(81),
        w = ['#5d2f86', '#e9e4d8', '#c63a2f', '#1f7f6a', '#22262c', '#e3b13c', '#3a6fae', '#d77aa0'],
        t = ['KONZERT', 'THEATER', 'MUSEUM', 'LESUNG', 'ZIRKUS', 'TANZ', 'FILM', 'MARKT'];
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 7; i++) {
          let h = j ? 118 : 250,
            y = j ? 256 + (j - 1) * 126 : 4,
            x = i * 146 + 4,
            c = w[(i * 3 + j * 5) % 8];
          f(x, y, 138, h, c);
          g.fillStyle = w[(i * 3 + j * 5 + 3) % 8];
          g.beginPath();
          g.ellipse(x + 50 + r() * 50, y + h * 0.45, 20 + r() * 34, 20 + r() * h * 0.22, r() * 3, 0, 7);
          g.fill();
          g.fillStyle = (i * 3 + j * 5) % 8 == 1 ? '#22262c' : '#fff8ea';
          g.font = 'bold 25px Arial';
          g.fillText(t[(i + j * 3) % 8], x + 8, y + h - 14);
        }
    });
    const plakatMat = new T.MeshStandardMaterial({ map: plakat, roughness: 0.7 });
    const wasser = new T.MeshStandardMaterial({
      map: tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, '#c43a20');
        for (let i = 0; i < 120; i++) {
          g.strokeStyle = ['#ff8a5a55', '#ffd9c244', '#7e1f1244', '#e8583055'][i % 4];
          g.lineWidth = 1 + rand() * 3;
          g.beginPath();
          let x = rand() * 256,
            y = rand() * 256;
          g.moveTo(x, y);
          g.bezierCurveTo(x + 20, y - 9, x + 40, y + 12, x + 50 + rand() * 30, y + rand() * 8);
          g.stroke();
        }
      }),
      roughness: 0.12,
      side: T.DoubleSide,
    });

    // Knollenform der Leuchten
    const knolle = new T.SphereGeometry(0.5, 26, 18);
    {
      let p = knolle.attributes.position,
        v = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).multiplyScalar(2);
        let { x: a, y: b, z: c } = v,
          k = 1 + 0.07 * sin(2.1 * a + 1.3 * c) + 0.06 * cos(2.6 * c - b) + 0.05 * sin(3 * a * b);
        if (b > 0) k -= 0.16 * Math.exp(-((a - 0.15) ** 2 + c * c) * 7);
        p.setXYZ(i, a * k * 0.5, b * k * 0.37, c * k * 0.5);
      }
      knolle.computeVertexNormals();
    }
    // Vase und Porsche gehören zu den Möbeln, alles ein Netz
    function weich() {
      let P = [],
        U = [],
        I = [];
      return {
        P,
        netz(R, zu) {
          let b = P.length / 3,
            n = R[0].length;
          for (let r of R)
            for (let p of r) {
              P.push(...p);
              U.push((p[0] + p[1] * 0.7) / 1.6, (p[2] + p[1] * 0.7) / 1.6);
            }
          let J = [],
            V = 0,
            m = [0, 1, 2].map((k) =>
              k == 1
                ? Math.min(...R.map((r) => Math.min(...r.map((p) => p[1]))))
                : R.flat().reduce((a, p) => a + p[k], 0) / n / R.length,
            ),
            q = (i, k) => P[i * 3 + k] - m[k];
          for (let j = 1; j < R.length; j++)
            for (let i = 0; i < (zu ? n : n - 1); i++) {
              let k = (i + 1) % n,
                A = b + (j - 1) * n + i,
                B = b + (j - 1) * n + k,
                C = b + j * n + k,
                D = b + j * n + i;
              J.push(A, B, C, A, C, D);
            }
          // Vorderseite immer nach aussen, sonst stimmen die Schatten nicht
          for (let i = 0; i < J.length; i += 3) {
            let [a, c, d] = [J[i], J[i + 1], J[i + 2]];
            V +=
              q(a, 0) * (q(c, 1) * q(d, 2) - q(c, 2) * q(d, 1)) -
              q(a, 1) * (q(c, 0) * q(d, 2) - q(c, 2) * q(d, 0)) +
              q(a, 2) * (q(c, 0) * q(d, 1) - q(c, 1) * q(d, 0));
          }
          for (let i = 0; i < J.length; i += 3)
            V < 0 ? I.push(J[i], J[i + 2], J[i + 1]) : I.push(J[i], J[i + 1], J[i + 2]);
        },
        fertig() {
          let g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
          g.setIndex(I);
          g.computeVertexNormals();
          return g;
        },
      };
    }
    const rund = (pts, n = 44) =>
      new T.CatmullRomCurve3(
        pts.map(([a, b]) => new T.Vector3(a, 0, b)),
        true,
        'catmullrom',
        0.5,
      )
        .getSpacedPoints(n)
        .slice(0, n)
        .map((p) => [p.x, p.z]);
    // Umriss einer Liege von a nach b mit verschiedenen Halbbreiten
    function kapsel(ax, az, bx, bz, w0, w1, wm = (w0 + w1) / 2) {
      let l = hypot(bx - ax, bz - az),
        c = (bx - ax) / l,
        s = (bz - az) / l,
        q = (u, v) => [ax + u * c - v * s, az + u * s + v * c];
      return rund([
        q(-w0 * 0.75, 0),
        q(-w0 * 0.3, w0 * 0.8),
        q(l * 0.25, w0),
        q(l * 0.5, wm),
        q(l * 0.75, w1),
        q(l + w1 * 0.3, w1 * 0.8),
        q(l + w1 * 0.75, 0),
        q(l + w1 * 0.3, -w1 * 0.8),
        q(l * 0.75, -w1),
        q(l * 0.5, -wm * 0.85),
        q(l * 0.25, -w0),
        q(-w0 * 0.3, -w0 * 0.8),
      ]);
    }
    function block(ax, az, bx, bz, w, r = 0.25) {
      let l = hypot(bx - ax, bz - az),
        c = (bx - ax) / l,
        s = (bz - az) / l,
        q = (u, v) => [ax + u * c - v * s, az + u * s + v * c],
        o = [],
        n = Math.max(4, Math.round(l / 1.4));
      for (let i = 0; i <= n; i++) o.push(q(r + ((l - 2 * r) * i) / n, w / 2));
      o.push(q(l, w / 2 - r), q(l, -w / 2 + r));
      for (let i = n; i >= 0; i--) o.push(q(r + ((l - 2 * r) * i) / n, -w / 2));
      o.push(q(0, -w / 2 + r), q(0, w / 2 - r));
      return o;
    }
    // Möbel aus einem Umriss: unten Hohlkehle, oben Sitzfläche mit Buckeln [x,z,Höhe,Radius]; becken: innen vertieft
    function liege(N, o, h, buckel = [], becken, wand) {
      let cx = o.reduce((a, p) => a + p[0], 0) / o.length,
        cz = o.reduce((a, p) => a + p[1], 0) / o.length,
        H = (X, Z) =>
          h +
          buckel.reduce(
            (a, [u, w, b, r]) => a + b * Math.exp(-Math.pow(((X - u) ** 2 + (Z - w) ** 2) / r / r, 1.9)),
            0,
          );
      if (wand) {
        let R = [
          [1.015, 0],
          [1, 0.06],
          [1, 0.85],
          [0.985, 0.97],
          [0.95, 1],
          [0.5, 1],
          [0.02, 1],
        ].map(([k, f]) =>
          o.map(([X, Z]) => {
            let l = hypot(X - cx, Z - cz),
              m = k < 0.9 ? k : Math.max(0, 1 - (1 - k) * Math.max(1, Math.min(2.4, 4.4 / l))),
              U = cx + (X - cx) * m,
              V = cz + (Z - cz) * m;
            return [U, game.ground(U, V) + 0.02 + f * h, V];
          }),
        );
        N.netz(R, true);
        return [cx, cz];
      }
      // Rand in Metern nach innen versetzt, danach die Fläche bis zur Mitte
      let n = o.length,
        um =
          o.reduce((a, p, i) => {
            let q = o[(i + 1) % n];
            return a + p[0] * q[1] - q[0] * p[1];
          }, 0) > 0
            ? 1
            : -1,
        ein = (d) =>
          o.map(([X, Z], i) => {
            let a = o[(i + n - 1) % n],
              b = o[(i + 1) % n],
              dx = b[0] - a[0],
              dz = b[1] - a[1],
              l = hypot(dx, dz) || 1;
            return [X - (dz / l) * d * um, Z + (dx / l) * d * um];
          }),
        hoehe = (p, f) => {
          let [U, V] = p;
          return [U, game.ground(U, V) + 0.02 + f * H(U, V), V];
        };
      let R = (
        becken
          ? [
              [-0.04, 0],
              [0.13, 0.1],
              [0.13, 0.38],
              [0.03, 0.6],
              [0, 0.78],
              [0.05, 0.93],
              [0.16, 1],
              [0.36, 1],
              [0.5, 0.96],
              [0.56, 0.82],
              [0.58, 0.4],
            ]
          : [
              [-0.03, 0],
              [0.16, 0.09],
              [0.16, 0.34],
              [0.04, 0.58],
              [0, 0.76],
              [0.05, 0.92],
              [0.16, 1],
              [0.34, 1.01],
            ]
      ).map(([d, f]) => ein(d).map((p) => hoehe(p, f)));
      if (!becken) {
        let i0 = ein(0.34);
        for (let k of [0.86, 0.72, 0.58, 0.44, 0.3, 0.16, 0.02])
          R.push(i0.map(([X, Z]) => hoehe([cx + (X - cx) * k, cz + (Z - cz) * k], 1)));
      }
      N.netz(R, true);
      return [cx, cz];
    }
    // Geschwungenes Sofa: Querschnitt [nach hinten, Höhe] entlang einer Kurve
    function sofa(N, pts, prof) {
      let c = new T.CatmullRomCurve3(pts.map(([a, b]) => new T.Vector3(a, 0, b))),
        n = 34,
        R = [];
      for (let i = 0; i <= n; i++) {
        let u = i / n,
          p = c.getPointAt(u),
          q = c.getTangentAt(u),
          e = Math.sqrt(1 - Math.max(0, 1 - Math.min(u, 1 - u) * 9) ** 2),
          mid = 0.5;
        R.push(
          prof.map(([d, y]) => {
            let k = mid + (d - mid) * (0.25 + 0.75 * e);
            return [
              p.x + q.z * k,
              game.ground(p.x, p.z) + 0.02 + y * (0.55 + 0.45 * e) * (e > 0 ? 1 : 0),
              p.z - q.x * k,
            ];
          }),
        );
      }
      N.netz(R, false);
      return Array.from({ length: 9 }, (_, i) => c.getPointAt(i / 8));
    }
    function vase(N, X, Z, y, s = 1) {
      let P = [
        [0.02, 0],
        [0.74, 0],
        [0.74, 0.1],
        [0.5, 0.24],
        [0.36, 0.5],
        [0.38, 0.72],
        [0.8, 1.05],
        [1.16, 1.45],
        [1.2, 1.75],
        [1.02, 2.1],
        [0.68, 2.42],
        [0.55, 2.62],
        [0.58, 2.8],
        [0.78, 2.98],
        [0.72, 3.04],
        [0.5, 2.96],
        [0.02, 2.94],
      ];
      N.netz(
        P.map(([r, h]) =>
          Array.from({ length: 28 }, (_, i) => [
            X + s * r * cos((i * PI) / 14),
            y + h * s,
            Z + s * r * sin((i * PI) / 14),
          ]),
        ),
        true,
      );
    }
    // Sportwagen unter Gummi: Längsprofil für Haube und Kabine, quer abgerundet
    function wagen(N, X, Z, a) {
      let L = 4.45,
        c = cos(a),
        s = sin(a),
        y0 = game.ground(X, Z),
        ein = (T0, v) => {
          for (let i = 1; i < T0.length; i++)
            if (v <= T0[i][0]) {
              let k = Math.max(0, (v - T0[i - 1][0]) / (T0[i][0] - T0[i - 1][0]));
              k = k * k * (3 - 2 * k);
              return T0[i - 1][1] + (T0[i][1] - T0[i - 1][1]) * k;
            }
          return T0.at(-1)[1];
        };
      let haube = [
          [0, 0.02],
          [0.02, 0.42],
          [0.25, 0.56],
          [1.2, 0.74],
          [2.6, 0.84],
          [3.9, 0.84],
          [4.4, 0.66],
          [4.45, 0.02],
        ],
        dach = [
          [0.95, 0.0],
          [1.3, 0.8],
          [1.95, 1.24],
          [2.5, 1.29],
          [3.1, 1.16],
          [4, 0.84],
          [4.2, 0],
        ],
        breit = [
          [0, 0.72],
          [0.2, 0.84],
          [0.9, 0.92],
          [3.4, 0.94],
          [4.2, 0.86],
          [4.45, 0.7],
        ],
        q = [-1, ...Array.from({ length: 37 }, (_, i) => sin(((i / 18 - 1) * PI) / 2)), 1],
        R = [];
      for (let i = 0; i <= 56; i++) {
        let u = L * (0.5 - 0.5 * cos((PI * i) / 56)),
          w = ein(breit, u),
          b = ein(haube, u),
          d = ein(dach, u);
        R.push(
          q.map((v, j) => {
            let k = Math.abs(v),
              h = b * (1 - k ** 7 * 0.3),
              D = d * (k < 0.8 ? (1 - (k / 0.8) ** 4) ** 0.5 : 0);
            h = Math.max(h, D);
            let W = w * v * (1 - (h > b ? 0.0 : 0));
            if (j == 0 || j == q.length - 1) {
              h = 0;
              W *= 1.12;
            } else if (k == 1) h = b * 0.55;
            let U = u - L / 2;
            return [X + U * s + W * c, y0 + 0.02 + h, Z - U * c + W * s];
          }),
        );
      }
      N.netz(R, false);
    }

    // Form eines vermessenen Hauses mit eigenem Material
    function schale(t, id, wand, dach) {
      let s = t.shapes,
        ra = 0,
        wa = t.houses.reduce((a, h) => a + h.r, 0),
        out = [];
      for (let h of t.houses) {
        if (h.id == id) {
          for (let [von, n, m] of [
            [ra, h.r, dach],
            [wa, h.w, wand],
          ])
            for (let i = von * 9; i < (von + n) * 9; i += 9) {
              let p = [0, 3, 6].map((k) => [
                  t.cx + s[i + k] / 50,
                  s[i + k + 1] / 50,
                  t.cz + s[i + k + 2] / 50,
                ]),
                [a, b, c] = p,
                nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
                nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
                l = hypot(nx, nz) || 1;
              tri(
                m,
                ...p,
                p.flatMap(([x, y, z]) => (m == dach ? [x / 3, z / 3] : [(x * nz - z * nx) / l / 2, y / 2])),
              );
            }
          for (let w of h.p)
            out.push([
              t.cx + w[0] / 100,
              t.cz + w[1] / 100,
              t.cx + w[2] / 100,
              t.cz + w[3] / 100,
              w[4] / 100,
              w[5] / 100,
              w[6] / 100,
              w[7],
            ]);
        }
        ra += h.r;
        wa += h.w;
      }
      return out;
    }
    // Ortsrahmen einer Wand: m vom linken Ende, y über dem Wandfuss, d nach aussen
    function wand([X, Z, U, V, base, eave]) {
      let l = hypot(U - X, V - Z),
        rot = atan2(Z - V, U - X),
        at = (m, y, d = 0) => [X + m * cos(rot) + d * sin(rot), base + y, Z - m * sin(rot) + d * cos(rot)];
      return {
        l,
        H: eave - base,
        rot,
        at,
        put: (k, m, y, d, w, h, t, c) => put(k, ...at(m, y, d), rot, w, h, t, c),
        tafel: (M, m, y, w, h, d) =>
          quad(
            M,
            at(m - w / 2, y - h / 2, d),
            at(m + w / 2, y - h / 2, d),
            at(m + w / 2, y + h / 2, d),
            at(m - w / 2, y + h / 2, d),
            1,
            1,
          ),
      };
    }
    const schrift = (text, hoch) => {
      let k = text + hoch;
      return (schrift[k] ||= strich(hoch ? 80 : 640, hoch ? 640 : 80, (g) => {
        g.fillStyle = '#d8281f';
        g.font = 'bold 74px Arial';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (hoch) {
          g.translate(40, 320);
          g.rotate(-PI / 2);
        } else g.translate(320, 40);
        g.fillText(text, 0, 4, 620);
      }));
    };

    // Raster aus Betonpfeilern, Glas mit gelbem Rahmen und farbigen Feldern
    const FELDER = [
      0x1f2023, 0xe4e1d8, 0x4a3427, 0xb8b6c6, 0x27362f, 0xc9b184, 0x26282d, 0x8c3f2a, 0xd9d6cc, 0x3d2b2b,
      0x24262b, 0xb98f74,
    ];
    function betonraster(w, seed, tor) {
      let F = wand(w),
        n = 5,
        fh = F.H / n,
        r = dice(seed);
      for (let i = 0; i <= n; i++)
        F.put(
          'part',
          F.l / 2,
          Math.min(F.H - 0.2, i * fh + (i ? 0 : 0.12)),
          0.17,
          F.l + 0.5,
          i ? 0.42 : 0.3,
          0.36,
          i ? 0xbfbab2 : 0xa8a39b,
        );
      for (let i = 0; i < n; i++) {
        let m = 0.12,
          y = i * fh + fh / 2 + 0.02,
          h = fh - 0.42,
          k = Math.floor(r() * 3),
          j = 0;
        while (m < F.l - 0.5) {
          let art = (k + j++) % 3,
            W = art == 0 ? 1.72 : art == 1 ? 0.86 : 0.62;
          if (m + W > F.l - 0.15) W = F.l - 0.15 - m;
          if (W < 0.3) break;
          let c = m + W / 2,
            offen = tor && i == 0 && c > tor[0] - 0.5 && c < tor[1] + 0.5;
          if (!offen) {
            F.put('part', m - 0.02, y, 0.15, 0.24, h, 0.34, 0xc4bfb7);
            if (art == 2) F.put('part', c + 0.05, y, 0.06, W - 0.2, h, 0.08, FELDER[Math.floor(r() * 12)]);
            else {
              let L = 0.7 + r() * 0.3,
                g = new T.Color(L, L, L).getHex();
              F.put(r() < 0.2 ? 'curtain' : 'pane', c + 0.05, y, 0.035, W - 0.24, h - 0.06, 1, g);
              for (let s of [-1, 1])
                F.put('trim', c + 0.05 + s * (W / 2 - 0.15), y, 0.06, 0.07, h, 0.07, 0xb98a35);
              F.put('trim', c + 0.05, y - h / 2 + 0.05, 0.06, W - 0.2, 0.08, 0.07, 0xb98a35);
              if (art == 0) F.put('trim', c + 0.3, y, 0.05, 0.04, h, 0.04, 0x8f6d2e);
            }
          }
          m += W;
        }
        F.put('part', F.l - 0.1, y, 0.15, 0.24, h, 0.34, 0xc4bfb7);
      }
      if (tor) {
        let c = (tor[0] + tor[1]) / 2,
          b = tor[1] - tor[0];
        F.put('part', c, fh / 2, 0.03, b, fh - 0.4, 0.05, 0x3a3a3a);
        F.put('pane', c, fh / 2 - 0.15, 0.07, b - 1, fh - 0.8, 1, 0x9aa2a6);
        for (let q = -2; q <= 2; q++)
          F.put('trim', c + (q * b) / 5.4, fh / 2 - 0.15, 0.09, 0.07, fh - 0.8, 0.05, 0xa9adae);
        for (let s of [-1, 1]) F.put('part', c + (s * b) / 2, fh / 2, 0.3, 0.3, fh - 0.3, 0.6, 0xaaa59d);
        F.put('part', c, fh - 0.25, 0.55, b + 0.6, 0.2, 1, 0xb5b0a8);
        F.tafel(schrift('RAIFFEISEN', true), tor[0] + 0.25, fh / 2, 0.34, 2.2, 0.62);
      }
    }
    // Graues Metallkleid: gleichmässige hohe Fenster mit dunklem Rahmen
    function metallraster(w, seed, gross) {
      let F = wand(w),
        r = dice(seed);
      if (F.l < 1.4) return;
      let H = F.H,
        rows = [
          [0.35, 4.3],
          [4.95, 7.35],
          [8.35, 11.05],
          [12.0, 14.75],
          [15.7, 18.3],
        ].map(([a, b]) => [(a * H) / 18.95, (b * H) / 18.95]),
        n = Math.max(1, Math.round(F.l / 2.85)),
        s = F.l / n;
      for (let [a, b] of rows)
        for (let j = 0; j < n; j++) {
          let m = (j + 0.5) * s,
            y = (a + b) / 2,
            h = b - a,
            W = Math.min(1.75, s * 0.66),
            L = 0.78 + r() * 0.22;
          F.put('part', m, y, 0.02, W + 0.14, h + 0.14, 0.05, 0x3c4244);
          F.put('pane', m, y, 0.055, W, h, 1, new T.Color(L, L, L).getHex());
          F.put('trim', m + W * 0.28, y, 0.06, 0.07, h, 0.05, 0x4b5254);
          if (r() < 0.2) F.put('part', m - W * 0.14, y + h * 0.2, 0.05, W * 0.7, h * 0.6, 0.03, 0x9aa0a0);
        }
    }
    // Dunkler Klinker: breite und schmale Öffnungen im Wechsel, bronzene Läden, unten Glas
    function klinkerhaus(w, seed) {
      let F = wand(w),
        r = dice(seed);
      if (F.l < 4) return;
      let eg = 3.6,
        n = 5,
        fh = (F.H - eg - 1) / n;
      F.put('part', F.l / 2, eg / 2 - 0.1, 0.03, F.l - 0.5, eg - 0.3, 0.05, 0x201f1f);
      for (let m = 0.4, k = F.l / 2.3, j = 0; j < k - 0.4; j++) {
        let b = (F.l - 0.8) / Math.floor(k);
        if (j < Math.floor(k))
          F.put('pane', 0.4 + (j + 0.5) * b, eg / 2 - 0.1, 0.07, b - 0.1, eg - 0.5, 1, 0xcfd6d8);
      }
      for (let i = 0; i < n; i++) {
        let y = eg + fh * (i + 0.5),
          m = 0.9,
          j = i % 2;
        while (m < F.l - 1.3) {
          let W = j++ % 2 ? 1.25 : 2.35;
          if (m + W > F.l - 0.5) W = F.l - 0.6 - m;
          if (W < 0.8) break;
          let c = m + W / 2,
            h = fh * 0.74;
          F.put('part', c, y, 0.01, W + 0.1, h + 0.1, 0.05, 0x191818);
          if (W > 2) {
            let s = j % 4 == 1 ? 1 : -1;
            F.put('pane', c - s * 0.2, y, 0.07, W - 0.4, h, 1, 0xe2eaee);
            F.put('part', c + s * (W / 2 - 0.2), y, 0.06, 0.36, h, 0.06, 0x8a5f33);
          } else F.put('pane', c, y, 0.07, W, h, 1, 0xdde6ea);
          m += W + 0.55;
        }
      }
    }
    // Hochhaus: gläserne Stirnseiten mit Betonrippen, geschlossene runde Rückseite
    function turm(w, seed, glas) {
      let F = wand(w);
      if (!glas) {
        if (F.l > 1.2)
          for (let i = 2; i < 10; i += 3) F.put('pane', F.l / 2, i * 3.3 + 1.8, 0.03, 0.9, 0.7, 1, 0xaab4b8);
        return;
      }
      let n = Math.max(2, Math.round(F.l / 1.35)),
        s = F.l / n,
        fl = 10,
        fh = (F.H - 0.6) / fl;
      for (let i = 0; i < fl; i++) {
        for (let j = 0; j < n; j++) {
          F.put('pane', (j + 0.5) * s, i * fh + fh * 0.56, 0.03, s - 0.3, fh * 0.66, 1, 0xdbe5e6);
          F.put('part', (j + 0.5) * s, i * fh + fh * 0.12, 0.03, s - 0.3, fh * 0.2, 0.05, 0x7d8a86);
        }
        F.put('part', F.l / 2, i * fh + fh * 0.97, 0.08, F.l, 0.24, 0.2, 0xa29d96);
      }
      for (let j = 0; j <= n; j++) F.put('part', j * s, F.H / 2, 0.12, 0.24, F.H, 0.28, 0xa8a39c);
    }
    // Bandfenster der siebziger Jahre auf Stützen
    function baenderhaus(w, strasse) {
      let F = wand(w);
      if (F.l < 2) return;
      let eg = 3.3,
        n = 4,
        fh = (F.H - eg - 0.2) / n,
        k = Math.max(2, Math.round(F.l / 1.2)),
        s = F.l / k;
      F.put('part', F.l / 2, eg / 2, 0.02, F.l, eg, 0.05, 0x6e6c68);
      for (let j = 0; j < k; j++) F.put('pane', (j + 0.5) * s, 1.55, 0.06, s - 0.12, 2.5, 1, 0xb9c0c2);
      for (let i = 0; i < n; i++) {
        let y = eg + i * fh;
        F.put(
          'part',
          F.l / 2,
          y + 0.75,
          strasse ? 0.75 : 0.1,
          F.l + (strasse ? 1.2 : 0),
          1.5,
          strasse ? 1.4 : 0.2,
          0xd9dadc,
        );
        F.put(
          'part',
          F.l / 2,
          y + 2.45,
          strasse ? 0.55 : 0.05,
          F.l + (strasse ? 0.8 : 0),
          1.9,
          strasse ? 1 : 0.08,
          0xf0f0ee,
        );
        for (let j = 0; j < k; j++)
          F.put('pane', (j + 0.5) * s, y + 2.4, strasse ? 1.08 : 0.12, s - 0.22, 1.3, 1, 0xd3dcdf);
      }
      F.put(
        'part',
        F.l / 2,
        F.H - 0.1,
        strasse ? 0.75 : 0.1,
        F.l + (strasse ? 1.2 : 0.1),
        0.5,
        strasse ? 1.5 : 0.3,
        0xc9cacb,
      );
      if (strasse)
        for (let m = 1.2; m < F.l; m += 4.6) F.put('part', m, eg / 2, 1.15, 0.34, eg, 0.34, 0x8f8c86);
    }

    landmark('0,3', (t, group) => {
      let fest = (x, z, r) => t.trunks.push([x, z, r]),
        N = weich(),
        y = (X, Z) => game.ground(X, Z);
      // Boden auf das Gelände legen
      let flach = (ring, m, hoch) => {
        let p = [];
        for (let i = 0; i < ring.length; i += 2) p.push(new T.Vector2(ring[i], ring[i + 1]));
        let v = [],
          u = [];
        for (let d of T.ShapeUtils.triangulateShape(p, []))
          for (let k of T.ShapeUtils.isClockWise(d.map((i) => p[i])) ? d : [...d].reverse()) {
            v.push(p[k].x, hoch, p[k].y);
            u.push(p[k].x / 2.6, p[k].y / 2.6);
          }
        let [V, W] = drape(v, u, true),
          g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(V, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(W, 2));
        g.computeVertexNormals();
        let o = mesh(g, m, 0, 0, 0, group);
        o.castShadow = false;
        return o;
      };
      for (let r of [
        PLATZ,
        HOF,
        GARTEN,
        [-288.6, 261.8, -287.5, 267, -283, 268.6, -271.3, 260.4, -274.6, 255],
        [-299.2, 251.4, -288.3, 266.5, -284.5, 264, -295.5, 248.7],
      ])
        flach(r, boden, 0.012);
      let band = (mitte, b, versatz = 0) => {
        let L = [],
          R = [],
          n = mitte.length / 2;
        for (let i = 0; i < n; i++) {
          let a = Math.max(0, i - 1),
            c = Math.min(n - 1, i + 1),
            dx = mitte[c * 2] - mitte[a * 2],
            dz = mitte[c * 2 + 1] - mitte[a * 2 + 1],
            l = hypot(dx, dz),
            X = mitte[i * 2],
            Z = mitte[i * 2 + 1];
          L.push(X - (dz / l) * (versatz + b), Z + (dx / l) * (versatz + b));
          R.unshift(X - (dz / l) * (versatz - b), Z + (dx / l) * (versatz - b));
        }
        let q = [];
        for (let i = 0; i < R.length; i += 2) q.unshift([R[i], R[i + 1]]);
        return [...L, ...q.reverse().flat()];
      };
      flach(band(FAHRBAHN, 3.3), fahrbahn, 0.03);
      for (let s of [-3.4, 3.4]) flach(band(FAHRBAHN, 0.1, s), steinband, 0.035);
      let malen = (m, x, z, w, h, a) => {
        let q = (u, v) => {
          let X = x + u * cos(a) + v * sin(a),
            Z = z + u * sin(a) - v * cos(a);
          return [X, y(X, Z) + 0.1, Z];
        };
        quad(m, q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2), 1, 1);
      };
      malen(veloZeichen, -306.6, 206.6, 3.4, 3.4, -0.66);
      malen(veloZeichen, -300.6, 250.6, 3.4, 3.4, 0.66);
      malen(veloZeichen, -284.6, 271.2, 3.2, 3.2, 0.75);
      malen(autoZeichen, -268.5, 287.5, 4.2, 3.8, 0.75);
      for (let i = 0; i < 6; i++) {
        let k = (i - 2.5) * 1.05;
        malen(gelb, -246.6 + k * 0.55, 306.1 + k * 0.84, 3.2, 0.52, -0.57);
      }
      // Brunnen mit Buckeln, Wasserstrahl aus dem nördlichen
      let brunnen = rund(
        [
          [-292.2, 271.2],
          [-290.4, 271.2],
          [-289.3, 272.7],
          [-289, 274.3],
          [-287.6, 275.2],
          [-286.9, 276.6],
          [-287.7, 277.9],
          [-289.6, 277.5],
          [-291.4, 276.9],
          [-293, 276.3],
          [-293.7, 274.9],
          [-292.9, 273.3],
        ],
        56,
      );
      let [bx, bz] = liege(
        N,
        brunnen,
        0.55,
        [
          [-291.5, 271.7, 0.75, 1.1],
          [-287.2, 277, 0.5, 0.8],
        ],
        true,
      );
      {
        let p = [],
          u = [];
        for (let i = 0; i < 56; i++) {
          let A = brunnen[i],
            B = brunnen[(i + 1) % 56],
            q = ([X, Z]) => [bx + (X - bx) * 0.9, bz + (Z - bz) * 0.9],
            [a, b] = [q(A), q(B)],
            h = y(bx, bz) + 0.42;
          tri(
            wasser,
            [bx, h, bz],
            [a[0], h, a[1]],
            [b[0], h, b[1]],
            [bx / 3, bz / 3, a[0] / 3, a[1] / 3, b[0] / 3, b[1] / 3],
          );
        }
        let weg = (k) => [-291.3 + k * 2, y(bx, bz) + 1.3 + 1.9 * k - 2.8 * k * k, 271.8 + k * 2.5];
        for (let i = 0; i < 14; i++) {
          let a = weg(i / 14),
            b = weg((i + 1) / 14),
            l = hypot(b[0] - a[0], b[2] - a[2]);
          put(
            'trim',
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2,
            (a[2] + b[2]) / 2,
            -atan2(b[2] - a[2], b[0] - a[0]),
            hypot(l, b[1] - a[1]) * 0.85,
            0.03,
            0.03,
            0xf3f8f9,
            atan2(b[1] - a[1], l),
          );
        }
      }
      for (let [X, Z, r] of [
        [-291.4, 272.6, 1.3],
        [-291.6, 275.2, 1.9],
        [-289.2, 275.6, 1.9],
        [-287.9, 276.7, 1],
      ])
        fest(X, Z, r);
      // Liegen und Sofas rund um den Brunnen
      let reihe = (ax, az, bx, bz, r) => {
        let n = Math.ceil(hypot(bx - ax, bz - az) / r);
        for (let i = 0; i <= n; i++) fest(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, r);
      };
      liege(N, kapsel(-296.5, 275.4, -295.5, 270, 1.05, 1, 1.2), 0.46, [[-295.3, 271.9, 0.52, 1.15]]);
      reihe(-296.5, 275.4, -295.5, 270, 0.9);
      liege(N, kapsel(-288.9, 280.9, -285.6, 279.4, 1.05, 1.05, 1.15), 0.5, [
        [-288.1, 280, 0.45, 0.6],
        [-285.8, 278.9, 0.72, 1],
      ]);
      reihe(-288.9, 280.9, -285.6, 279.4, 0.95);
      let P = [
        [0.02, 0],
        [-0.02, 0.1],
        [0.03, 0.26],
        [-0.03, 0.4],
        [0.05, 0.47],
        [0.6, 0.47],
        [0.72, 0.54],
        [0.84, 0.84],
        [0.98, 0.98],
        [1.14, 0.95],
        [1.22, 0.8],
        [1.2, 0.4],
        [1.24, 0.05],
        [1.28, 0],
      ];
      for (let p of sofa(
        N,
        [
          [-280, 283.2],
          [-281.3, 281.9],
          [-283.4, 281.6],
          [-285.4, 282.6],
          [-286.6, 284.6],
        ],
        P.map(([d, h]) => [d - 0.1, h]),
      ))
        fest(p.x, p.z - 0.2, 0.75);
      // Tisch mit ovaler Platte
      {
        let a = 0.35,
          X = -283.3,
          Z = 284.9,
          h = y(X, Z);
        for (let [f, e, r] of [
          [0.72, 0.0, 1],
          [0.76, 0.06, 1],
          [0.72, 0.1, 1],
        ])
          0;
        let ring = (k, H) =>
          Array.from({ length: 36 }, (_, i) => {
            let u = 2.1 * k * cos((i * PI) / 18),
              v = 0.82 * k * sin((i * PI) / 18);
            return [X + u * cos(a) - v * sin(a), h + H, Z + u * sin(a) + v * cos(a)];
          });
        N.netz(
          [
            ring(0.02, 0.68),
            ring(0.9, 0.68),
            ring(0.99, 0.72),
            ring(1, 0.75),
            ring(0.97, 0.79),
            ring(0.02, 0.79),
          ],
          true,
        );
        liege(
          N,
          block(X - 0.9 * cos(a), Z - 0.9 * sin(a), X + 0.9 * cos(a), Z + 0.9 * sin(a), 0.42, 0.1),
          0.7,
          [],
          false,
          true,
        );
        reihe(X - 1.4 * cos(a), Z - 1.4 * sin(a), X + 1.4 * cos(a), Z + 1.4 * sin(a), 0.65);
      }
      // Sessel und Bänke vor dem grauen Haus, an der Ecke und im Hof
      liege(N, kapsel(-294.6, 288.5, -292.7, 288.1, 0.85, 0.95), 0.42, [[-292.9, 288.8, 0.62, 0.8]]);
      reihe(-294.6, 288.5, -292.7, 288.1, 0.8);
      liege(N, kapsel(-300.4, 290.4, -297.6, 289.7, 0.8, 0.85), 0.42, [[-299.6, 291, 0.6, 0.8]]);
      reihe(-300.4, 290.4, -297.6, 289.7, 0.75);
      for (let [a, b, c, d, w, h] of [
        [-297.3, 286.9, -295.8, 286.6, 1, 0.42],
        [-272.6, 290.2, -270.4, 292.2, 1.05, 0.48],
        [-270.8, 294.1, -268.6, 296.1, 1.05, 0.48],
        [-273.4, 294.3, -272, 297, 1, 0.46],
        [-267.6, 300.6, -266.6, 303, 1.05, 0.48],
        [-326, 296.4, -322.6, 295.5, 1, 0.46],
        [-320.4, 294.6, -318.2, 294, 1, 0.46],
      ]) {
        liege(N, block(a, b, c, d, w), h, [], false, true);
        reihe(a, b, c, d, w * 0.5);
      }
      liege(N, kapsel(-335.2, 287.2, -333.2, 286.7, 0.95, 1), 0.45, [[-333, 286.9, 0.75, 0.85]]);
      reihe(-335.2, 287.2, -333.2, 286.7, 0.85);
      liege(N, kapsel(-340.8, 279.6, -341.2, 275.2, 1, 1.1), 0.45, [[-341.6, 276.4, 0.6, 1]]);
      reihe(-340.8, 279.6, -341.2, 275.2, 0.95);
      liege(N, kapsel(-339.6, 269.6, -340.8, 266.4, 0.9, 1), 0.45, [[-340.8, 268, 0.55, 0.9]]);
      reihe(-339.6, 269.6, -340.8, 266.4, 0.9);
      // Lange Mauerbänke an der Gartenstrasse mit Vase
      for (let [a, b, c, d, w, h] of [
        [-241.8, 317, -256, 323.6, 1.75, 0.78],
        [-259.6, 323.2, -266.4, 327.4, 1.1, 0.5],
        [-268.6, 328.6, -277, 332.8, 1.1, 0.5],
        [-279.6, 334, -288, 337.2, 1.1, 0.5],
        [-290.4, 338, -297, 340, 1.1, 0.5],
      ]) {
        liege(N, block(a, b, c, d, w), h, [], false, true);
        reihe(a, b, c, d, w * 0.5);
      }
      vase(N, -247, 319.4, y(-247, 319.4) + 0.77);
      // Auto unter Gummi an der Schreinerstrasse
      {
        let a = -0.666,
          X = -313.2,
          Z = 199;
        wagen(N, X, Z, a);
        for (let k of [-1.5, -0.5, 0.5, 1.5]) fest(X + k * sin(a), Z - k * cos(a), 0.9);
        for (let s of [-1, 1])
          for (let k of [-1.32, 1.25]) {
            let o = new T.TorusGeometry(0.31, 0.05, 6, 18);
            let q = mesh(
              o,
              moebel,
              X + k * sin(a) + s * 0.93 * cos(a),
              y(X, Z) + 0.34,
              Z - k * cos(a) + s * 0.93 * sin(a),
              group,
            );
            q.rotation.y = -a + PI / 2;
            q.castShadow = false;
          }
      }
      // Bäume mit schmaler Krone; vermessene Bäume im roten Boden werden ersetzt
      let baeume = [
          [-293, 279, 8.4],
          [-266.4, 307.2, 7.2],
          [-247, 319.4, 4.4, 3.6],
          [-262.6, 325.9, 8],
          [-273, 331.6, 8.4],
          [-283.8, 336.4, 8],
          [-294, 340, 7.6],
        ],
        nichts = new T.Matrix4().makeScale(0, 0, 0);
      t.trees.forEach(([a, b, H], i) => {
        let X = t.cx + a / 100,
          Z = t.cz + b / 100;
        if (!inRed(X, Z)) return;
        for (let k in t.leaves) t.leaves[k].setMatrixAt(i, nichts);
        if (!baeume.some((e) => hypot(e[0] - X, e[1] - Z) < 5))
          baeume.push([X, Z, Math.min(9.5, Math.max(7, H / 100))]);
      });
      {
        let r = dice(2005),
          O = new T.Object3D(),
          c = new T.Color(),
          k = 15,
          kr = new T.InstancedMesh(nearCrown, leafMat, baeume.length * k),
          st = new T.InstancedMesh(stemGeo, stemMat, baeume.length);
        baeume.forEach(([X, Z, H, auf = 0], i) => {
          let g = y(X, Z) + auf,
            frei = auf ? 0.9 : 2.3;
          for (let j = 0; j < k; j++) {
            let u = j / (k - 1),
              w = ((auf ? 0.9 : 1.25) * (1 - u * 0.62) + 0.1) * (0.55 + r() * 0.35),
              q = j * 2.4 + r();
            O.position.set(
              X + cos(q) * w * 0.95,
              g + frei + (H - frei - 0.5) * u + 0.3,
              Z + sin(q) * w * 0.95,
            );
            O.rotation.set(0, r() * 7, 0);
            O.scale.set(w, 0.6 - 0.2 * u, w);
            O.updateMatrix();
            kr.setMatrixAt(i * k + j, O.matrix);
            c.setHSL(0.25 + r() * 0.03, 0.38 + r() * 0.1, 0.26 + r() * 0.1);
            kr.setColorAt(i * k + j, c);
          }
          O.position.set(X, g + H * 0.45, Z);
          O.rotation.set(0, 0, 0);
          O.scale.set(0.24, H * 0.9, 0.24);
          O.updateMatrix();
          st.setMatrixAt(i, O.matrix);
          if (!auf) {
            fest(X, Z, 0.22);
            N.netz(
              [
                [0.98, 0],
                [0.94, 0.1],
                [0.78, 0.1],
                [0.74, 0.01],
              ].map(([e, h]) =>
                Array.from({ length: 20 }, (_, q) => [
                  X + e * cos((q * PI) / 10),
                  y(X, Z) + 0.02 + h,
                  Z + e * sin((q * PI) / 10),
                ]),
              ),
              true,
            );
          }
        });
        for (let o of [kr, st]) {
          o.computeBoundingSphere();
          o.castShadow = true;
          group.add(o);
        }
      }
      mesh(N.fertig(), moebel, 0, 0, 0, group);
      // Leuchten: Lage aus mehreren Fotos, Seile bis zu den nächsten Wänden
      let zu = (X, Z) =>
        inCore(X, Z)
          ? footprint(X, Z)
          : t.solids.some((b) => X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && inRing(b[4], X, Z));
      let leuchten = [
        [-300.2, 14.4, 287, 2.9],
        [-297.7, 11.4, 262, 2.4],
        [-305.4, 12.8, 244.4, 2.7],
        [-272.4, 12.4, 287.6, 2.5],
        [-260.3, 13.2, 305, 2.9],
        [-285.2, 11.2, 271.6, 2.2],
        [-273, 13.6, 321.4, 2.6],
        [-286, 12.4, 327, 2.4],
        [-305.6, 12, 224, 2.6],
        [-313.4, 11.6, 203, 2.4],
        [-322, 12.2, 295, 2.4],
        [-250, 12, 309.4, 2.3],
      ];
      {
        let o = new T.InstancedMesh(knolle, haut, leuchten.length),
          O = new T.Object3D(),
          r = dice(77);
        leuchten.forEach(([X, h, Z, d], i) => {
          let a0 = r() * 3;
          O.position.set(X, h, Z);
          O.rotation.set((r() - 0.5) * 0.3, r() * 7, (r() - 0.5) * 0.3);
          O.scale.set(d, d, d * (0.86 + r() * 0.12));
          O.updateMatrix();
          o.setMatrixAt(i, O.matrix);
          let arme = [];
          for (let k = 0; k < 24; k++) {
            let a = (k * PI) / 12,
              l = 0.6;
            while (l < 34 && !zu(X + l * cos(a), Z + l * sin(a))) l += 0.3;
            if (l < 34) arme.push([l, a]);
          }
          arme.sort((p, q) => p[0] - q[0]);
          let erste = arme[0];
          if (erste) {
            let zweite = arme.find((e) => cos(e[1] - erste[1]) < -0.5) || arme.at(-1);
            for (let [l, a] of [erste, zweite]) {
              let yo = h + d * 0.3,
                ye = Math.min(h + 1.1 + l * 0.1, h + 3.2),
                L = hypot(l, ye - yo);
              put(
                'trim',
                X + (l / 2) * cos(a),
                (yo + ye) / 2,
                Z + (l / 2) * sin(a),
                -a,
                L,
                0.035,
                0.035,
                0x3b3d3f,
                atan2(ye - yo, l),
              );
            }
          }
        });
        o.computeBoundingSphere();
        o.castShadow = true;
        group.add(o);
      }
      // Litfasssäule mit Moosdach
      {
        let X = -292.6,
          Z = 269.2,
          h = y(X, Z);
        let s = mesh(new T.CylinderGeometry(0.62, 0.62, 2.55, 28, 1, true), plakatMat, X, h + 1.5, Z, group);
        s.rotation.y = 2;
        for (let [r1, r2, H, Y, c] of [
          [0.64, 0.66, 0.24, 0.12, 0x55514a],
          [0.68, 0.68, 0.3, 2.9, 0x3a2f27],
          [0.84, 0.9, 0.1, 3.1, 0x4b453c],
          [0.34, 0.84, 0.34, 3.32, 0x6c6a52],
          [0.05, 0.34, 0.24, 3.6, 0x78775c],
        ])
          mesh(new T.CylinderGeometry(r1, r2, H, 24), KIT.part[1], X, h + Y, Z, group).material = litfass[
            c
          ] ||= mat(null, c);
        fest(X, Z, 0.72);
      }
      // Schilder, Poller, Abfallkübel
      let tafel = (X, Z, a, M, w, h, oben, zwei) => {
        let g = y(X, Z);
        for (let s of zwei ? [-1, 1] : [0])
          put(
            'part',
            X + s * w * 0.5 * cos(a),
            g + oben / 2,
            Z - s * w * 0.5 * sin(a),
            a,
            0.05,
            oben,
            0.05,
            0xb9bdbf,
          );
        put('part', X, g + 0.03, Z, a, zwei ? w + 0.3 : 0.6, 0.05, 0.45, 0x9da1a3);
        for (let s of [0, PI]) {
          let e = 0.035,
            q = (u, v) => [
              X + ((u * w) / 2) * cos(a + s) + e * sin(a + s),
              g + oben - h / 2 + (v * h) / 2,
              Z - ((u * w) / 2) * sin(a + s) + e * cos(a + s),
            ];
          quad(M, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), 1, 1);
        }
        fest(X, Z, 0.14);
      };
      tafel(-290.9, 283.6, 0.35, platzschild, 1, 0.78, 2.7);
      tafel(-318.3, 193.9, 0.3, infotafel, 0.85, 1.6, 2.5, true);
      tafel(-301.6, 246.4, 0.45, velotafel, 0.75, 1.5, 2.5, true);
      for (let [X, Z] of [
        [-299.2, 268.6],
        [-300.8, 270],
        [-302.2, 271.6],
        [-303.2, 273.4],
        [-304, 275.4],
        [-300.9, 258],
        [-302.4, 256.6],
        [-277.8, 292.9],
        [-273.5, 300.8],
      ]) {
        let g = y(X, Z);
        box(X, 0.45, Z, 0.13, 0.95, 0.13, 0xa9adae, 0, slat);
        fest(X, Z, 0.1);
      }
      for (let [X, Z] of [
        [-295.9, 278],
        [-269.3, 299.2],
        [-239.9, 317.4],
        [-296.3, 257.6],
      ]) {
        box(X, 0.5, Z, 0.4, 1, 0.4, 0xa4a8aa, 0, slat);
        box(X, 1.02, Z, 0.42, 0.06, 0.42, 0x5c6062, 0.3, slat);
        fest(X, Z, 0.25);
      }
      box(-240.6, 0.3, 319.4, 0.95, 0.55, 0.7, 0xb5ac98, 0.57);
      box(-240.6, 0.64, 319.4, 1, 0.16, 0.75, 0xe0b02f, 0.57);
      // Gartenbeiz vor dem gelben Haus und weisse Stühle vor dem grauen
      let tisch = (X, Z, a, c, schirm) => {
        box(X, 0.37, Z, 0.06, 0.74, 0.06, 0x6b7073, 0, slat);
        box(X, 0.75, Z, 0.75, 0.04, 0.75, c, a);
        for (let k = 0; k < 4; k++) {
          let b = a + (k * PI) / 2,
            u = X + 0.72 * sin(b),
            w = Z + 0.72 * cos(b);
          box(u, 0.45, w, 0.42, 0.04, 0.42, c, b);
          box(u + 0.2 * sin(b), 0.68, w + 0.2 * cos(b), 0.42, 0.38, 0.04, c, b);
          for (let s of [-1, 1])
            box(u + s * 0.18 * cos(b), 0.22, w - s * 0.18 * sin(b), 0.03, 0.44, 0.36, 0x8c9193, b);
        }
        if (schirm) {
          box(X, 1.35, Z, 0.05, 2.7, 0.05, 0xd8d8d4, 0, slat);
          box(X, 2.5, Z, 3, 0.55, 3, 0xf1efe8, a, umbrella);
        }
        fest(X, Z, 0.75);
      };
      for (let [X, Z, s] of [
        [-297, 254.6, 1],
        [-294.8, 257.6, 0],
        [-292.6, 260.4, 1],
        [-298.3, 257.4, 0],
      ])
        tisch(X, Z, 0.65, 0x7a6a58, s);
      for (let [X, Z] of [
        [-275.3, 292.6],
        [-274.6, 295.4],
        [-271.2, 300.6],
        [-269.2, 303.6],
        [-271.8, 303.2],
      ])
        tisch(X, Z, 0.3, 0xf1f1ee, false);

      // Häuser: graues Metallkleid, Klinker, Hochhaus
      let hell = (w) => !(w[7] & 2);
      for (let [i, w] of schale(t, '145470765', lamellen, flachdach).entries())
        if (hell(w)) {
          metallraster(w, 765 + i);
          if (hypot(w[0] + 271.7, w[1] - 312.8) < 1) {
            let F = wand(w);
            F.put('part', 8.4, 1.6, 0.1, 4.4, 3, 0.08, 0x5d4a46);
            F.put('pane', 8.4, 1.5, 0.2, 3.8, 2.7, 1, 0xe4eaec);
            for (let q = -1; q < 2; q++) F.put('trim', 8.4 + q * 1.2, 1.5, 0.22, 0.07, 2.7, 0.06, 0xa9adae);
            F.put('part', 8.4, 3.3, 1, 5.2, 0.14, 2, 0x6d7474);
            F.tafel(schrift('RAIFFEISEN', true), 0.8, 15, 0.95, 6.4, 0.12);
          }
        } else if (w[5] - w[4] < 4) {
          let F = wand(w),
            n = Math.max(1, Math.round(F.l / 2.85));
          for (let j = 0; j < n; j++) F.put('pane', ((j + 0.5) * F.l) / n, 1.75, 0.04, 1.7, 1.3, 1, 0xdfe8ea);
        }
      for (let [i, w] of schale(t, '145467078', klinker, flachdach).entries())
        if (hell(w)) {
          klinkerhaus(w, i + 78);
          if (i == 1) wand(w).tafel(schrift('RAIFFEISEN'), 4.2, 3.3, 3.2, 0.4, 0.12);
        }
      for (let [i, w] of schale(t, '145467068', beton, flachdach).entries()) {
        let F = wand(w);
        turm(w, i, F.l > 9);
        if (F.l > 3 && F.l < 5) F.tafel(schrift('RAIFFEISEN'), F.l / 2, F.H - 2, F.l * 0.95, 0.7, 0.1);
      }
      // Vermessene Häuser der Altstadt am Platz (HAND in market-houses.js)
      for (let h of measured.houses)
        if (h[0] == '145470796') h[6].forEach((w, i) => betonraster(w, 96 + i, i == 2 ? [13, 18.6] : null));
        else if (h[0] == '1527')
          for (let w of h[6])
            if (!w[8]) baenderhaus(w, w[7] && hypot(w[0] - w[2], w[1] - w[3]) > 15 && w[0] < -290);
    });
    const litfass = {};
    const platzschild = mat(
      tex(256, 200, (g, f) => {
        f(0, 0, 256, 200, '#f3f1ea');
        f(6, 6, 244, 188, '#22469a');
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.font = 'bold 38px Arial';
        g.fillText('Raiffeisenplatz', 128, 64, 226);
        g.font = '17px Arial';
        [
          'Friedrich Wilhelm Raiffeisen',
          '1818 – 1888',
          'Pionier des genossenschaftlichen',
          'Bankwesens',
        ].forEach((s, i) => g.fillText(s, 128, 98 + i * 25, 226));
      }),
    );
    const infotafel = mat(
      tex(128, 256, (g, f) => {
        f(0, 0, 128, 256, '#eeece6');
        g.fillStyle = '#c8302b';
        for (let [x, y, w, h] of [
          [40, 20, 16, 34],
          [44, 50, 40, 18],
          [62, 62, 24, 46],
          [38, 100, 46, 16],
          [38, 112, 16, 26],
        ])
          g.fillRect(x, y, w, h);
        g.fillStyle = '#333';
        g.font = 'bold 13px Arial';
        g.fillText('stadtlounge', 16, 168);
        for (let i = 0; i < 7; i++) f(16, 180 + i * 9, 70 + ((i * 17) % 30), 3, '#8a8a86');
      }),
    );
    const velotafel = mat(
      tex(128, 256, (g, f) => {
        f(0, 0, 128, 256, '#ecebe6');
        f(8, 8, 112, 112, '#1f4f9c');
        g.fillStyle = '#fff';
        g.font = 'bold 96px Arial';
        g.textAlign = 'center';
        g.fillText('P', 64, 99);
        g.fillStyle = '#222';
        g.font = '19px Arial';
        g.fillText('max. 48 h', 64, 184);
        g.strokeStyle = '#222';
        g.lineWidth = 3;
        for (let x of [46, 82]) {
          g.beginPath();
          g.arc(x, 146, 11, 0, 7);
          g.stroke();
        }
        g.beginPath();
        g.moveTo(46, 146);
        g.lineTo(58, 130);
        g.lineTo(76, 130);
        g.lineTo(82, 146);
        g.moveTo(58, 130);
        g.lineTo(66, 146);
        g.lineTo(76, 130);
        g.stroke();
      }),
    );
  }
}
