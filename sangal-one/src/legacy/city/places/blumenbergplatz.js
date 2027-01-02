// SANGAL ONE · Blumenbergplatz: Kreuzung mit Spuren, Streifen und Inseln, Ampeln, Wegweiser, Haltestelle, Fahrdraht, Bahngraben, Stützmauern, Palace und Nachbarhäuser
import * as T from 'three';
import { game } from '../../core/state.js';
import {
  PI,
  S,
  atan2,
  cos,
  fill,
  grain,
  grass,
  hypot,
  mat,
  quad,
  rand,
  sin,
  stone,
  street,
  tex,
  tri,
} from '../../core/renderer.js';
import { measured } from '../../core/loaded-data.js';
import { WERKFORM, Werk, wandRahmen } from '../old-town/oldtown-details.js';
import { collisions } from '../trees.js';
import { placed, plasterTex, put, shopGlasses, signMat } from '../facades.js';
import { waende } from './grabenhalle.js';

export function setup() {
  {
    const boden = (m, o) => {
      m.userData = { ground: true };
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = o;
      return m;
    };
    const koernung = (a, k) =>
      tex(256, 256, (g, f) => {
        f(0, 0, 256, 256, a);
        grain(g, k);
        for (let i = 0; i < 5; i++) {
          g.strokeStyle = '#00000012';
          g.lineWidth = 1 + rand() * 2;
          g.beginPath();
          let x = rand() * 256,
            y = rand() * 256;
          g.moveTo(x, y);
          for (let j = 0; j < 6; j++) g.lineTo((x += rand() * 60 - 30), (y += rand() * 60 - 30));
          g.stroke();
        }
      });
    const asphalt = boden(mat(koernung('#85868a', 26), 0xb4b4b5), -5),
      flick = boden(mat(asphalt.map, 0x8f9093), -6),
      gehweg = boden(mat(koernung('#a3a29d', 30), 0xcfcdc8), -7),
      beton = boden(mat(koernung('#b9b7b0', 18), 0xdad8d0), -7),
      rand_ = boden(mat(null, 0xc9c7c0), -8),
      weiss = boden(mat(null, 0xf1f1ec), -9),
      gelb = boden(mat(null, 0xe9c33a), -9),
      blau = boden(mat(null, 0x4a6fae), -9),
      sandstein = boden(mat(koernung('#b7a892', 18), 0xd6c9b6), -8);
    asphalt.roughness = 0.95;
    gehweg.roughness = 0.94;
    // Ebene Flächen bis an die Mauerkrone: dort gilt die Strassenhöhe statt der Böschung (ground bleibt sonst unverändert)
    const ebenen = [],
      gelaende = game.ground;
    game.ground = (X, Z) => {
      if (X > -345 && X < -190 && Z > -313 && Z < -140)
        for (let [x0, x1, z0, z1, q, y, k] of ebenen) {
          if (X < x0 || X > x1 || Z < z0 || Z > z1) continue;
          let s = 0;
          for (let i = 0; i < 4; i++) {
            let [a, b] = q[i],
              [c, d] = q[(i + 1) % 4];
            s += Math.sign((c - a) * (Z - b) - (d - b) * (X - a)) || 0;
          }
          if (Math.abs(s) < 3) continue;
          let [[a, b], [c, d]] = q,
            t = Math.max(
              0,
              Math.min(1, ((X - a) * (c - a) + (Z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)),
            );
          return y + (k - y) * t;
        }
      return gelaende(X, Z);
    };
    const ebene = (q, y, k) => {
      let X = q.map((p) => p[0]),
        Z = q.map((p) => p[1]);
      ebenen.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), q, y, k]);
    };
    function krone(O, U) {
      for (let i = 1; i < O.length; i++)
        ebene([O[i - 1], O[i], U[i], U[i - 1]], gelaende(...O[i - 1]) + 0.03, gelaende(...O[i]) + 0.03);
    }
    const GO = [
        [-229.9, -257.3],
        [-226.9, -261.6],
        [-221.5, -268.6],
        [-215.4, -276.6],
        [-210.4, -284.2],
        [-206.7, -289.8],
        [-199.1, -301.3],
        [-194.6, -308.1],
      ],
      GU = [
        [-226.9, -256.9],
        [-223.3, -259.9],
        [-218.7, -266.3],
        [-213.6, -275.2],
        [-209.1, -283.2],
        [-205.4, -288.8],
        [-197.9, -300.4],
        [-193.4, -307.3],
      ];
    const BP = (t, q) => [-292 - 0.66 * t + 0.75 * q, -198 + 0.75 * t + 0.66 * q],
      BO = [],
      BU = [];
    for (let t = -1; BP(t, 2)[0] > -344.5; t += 4) {
      BO.push(BP(t, -2.2));
      BU.push(BP(t, t < 4 ? 4 - (t + 1) * 0.38 : 2.1));
    }
    krone(GO, GU);
    krone(BO, BU);
    ebene([BP(-3, 9.6), BP(-3, -1), BP(4.2, -1), BP(4.2, 9.6)], 3.95, 3.95);
    ebene([BP(4.5, 2.4), BP(70, 2.4), BP(70, 8.2), BP(4.5, 8.2)], -1.22, -1.22);
    const Y = { asphalt: 0.012, flick: 0.016, gehweg: 0.022, rand: 0.028, farbe: 0.034 };
    // ---- Linien entlang eines Zuges; an/aus: Strich und Lücke
    function linie(P, w, m, an = 0, aus = 0, y = Y.farbe, ab = 0) {
      let s = -ab,
        T = an + aus;
      for (let i = 1; i < P.length; i++) {
        let [x, z] = P[i - 1],
          [u, v] = P[i],
          l = hypot(u - x, v - z),
          dx = (u - x) / l,
          dz = (v - z) / l,
          nx = (-dz * w) / 2,
          nz = (dx * w) / 2;
        let stück = (a, b) => {
          a = Math.max(0, a);
          b = Math.min(l, b);
          if (b - a < 0.04) return;
          let A = [x + dx * a, z + dz * a],
            B = [x + dx * b, z + dz * b];
          quad(
            m,
            [A[0] - nx, y, A[1] - nz],
            [B[0] - nx, y, B[1] - nz],
            [B[0] + nx, y, B[1] + nz],
            [A[0] + nx, y, A[1] + nz],
            1,
            1,
          );
        };
        if (!an) stück(0, l);
        else for (let k = Math.floor(s / T) * T; k < s + l; k += T) stück(k - s, k - s + an);
        s += l;
      }
    }
    // Gehsteig links neben der Bordkante, mit hellem Randstein
    function gehsteig(K, b, m = gehweg) {
      let N = K.map((p, i) => {
        let a = K[Math.max(0, i - 1)],
          c = K[Math.min(K.length - 1, i + 1)],
          l = hypot(c[0] - a[0], c[1] - a[1]);
        return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
      });
      for (let i = 1; i < K.length; i++) {
        let [x, z] = K[i - 1],
          [u, v] = K[i],
          [a, c] = N[i - 1],
          [d, e] = N[i],
          y = Y.gehweg,
          q = ([X, Z]) => [X / 5, Z / 5],
          A = [x, z],
          B = [u, v],
          C = [u + d * b, v + e * b],
          D = [x + a * b, z + c * b];
        tri(m, [x, y, z], [u, y, v], [C[0], y, C[1]], [...q(A), ...q(B), ...q(C)]);
        tri(m, [x, y, z], [C[0], y, C[1]], [D[0], y, D[1]], [...q(A), ...q(C), ...q(D)]);
      }
      linie(
        K.map(([x, z], i) => [x + N[i][0] * 0.12, z + N[i][1] * 0.12]),
        0.26,
        rand_,
        0,
        0,
        Y.rand,
      );
    }
    // Fussgängerstreifen: n Balken von Mitte a bis Mitte b, (dx,dz) Fahrtrichtung
    function streifen(a, b, n, dx, dz, L, w = 0.52, m = gelb) {
      for (let i = 0; i < n; i++) {
        let t = i / (n - 1),
          x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t;
        linie(
          [
            [x - (dx * L) / 2, z - (dz * L) / 2],
            [x + (dx * L) / 2, z + (dz * L) / 2],
          ],
          w,
          m,
        );
      }
    }
    // Wartelinie aus Dreiecken, Spitze nach links der Laufrichtung (s=-1: rechts)
    function zaehne(a, b, n, m, s = 1) {
      let l = hypot(b[0] - a[0], b[1] - a[1]),
        dx = (b[0] - a[0]) / l,
        dz = (b[1] - a[1]) / l,
        y = Y.farbe;
      for (let i = 0; i < n; i++) {
        let t = ((i + 0.5) * l) / n,
          x = a[0] + dx * t,
          z = a[1] + dz * t,
          w = 0.25;
        tri(
          m,
          [x - dx * w, y, z - dz * w],
          [x + dx * w, y, z + dz * w],
          [x + dz * 0.62 * s, y, z - dx * 0.62 * s],
        );
      }
    }
    // Spurpfeil von Schwanz a nach Spitze b; art: g gerade, l links, r rechts, gr gerade und rechts
    function pfeil(a, b, art = 'g', m = weiss) {
      let l = hypot(b[0] - a[0], b[1] - a[1]),
        fx = (b[0] - a[0]) / l,
        fz = (b[1] - a[1]) / l,
        y = Y.farbe,
        p = (r, v) => [a[0] + fx * v - fz * r, y, a[1] + fz * v + fx * r],
        dr = (...q) => tri(m, ...q.map(([r, v]) => p(r, v)));
      let g = art[0] == 'g';
      dr([-0.09, 0], [0.09, 0], [0.09, l - (g ? 1.3 : 1.5)]);
      dr([-0.09, 0], [0.09, l - (g ? 1.3 : 1.5)], [-0.09, l - (g ? 1.3 : 1.5)]);
      if (g) dr([-0.32, l - 1.4], [0.32, l - 1.4], [0, l]);
      for (let c of art)
        if (c != 'g') {
          let s = c == 'l' ? -1 : 1,
            h = g ? l - 2.6 : l - 1.5;
          dr([-0.09 * s, h], [0.09 * s, h - 0.3], [0.62 * s, h + 0.75]);
          dr([-0.09 * s, h], [0.62 * s, h + 0.75], [0.5 * s, h + 0.95]);
          dr([0.3 * s, h + 1.15], [0.85 * s, h + 0.45], [1.02 * s, h + 1.55]);
        }
    }
    // Bodenschriften auf einer Tafel
    const wort = boden(
      mat(
        tex(512, 128, (g, f) => {
          g.clearRect(0, 0, 512, 128);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillStyle = '#e9c33a';
          g.font = 'bold 104px Arial';
          g.fillText('BUS', 110, 68, 200);
          g.strokeStyle = '#e9c33a';
          g.lineWidth = 7;
          for (let X of [256, 330]) {
            g.beginPath();
            g.arc(X, 84, 25, 0, 7);
            g.stroke();
          }
          g.beginPath();
          g.moveTo(256, 84);
          g.lineTo(276, 44);
          g.lineTo(318, 44);
          g.lineTo(290, 84);
          g.lineTo(256, 84);
          g.moveTo(290, 84);
          g.lineTo(270, 34);
          g.moveTo(330, 84);
          g.lineTo(314, 30);
          g.lineTo(328, 30);
          g.stroke();
          g.fillStyle = '#f1f1ec';
          g.font = 'bold 100px Arial';
          g.fillText('30', 440, 68);
        }),
      ),
      -9,
    );
    wort.alphaTest = 0.4;
    const WORT = { bus: [0, 0.43], velo: [0.43, 0.72], dreissig: [0.72, 1] };
    function bodenwort(k, x, z, dx, dz, w, h) {
      let [a, b] = WORT[k],
        y = Y.farbe,
        p = (r, v) => [x - dz * r + dx * v, y, z + dx * r + dz * v],
        A = p(-w / 2, -h / 2),
        B = p(w / 2, -h / 2),
        C = p(w / 2, h / 2),
        D = p(-w / 2, h / 2);
      tri(wort, A, B, C, [a, 0, b, 0, b, 1]);
      tri(wort, A, C, D, [a, 0, b, 1, a, 1]);
    }

    // ---- Beläge
    const belag = [
      [
        [-345, -161],
        [-310.8, -196],
        [-302.8, -204],
        [-299, -211.3],
        [-293, -215.6],
        [-288, -219.5],
        [-276.2, -232.2],
        [-272, -236],
        [-262, -228],
        [-268, -217],
        [-290, -201],
      ],
      [[-345, -161], [-310.8, -196], [-290, -201], ...BO],
      [
        [-345, -249],
        [-332, -252],
        [-323.7, -254.6],
        [-315.3, -256.9],
        [-300.3, -257.6],
        [-290, -257.5],
        [-284, -256.3],
        [-276, -255],
        [-271, -258.5],
        [-262, -252],
        [-262, -236],
        [-272, -236],
        [-276.3, -232],
        [-292, -247],
        [-302, -249.5],
        [-307, -247.3],
        [-312.5, -243],
        [-322, -244],
        [-332, -240.5],
        [-345, -235.5],
      ],
      [
        [-271, -258.5],
        [-265.5, -273.5],
        [-259, -292.5],
        [-253.3, -297.7],
        [-238.7, -320.4],
        [-237, -324],
        [-222, -338],
        [-214, -345],
        [-203, -345],
        [-212.5, -331.5],
        [-225, -318.5],
        [-229, -313.5],
        [-236, -303],
        [-241, -296.5],
        [-249, -280],
        [-252.5, -269],
        [-254, -259],
        [-250.5, -253],
        [-250, -247],
        [-262, -236],
      ],
      [
        [-272, -236],
        [-262, -246],
        [-250, -253.5],
        [-240, -250],
        [-244, -241],
        [-249, -235],
        [-246, -228],
        [-256, -218],
        [-268, -217],
      ],
      [
        [-256, -258],
        [-245.7, -257.5],
        [-237, -265.5],
        [-224, -279],
        [-218, -287],
        [-212, -297.5],
        [-202, -313.5],
        [-192, -326.5],
        [-176, -343],
        [-167, -334],
        [-181.5, -317.5],
        [-189.5, -311.5],
        ...GU.slice(1)
          .reverse()
          .map(([x, z]) => [x - 0.12, z - 0.08]),
        [-230.5, -257],
        [-236, -251.5],
        [-244, -241],
        [-256, -246],
      ],
      [
        [-268, -217.5],
        [-256, -219],
        [-246, -228],
        [-243.6, -222],
        [-240.2, -211],
        [-235.4, -197.4],
        [-231, -187],
        [-226, -176.5],
        [-222, -171.5],
        [-237, -171.5],
        [-241, -179],
        [-247, -187.5],
        [-256.5, -195.5],
        [-268, -206],
        [-271, -210],
      ],
      [
        [-254.5, -260],
        [-245.7, -257.5],
        [-237, -265.5],
        [-224, -279],
        [-212, -297.5],
        [-213.5, -300.5],
        [-216.5, -300],
        [-224, -304.9],
        [-229.8, -310.6],
        [-236, -303],
        [-241, -296.5],
        [-249, -280],
        [-252.5, -269],
      ],
      [
        ...GU.map(([x, z]) => [x + 0.12, z + 0.08]),
        [-187.8, -312.5],
        [-187.5, -310],
        [-198.3, -291.5],
        [-200, -288.5],
        [-207.6, -275.2],
        [-210, -262],
        [-210, -252],
        [-212, -236],
        [-210.5, -224],
        [-209, -210],
        [-207.5, -189],
        [-205, -173],
        [-215, -173],
        [-216, -183],
        [-217, -189],
        [-219, -205],
        [-222, -224],
        [-225, -250],
        [-225, -255.5],
      ],
    ];
    for (let P of belag) fill(P, Y.asphalt, asphalt);
    // Alte einfache Strassenbänder unter dem neuen Belag weglassen
    {
      let innen = (X, Z) =>
          belag.some((P) => {
            let c = false;
            for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
              let [a, b] = P[i],
                [d, e] = P[j];
              if (b > Z != e > Z && X < ((d - a) * (Z - b)) / (e - b) + a) c = !c;
            }
            return c;
          }),
        [v, u] = game.groups.get(street) || [[], []],
        V = [],
        U = [];
      for (let i = 0; i < v.length / 9; i++) {
        let q = v.slice(i * 9, i * 9 + 9),
          m = [0, 2].map((k) => (q[k] + q[k + 3] + q[k + 6]) / 3);
        if (
          m[0] > -345 &&
          m[0] < -170 &&
          m[1] > -345 &&
          m[1] < -160 &&
          innen(...m) &&
          [0, 3, 6].filter((k) => innen(q[k], q[k + 2])).length > 1
        )
          continue;
        V.push(...q);
        U.push(...u.slice(i * 6, i * 6 + 6));
      }
      if (game.groups.has(street)) game.groups.set(street, [V, U]);
    }
    // Pflaster des Geländes unter dem Belag bei den Mauern absenken, damit nichts durchstösst (nur das Bild, nicht die Höhe)
    {
      let innen = (P, X, Z) => {
          let c = false;
          for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
            let [a, b] = P[i],
              [d, e] = P[j];
            if (b > Z != e > Z && X < ((d - a) * (Z - b)) / (e - b) + a) c = !c;
          }
          return c;
        },
        nah = (L, X, Z) =>
          L.some(
            ([a, b], i) =>
              i &&
              (() => {
                let [c, d] = L[i - 1],
                  t = Math.max(
                    0,
                    Math.min(1, ((X - c) * (a - c) + (Z - d) * (b - d)) / ((a - c) ** 2 + (b - d) ** 2)),
                  );
                return hypot(c + (a - c) * t - X, d + (b - d) * t - Z) < 5.5;
              })(),
          );
      let o = S.children.find(
          (o) =>
            o.isMesh &&
            o.material === stone &&
            o.geometry.attributes.position.count == measured.nx * measured.nz,
        ),
        p = o?.geometry.attributes.position;
      if (p)
        for (let i = 0; i < p.count; i++) {
          let X = p.getX(i),
            Z = p.getZ(i);
          if (X > -190 || Z < -316 || Z > -135) continue;
          if ((nah(GO, X, Z) || nah(GU, X, Z) || nah(BO, X, Z)) && belag.some((P) => innen(P, X, Z)))
            p.setY(i, p.getY(i) - 0.35);
        }
    }
    fill(
      [
        [-282, -208.3],
        [-274.6, -214.7],
        [-268, -209.6],
        [-268.5, -205.3],
        [-281, -193.8],
        [-287, -196.6],
        [-292.3, -198.8],
      ],
      Y.flick,
      gehweg,
    );
    fill(
      [
        [-274.6, -214.7],
        [-268.2, -217.8],
        [-265.2, -215.2],
        [-262.6, -207],
        [-266, -203.6],
        [-268.6, -206],
        [-268, -209.6],
      ],
      Y.gehweg,
      gehweg,
    );
    // Dunklere Flicken im Belag
    for (let P of [
      [
        [-256.4, -241.6],
        [-252.2, -245.6],
        [-246.2, -240.6],
        [-250, -238.8],
      ],
      [
        [-262.9, -264],
        [-260.3, -263],
        [-261.6, -259.8],
        [-264, -260.6],
      ],
    ])
      fill(P, Y.flick, flick);
    gehsteig(
      [
        [-345, -243.2],
        [-332, -248.7],
        [-323.7, -251.6],
        [-315.3, -253.7],
        [-305.3, -254.9],
        [-294.5, -254.7],
        [-286.6, -253.9],
        [-278.9, -252.5],
        [-274.6, -252.4],
        [-271.8, -253.3],
        [-269.6, -255.6],
        [-268.2, -259.1],
        [-265.7, -266.3],
        [-263.2, -272],
        [-261, -280],
        [-255.5, -292],
        [-250.5, -301.5],
        [-245.5, -311],
        [-238.5, -318.5],
        [-234, -323.5],
        [-227, -329.5],
        [-219.5, -335.5],
        [-209, -345],
      ],
      2.7,
    );
    gehsteig(
      [
        [-342.2, -158.8],
        [-308.8, -194.6],
        [-301.5, -202.6],
        [-293.8, -213],
        [-287, -218.3],
        [-281, -223.5],
        [-278.2, -226.3],
        [-273.5, -232.2],
        [-272.7, -235],
        [-271.5, -239.5],
        [-272.2, -242],
        [-275.4, -243.8],
        [-282, -245.8],
        [-290.3, -248.6],
        [-296.2, -250.5],
        [-309.5, -249.5],
        [-322, -247],
        [-332, -243.2],
        [-345, -238],
      ],
      3.4,
    );
    gehsteig(
      [
        [-205.5, -340],
        [-212.5, -332.5],
        [-217, -327.5],
        [-225, -320],
        [-229, -315.5],
        [-237, -304.5],
        [-242, -298],
        [-245.5, -290],
        [-250, -280.5],
        [-253.7, -270],
        [-254.8, -268.4],
        [-256, -260],
        [-256.4, -255.2],
        [-255.4, -253],
        [-253.2, -252.2],
        [-250.7, -253.4],
        [-245.7, -257],
        [-237.5, -265],
        [-230, -271.5],
        [-224, -278.5],
        [-218, -286.5],
        [-214, -294.5],
        [-212, -297.5],
        [-207, -305.5],
        [-202, -313.5],
        [-197, -320],
        [-192, -326],
        [-185, -333],
        [-176, -342],
      ],
      1.9,
    );
    fill(
      [
        [-255.4, -253.6],
        [-253.2, -252.8],
        [-250.7, -254],
        [-246.5, -257.4],
        [-248, -262],
        [-253.5, -264],
        [-254.8, -261],
      ],
      Y.gehweg,
      gehweg,
    );
    gehsteig(
      [
        [-181, -320],
        [-185, -317.8],
        [-189.6, -312.2],
      ],
      2,
    );
    gehsteig(
      [
        [-226.8, -262.2],
        [-230.8, -257.6],
        [-236, -252],
        [-240, -248],
        [-244.6, -242],
        [-249, -238],
        [-249.3, -235.2],
        [-247.5, -231],
        [-246.1, -228],
        [-243.6, -222],
        [-240.2, -211],
        [-235.4, -197.4],
        [-231, -186.5],
        [-227.5, -178],
        [-224, -172],
      ],
      2.2,
    );
    fill(
      [
        [-245.4, -228],
        [-241.6, -230],
        [-233, -222],
        [-231, -204],
        [-232.5, -198],
        [-229.5, -187.5],
        [-230.6, -187.5],
        [-235, -197.4],
        [-239.8, -211],
        [-243.2, -222],
      ],
      Y.gehweg + 0.002,
      gehweg,
    );
    fill(
      [
        [-236, -252.6],
        [-231, -257.8],
        [-225.5, -255.5],
        [-231.5, -250.5],
        [-233.5, -243],
        [-243.2, -241],
        [-244, -241.8],
      ],
      Y.gehweg + 0.002,
      gehweg,
    );
    gehsteig(
      [
        [-236.5, -172],
        [-240.5, -180],
        [-246, -188.2],
        [-255.5, -197.5],
        [-262.5, -207],
        [-265, -215.2],
        [-266.4, -217],
        [-268.2, -218],
        [-274.6, -214.9],
        [-281.8, -208.8],
        [-289.6, -201.4],
        [-292.6, -198.8],
      ],
      2,
    );
    // Busbucht aus Beton, Streifen am Bordstein im Graben
    fill(
      [
        [-249.3, -226],
        [-247, -229.6],
        [-243.7, -222],
        [-240.3, -211],
        [-235.5, -197.4],
        [-237.8, -197],
        [-241.4, -208],
        [-246.9, -221],
      ],
      Y.flick,
      beton,
    );
    gehsteig(
      [
        [-205.4, -175],
        [-207.8, -189.5],
        [-210, -210],
        [-210.7, -223.6],
        [-212.6, -237],
        [-210.8, -250],
      ],
      3.2,
    );
    gehsteig(
      [
        [-225.2, -255.5],
        [-224.6, -246],
        [-221.8, -225],
        [-218, -206],
        [-216.6, -190],
        [-215.6, -183],
      ],
      1.2,
    );

    const wiese = boden(mat(grass.map, grass.color.clone()), -6);
    // ---- Grünflächen mit den Bäumen; Böschung zwischen Müller-Friedberg-Strasse und Parkplatz
    for (let P of [
      [
        [-284, -256.1],
        [-276, -254.9],
        [-271.6, -257.4],
        [-267.6, -268.5],
        [-266.5, -274],
        [-271, -277],
        [-282, -260.5],
      ],
      [
        [-252.6, -269.5],
        [-248, -281],
        [-243.5, -290.5],
        [-240.3, -297.6],
        [-235.2, -304.8],
        [-228.5, -313],
        [-226.8, -309.5],
        [-233, -302],
        [-238, -295],
        [-242, -286.5],
        [-246, -277.5],
        [-249.5, -268.5],
      ],
      [
        [-239.8, -267],
        [-237.6, -266.6],
        [-226, -279.8],
        [-219.8, -287.6],
        [-221.3, -289],
        [-229, -279.8],
      ],
      [
        [-219.5, -292],
        [-217.8, -290],
        [-214.6, -295.5],
        [-213.2, -299.5],
        [-216.3, -299.5],
      ],
      [
        [-322, -242.8],
        [-313.5, -240.8],
        [-306.8, -235.4],
        [-299.8, -229.4],
        [-309.5, -222.8],
        [-317, -229],
        [-325, -240.5],
      ],
      [
        [-298, -220.3],
        [-293.2, -215.9],
        [-288.6, -219.6],
        [-293.8, -224.2],
      ],
      [
        [-311, -219],
        [-304.6, -212],
        [-304, -208.5],
        [-312.6, -216.6],
        [-322, -206.8],
        [-330.2, -198],
        [-336, -205],
        [-326, -219],
        [-318, -227],
      ],
    ])
      fill(P, 0.018, wiese);

    // ---- Markierungen: Fussgängerstreifen
    streifen([-267.3, -258.6], [-256.5, -254.3], 14, 0.33, -0.94, 3.9);
    streifen([-252.6, -251.7], [-249.4, -246.5], 9, 0.79, -0.61, 3.8);
    streifen([-247.9, -244.5], [-246.1, -241.6], 5, 0.79, -0.61, 3.6);
    streifen([-248.6, -231.6], [-256.6, -223.4], 12, 0.56, 0.82, 3.6);
    streifen([-258.9, -222], [-267.1, -217.4], 11, 0.5, 0.86, 3.4);
    streifen([-279.5, -224.7], [-276.6, -222.3], 5, 0.73, -0.68, 3.5);
    streifen([-275.4, -220.6], [-272.6, -217.2], 6, 0.73, -0.68, 3.6);
    streifen([-325.2, -251.2], [-323.8, -247.3], 5, 0.97, -0.22, 2.8);
    streifen([-234.3, -322], [-228.8, -317.3], 8, 0.6, -0.8, 3.3);
    streifen([-192.8, -323], [-184.3, -317], 10, 0.6, -0.8, 3.4);
    streifen([-220.5, -257], [-215.5, -256.3], 5, -0.08, 1, 3);
    // Blaues Schachbrett quer über die Zwinglistrasse
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 3; j++) {
        let t = i * 0.47,
          x = -279.4 - t * 0.24 + j * 0.48,
          z = -252.2 + t * 0.97 + j * 0.1;
        linie(
          [
            [x, z],
            [x, z + 0.46],
          ],
          0.47,
          (i + j) % 2 ? blau : weiss,
        );
      }
    // Haltebalken
    for (let [x, z, u, v, m] of [
      [-266.8, -262, -264.1, -261, gelb],
      [-262.9, -264.1, -260.2, -263.1, weiss],
      [-251.8, -224.9, -255.5, -220.6, weiss],
      [-249.3, -226.6, -246.8, -228.8, gelb],
      [-277.5, -218.8, -274.3, -215, gelb],
      [-281.4, -215.6, -278.7, -212.7, weiss],
      [-248.2, -254.9, -246.2, -252.2, weiss],
      [-191.7, -315.5, -189, -313.6, weiss],
      [-189.9, -327.2, -185.3, -323.3, weiss],
    ])
      linie(
        [
          [x, z],
          [u, v],
        ],
        0.5,
        m,
      );
    bodenwort('bus', -265.4, -263.8, -0.33, 0.94, 2, 2.4);
    bodenwort('velo', -263.9, -267.6, -0.33, 0.94, 1.1, 1.5);
    bodenwort('dreissig', -285.5, -250.3, -0.95, 0, 1.9, 2);
    bodenwort('bus', -239.6, -316.5, -0.6, 0.8, 1.8, 2.2);
    // Rosenbergstrasse: Mittellinie, Sperrfläche, Velostreifen
    const mitte = [
      [-345, -147],
      [-321, -173.7],
      [-300.8, -198],
    ];
    linie(
      [
        [-345, -147],
        [-323, -171.5],
      ],
      0.16,
      weiss,
      2.4,
      2.4,
    );
    linie(
      [
        [-321, -173.7],
        [-300.8, -198],
      ],
      0.16,
      weiss,
    );
    function sperre(A, B, C, D, n) {
      linie([A, B], 0.16, weiss);
      linie([C, D], 0.16, weiss);
      for (let i = 1; i < n; i++) {
        let t = i / n,
          s = Math.min(1, t + 0.55 / n),
          p = (P, Q, k) => [P[0] + (Q[0] - P[0]) * k, Y.farbe, P[1] + (Q[1] - P[1]) * k];
        let k = Math.min(1, t + 1.1 / n),
          e = Math.min(1, s + 1.1 / n);
        quad(weiss, p(A, B, t), p(A, B, s), p(C, D, e), p(C, D, k), 1, 1);
      }
    }
    sperre([-300.8, -198], [-278.9, -221], [-300.8, -198], [-277.6, -218.9], 13);
    linie(
      [
        [-340, -157.5],
        [-307.3, -193.2],
        [-300, -201.3],
        [-286, -216],
      ],
      0.16,
      gelb,
      2.9,
      2.9,
    );
    linie(
      [
        [-340.9, -146.1],
        [-327.9, -160.8],
        [-309.4, -182.8],
        [-297.8, -195.8],
        [-279.5, -212],
      ],
      0.16,
      gelb,
      2.9,
      2.9,
    );
    // Über die Kreuzung
    linie(
      [
        [-274, -225.6],
        [-255, -244.7],
      ],
      0.16,
      weiss,
      1.1,
      1.7,
    );
    linie(
      [
        [-272, -223.8],
        [-251.8, -241.8],
      ],
      0.16,
      weiss,
      1.1,
      1.7,
    );
    linie(
      [
        [-270.5, -219.7],
        [-251, -238.3],
      ],
      0.16,
      gelb,
      1.1,
      1.1,
    );
    linie(
      [
        [-274, -230],
        [-254.5, -249.2],
      ],
      0.16,
      gelb,
      1.1,
      1.1,
    );
    linie(
      [
        [-268.8, -218.7],
        [-260.5, -227.3],
      ],
      0.16,
      weiss,
      0.45,
      0.4,
    );
    zaehne([-260, -227.9], [-250, -237.4], 20, weiss, -1);
    linie(
      [
        [-261.8, -244.5],
        [-254.3, -251],
      ],
      0.16,
      weiss,
      0.45,
      0.4,
    );
    zaehne([-272.9, -232.7], [-267, -239.5], 14, gelb);
    zaehne([-267, -239.5], [-261.8, -244.5], 12, weiss);
    linie(
      [
        [-263.4, -253.8],
        [-263.7, -250.6],
        [-263.1, -248],
        [-262, -245.2],
      ],
      0.14,
      weiss,
    );
    linie(
      [
        [-263.1, -253.8],
        [-263.4, -250.6],
        [-262.8, -248],
        [-261.7, -245.3],
      ],
      0.12,
      weiss,
      0.9,
      0.5,
    );
    linie(
      [
        [-266.4, -254.9],
        [-267.3, -248.8],
        [-267.3, -240.6],
      ],
      0.15,
      gelb,
      1.1,
      1.1,
    );
    // Müller-Friedberg-Strasse
    linie(
      [
        [-264, -261],
        [-260, -272],
        [-258.6, -276],
      ],
      0.17,
      gelb,
    );
    linie(
      [
        [-257.5, -278.5],
        [-240.5, -311],
      ],
      0.17,
      gelb,
      2.6,
      3.2,
    );
    linie(
      [
        [-260.4, -263],
        [-255.5, -276.5],
      ],
      0.16,
      weiss,
    );
    linie(
      [
        [-253.5, -281],
        [-236, -312.5],
      ],
      0.16,
      weiss,
      1.8,
      3.4,
    );
    linie(
      [
        [-226, -321],
        [-207, -340],
      ],
      0.16,
      weiss,
      1.8,
      3.4,
    );
    // Unterer Graben
    sperre([-246.4, -248.4], [-225, -268.5], [-245.4, -247.3], [-225, -266.6], 15);
    for (let o of [-0.13, 0.13])
      linie(
        [
          [-225, -267.6],
          [-218, -278.6],
          [-212, -288],
          [-203.5, -300.3],
          [-196, -311.8],
          [-190.3, -318.3],
        ].map(([x, z]) => [x + o * 0.82, z + o * 0.57]),
        0.13,
        weiss,
      );
    linie(
      [
        [-244.3, -254.1],
        [-230.4, -266.6],
      ],
      0.16,
      weiss,
    );
    linie(
      [
        [-228.6, -268.6],
        [-224, -273.5],
        [-215, -285.7],
        [-209.8, -294],
        [-193.5, -318],
      ],
      0.16,
      weiss,
      1.9,
      3.3,
    );
    linie(
      [
        [-247.6, -255.4],
        [-237.3, -264.3],
        [-231, -270],
      ],
      0.16,
      gelb,
      2.4,
      2.6,
    );
    linie(
      [
        [-211, -300],
        [-198, -319.5],
      ],
      0.16,
      gelb,
      2.4,
      2.6,
    );
    linie(
      [
        [-241.8, -246.6],
        [-228, -258.7],
        [-223.5, -263.2],
        [-213.6, -276.6],
        [-208, -285],
      ],
      0.16,
      gelb,
      2.4,
      2.6,
    );
    linie(
      [
        [-188.3, -326],
        [-176, -340],
      ],
      0.16,
      weiss,
      1.9,
      3.3,
    );
    linie(
      [
        [-184.6, -322.4],
        [-170, -337],
      ],
      0.16,
      weiss,
    );
    pfeil([-238.6, -257], [-243, -253]);
    pfeil([-225.3, -270.5], [-228.3, -266.9]);
    pfeil([-198.8, -314], [-202, -309.6], 'gr');
    pfeil([-197.3, -313], [-200.2, -308.6]);
    pfeil([-184.5, -331.5], [-187.8, -328], 'g');
    pfeil([-213, -289], [-215.7, -285]);
    // Ast zum Oberen Graben: Spuren, Pfeile, Sperrkeil, Bushalt
    pfeil([-250.2, -214], [-252.7, -219.1], 'l');
    pfeil([-247, -215.6], [-249, -220.6], 'gr');
    pfeil([-237.9, -188.8], [-240.9, -193.6], 'l');
    pfeil([-235.6, -189.6], [-238.2, -194.5], 'gr');
    pfeil([-241.4, -183], [-238.6, -177.4], 'g');
    linie(
      [
        [-252.1, -223.3],
        [-246.8, -211],
      ],
      0.18,
      weiss,
    );
    linie(
      [
        [-245.4, -207.3],
        [-239.5, -194.5],
      ],
      0.15,
      weiss,
      1.7,
      3,
    );
    linie(
      [
        [-244.1, -197.5],
        [-233.9, -181.5],
      ],
      0.16,
      weiss,
    );
    linie(
      [
        [-240.6, -186],
        [-233.2, -172.3],
      ],
      0.16,
      weiss,
    );
    linie(
      [
        [-255.6, -217.2],
        [-248.6, -205.6],
      ],
      0.16,
      weiss,
    );
    linie(
      [
        [-254, -217.4],
        [-248.2, -205.6],
      ],
      0.16,
      weiss,
    );
    for (let o of [-0.14, 0.14])
      linie(
        [
          [-247.9 + o, -204.6],
          [-244.6 + o, -198.6],
        ],
        0.13,
        weiss,
        1,
        1,
      );
    linie(
      [
        [-256.3, -211.6],
        [-247.5, -195.4],
        [-241.9, -188],
      ],
      0.15,
      weiss,
      1.7,
      3,
    );
    linie(
      [
        [-259.6, -216.5],
        [-258.6, -214.9],
      ],
      0.16,
      weiss,
    );
    linie(
      [
        [-256.4, -209],
        [-250, -199.5],
        [-241, -183],
      ],
      0.15,
      gelb,
      2.4,
      2.6,
    );
    linie(
      [
        [-237.1, -195],
        [-229.6, -182.4],
      ],
      0.15,
      gelb,
      2.4,
      2.6,
    );
    {
      let A = [
          [-249.3, -226],
          [-247, -221],
          [-241.4, -208],
          [-237.8, -197],
        ],
        Z = [];
      linie(A, 0.16, gelb);
      for (let i = 0; i < 13; i++) {
        let t = i / 12,
          x = -247.6 + 10.6 * t,
          z = -226.6 + 29.2 * t;
        Z.push(i % 2 ? [x + 1.5 - t * 0.2, z] : [x - 0.6, z + 0.5]);
      }
      linie(Z, 0.13, gelb);
      linie(
        [
          [-238.1, -197],
          [-236, -197.8],
        ],
        0.13,
        gelb,
      );
    }
    // Motorradplätze vor Nummer 3, im Graben und bei der Grabenhalle
    for (let i = 0; i < 8; i++) {
      let t = i / 7,
        x = -278.6 - 9.6 * t,
        z = -210.4 + 9.6 * t;
      linie(
        [
          [x, z],
          [x + 4.3, z + 3.9],
        ],
        0.12,
        gelb,
      );
    }
    linie(
      [
        [-274.3, -206.5],
        [-281.6, -195.9],
      ],
      0.12,
      gelb,
    );
    for (let [n, x, z, u, v] of [
      [8, -221.9, -244.6, -221, -235],
      [2, -220.3, -226.5, -219.3, -217],
      [6, -218.9, -215, -218.1, -207],
    ]) {
      linie(
        [
          [x, z],
          [u, v],
        ],
        0.13,
        weiss,
      );
      linie(
        [
          [x + 2, z - 0.1],
          [u + 2, v - 0.1],
        ],
        0.13,
        weiss,
      );
      for (let i = 0; i <= n; i++) {
        let t = i / n;
        linie(
          [
            [x + (u - x) * t, z + (v - z) * t],
            [x + (u - x) * t + 2, z + (v - z) * t - 0.1],
          ],
          0.12,
          weiss,
        );
      }
    }
    for (let z of [-203.9, -200, -195.6])
      for (let s of [-1, 1])
        linie(
          [
            [-217.1 + (z + 200) * 0.05 - 0.45, z - 0.45 * s],
            [-217.1 + (z + 200) * 0.05 + 0.45, z + 0.45 * s],
          ],
          0.12,
          gelb,
        );
    linie(
      [
        [-217.4, -206.5],
        [-216.8, -193],
      ],
      0.12,
      gelb,
      2,
      1,
    );
    // Parkplatz Grabenhalle: Felder beidseits der Gasse
    for (let [n, x, z, u, v, dx, dz] of [
      [9, -247.6, -271.5, -238.8, -293.2, 4.6, 1.9],
      [7, -238.6, -267.8, -226.4, -283.2, -3.6, -2.8],
      [4, -234.2, -301.2, -226.6, -306.3, 2.5, 3.9],
    ]) {
      for (let i = 0; i <= n; i++) {
        let t = i / n,
          X = x + (u - x) * t,
          Z = z + (v - z) * t;
        linie(
          [
            [X, Z],
            [X + dx, Z + dz],
          ],
          0.11,
          weiss,
        );
      }
    }

    // ---- Körper in einem Netz: Inseln, Pfosten, Ampeln, Masten, Draht
    const W = new Werk(),
      stahl = 0x6d7478,
      dunkel = 0x23282b,
      hell = 0xc9c8c0,
      G = (x, z) => game.ground(x, z);
    function insel(P, h = 0.13, c = 0xbdb4a5) {
      let s = new T.Shape();
      P.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
      let y = Math.min(...P.map((p) => G(...p)));
      W.at(0, 0, 0);
      W.put(
        new T.ExtrudeGeometry(s, { depth: h + 0.25, bevelEnabled: false }).rotateX(-PI / 2),
        c,
        0,
        y - 0.1,
        0,
      );
    }
    const oval = (x, z, a, b, r, n = 12) =>
      Array.from({ length: n }, (_, i) => {
        let t = (i / n) * PI * 2,
          p = a * cos(t),
          q = b * sin(t);
        return [x + p * cos(r) - q * sin(r), z + p * sin(r) + q * cos(r)];
      });
    insel([
      [-260.1, -225.2],
      [-259.3, -226],
      [-258.3, -225.6],
      [-257.4, -224.3],
      [-258.7, -223.5],
    ]);
    insel([
      [-258, -221.6],
      [-257, -222.2],
      [-254, -217],
      [-252.9, -214.3],
      [-253.9, -215],
    ]);
    insel([
      [-250.6, -244.5],
      [-246.3, -248],
      [-245.7, -247.3],
      [-250, -243.9],
    ]);
    insel(oval(-251.1, -243, 1, 0.7, 0.7));
    insel(oval(-273.9, -224, 1.1, 0.7, -0.8));
    insel(oval(-278.2, -219.4, 1.3, 0.75, -0.8));
    insel([
      [-278.9, -221],
      [-275.1, -224.5],
      [-274.7, -224],
      [-278.5, -220.4],
    ]);
    // Rohr von a nach b
    const stab = (a, b, r, c) => {
      let p = new T.Vector3(...a),
        q = new T.Vector3(...b),
        d = q.clone().sub(p),
        l = d.length();
      W.at(0, 0, 0);
      W.form(
        new T.CylinderGeometry(r, r, l, r < 0.03 ? 3 : 7),
        c,
        new T.Matrix4().compose(
          p.add(q).multiplyScalar(0.5),
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()),
          new T.Vector3(1, 1, 1),
        ),
      );
    };
    const mast = (x, z, h, r = 0.07, c = stahl) => {
      let y = G(x, z);
      stab([x, y - 0.2, z], [x, y + h, z], r, c);
      W.at(x, y, z).put('rund', c, 0, 0.08, 0, r * 3.4, 0.16);
      collisions.push([x, z, 0.16]);
      return y;
    };
    // Ampelkopf: blickt nach (dx,dz), rot|gruen|fuss
    function kopf(x, y, z, dx, dz, art = 'rot') {
      let n = art == 'fuss' ? 2 : 3,
        h = n * 0.3 + 0.08,
        R = atan2(dx, dz);
      W.at(x + dx * 0.2, y, z + dz * 0.2, R);
      W.put('wuerfel', 0x1b1f21, 0, h / 2, 0, 0.3, h, 0.22).put(
        'wuerfel',
        0xb9b8ac,
        0,
        h / 2,
        -0.14,
        0.32,
        h,
        0.05,
      );
      let F =
        art == 'fuss'
          ? [0x1f4a34, 0xd8392b]
          : art == 'gruen'
            ? [0x35c46a, 0x4a3a14, 0x431814]
            : [0x153a25, 0x4a3a14, 0xe0382a];
      F.forEach((c, i) => {
        W.put(WERKFORM.rund, c, 0, 0.19 + i * 0.3, 0.12, 0.2, 0.03, 0.2, 0, PI / 2).put(
          'wuerfel',
          0x1b1f21,
          0,
          0.31 + i * 0.3,
          0.19,
          0.24,
          0.02,
          0.18,
        );
      });
    }
    function ampel(x, z, dx, dz, art, { arm, fuss, h = 3.2 } = {}) {
      let y = mast(x, z, arm ? 5.6 : h + 0.6);
      kopf(x, y + 2.55, z, dx, dz, art);
      if (fuss) kopf(x, y + 2.2, z, ...fuss, 'fuss');
      W.at(x, y, z).put('wuerfel', 0xe3b62b, 0, 1.05, 0.1, 0.12, 0.2, 0.09);
      if (arm) {
        let [ax, az] = arm;
        stab([x, y + 5.5, z], [x + ax, y + 5.9, z + az], 0.05, stahl);
        kopf(x + ax, y + 4.75, z + az, dx, dz, art);
      }
      return y;
    }
    // Zufahrt Nord, Ost, Süd, West; (dx,dz) zeigt dem Verkehr entgegen
    ampel(-269.3, -257, 0.33, -0.94, 'rot', { fuss: [0.93, 0.36] });
    ampel(-255.2, -264.6, -0.33, -0.94, 'rot');
    ampel(-255.9, -257, -0.93, -0.36, 'fuss');
    ampel(-253.2, -253.3, 0.72, -0.69, 'gruen', { fuss: [0.52, 0.85] });
    ampel(-243.6, -259.3, 0.72, -0.69, 'gruen', { arm: [2.6, 2.9] });
    ampel(-246.1, -247.7, 0.72, -0.69, 'gruen');
    ampel(-251.1, -243, -0.72, 0.69, 'gruen');
    ampel(-246.5, -230.6, 0.5, 0.86, 'rot', { fuss: [-0.7, 0.7] });
    ampel(-253.6, -216, 0.5, 0.86, 'rot');
    ampel(-257.7, -225, 0.5, 0.86, 'rot');
    ampel(-273.8, -224.1, 0.72, -0.69, 'gruen');
    ampel(-278.3, -219.4, -0.72, 0.69, 'gruen');
    ampel(-271.7, -215.4, -0.72, 0.69, 'gruen', { fuss: [-0.66, -0.75] });
    ampel(-267.2, -215.9, -0.72, 0.69, 'rot', { fuss: [0.87, -0.5] });
    ampel(-280, -226.2, 0.66, 0.75, 'fuss');
    ampel(-194.8, -325.4, 0.66, -0.75, 'gruen', { fuss: [0.8, 0.6] });
    ampel(-183.2, -315.6, -0.66, 0.75, 'gruen', { fuss: [-0.8, -0.6], arm: [-3.6, -2.6] });
    // Gelb-schwarze Inselpfosten mit blauem Pfeil
    function inselpfosten(x, z, dx, dz) {
      let y = G(x, z),
        R = atan2(dx, dz);
      W.at(x, y, z, R);
      for (let i = 0; i < 5; i++) W.put('rund', i % 2 ? dunkel : 0xe8c234, 0, 0.25 + i * 0.2, 0, 0.26, 0.2);
      W.put('wuerfel', 0xf3f1e4, 0, 1.3, 0, 0.3, 0.22, 0.24)
        .put(WERKFORM.rund, 0x2a5fb0, 0, 1.72, 0.06, 0.56, 0.03, 0.56, 0, PI / 2)
        .glied([-0.1, 1.84, 0.09], [0.12, 1.6, 0.09], 0.03, 0xffffff);
      collisions.push([x, z, 0.2]);
    }
    inselpfosten(-259.4, -225.3, -0.5, -0.86);
    inselpfosten(-250.6, -243.6, -0.72, 0.69);
    inselpfosten(-246.2, -247.5, 0.72, -0.69);
    inselpfosten(-278.6, -219, -0.72, 0.69);
    inselpfosten(-273.5, -224.5, 0.72, -0.69);
    inselpfosten(-253.7, -215.2, 0.5, 0.86);
    // Signaltafeln: Vortritt, Tempo 30, Halteverbot
    function dreieckschild(x, z, dx, dz) {
      let y = mast(x, z, 2.9, 0.04);
      W.at(x, y, z, atan2(dx, dz));
      let s = new T.Shape();
      s.moveTo(-0.42, 0.36);
      s.lineTo(0.42, 0.36);
      s.lineTo(0, -0.38);
      let g = new T.ShapeGeometry(s);
      W.put(g, 0xd23a2e, 0, 2.5, 0.06).put(g, 0xf6f5ee, 0, 2.52, 0.07, 0.66);
    }
    function rundschild(x, z, dx, dz, c = 0xd23a2e, i = 0xf6f5ee, h = 2.5) {
      let y = mast(x, z, h + 0.35, 0.04);
      W.at(x, y, z, atan2(dx, dz))
        .put(WERKFORM.rund, c, 0, h, 0.06, 0.6, 0.02, 0.6, 0, PI / 2)
        .put(WERKFORM.rund, i, 0, h, 0.075, 0.44, 0.02, 0.44, 0, PI / 2);
    }
    dreieckschild(-258.6, -227.2 + 1.6, -0.2, 0.98);
    dreieckschild(-272.6, -254.1, 0.2, -0.98);
    rundschild(-284, -255.3, 0.97, -0.2);
    rundschild(-273.4, -240.8, 0.9, 0.3, 0x2a5fb0, 0x2a5fb0);
    rundschild(-230.4, -186.2, 0.5, 0.86, 0xd23a2e, 0x2a5fb0);
    rundschild(-236.8, -266.8, 0.7, -0.7, 0x2a5fb0, 0x2a5fb0);
    // ---- Wegweiser: Tafeln an grauem Mast
    function tafelbild(t, bg, fg, pf) {
      return placed(
        tex(512, 128, (g, f) => {
          f(0, 0, 512, 128, fg);
          f(5, 5, 502, 118, bg);
          g.fillStyle = fg;
          g.font = 'bold 58px Arial';
          g.textBaseline = 'middle';
          let L = pf == 'l';
          g.textAlign = L ? 'left' : 'left';
          t.forEach((w, i) => g.fillText(w, L ? 96 : 26, t.length > 1 ? 36 + i * 56 : 66, 390));
          if (pf) {
            let X = L ? 44 : 464;
            g.save();
            g.translate(X, 64);
            g.rotate({ l: -PI / 2, r: PI / 2, g: 0, h: -PI / 4 }[pf]);
            g.beginPath();
            g.moveTo(-9, 38);
            g.lineTo(-9, -8);
            g.lineTo(-26, -8);
            g.lineTo(0, -40);
            g.lineTo(26, -8);
            g.lineTo(9, -8);
            g.lineTo(9, 38);
            g.fill();
            g.restore();
          }
        }),
      );
    }
    function wegweiser(x, z, dx, dz, h, T_, w = 2.5, versatz = 0) {
      let y = mast(x, z, h + 0.2, 0.085, 0x5f6568);
      T_.forEach(([t, bg, fg, pf], i) => {
        let H = w / 4,
          Y0 = y + h - (i + 1) * (H + 0.06),
          rx = dz,
          rz = -dx,
          p = (a, b, d = 0.12) => [x + rx * (a + versatz) + dx * d, Y0 + b, z + rz * (a + versatz) + dz * d];
        quad(tafelbild(t, bg, fg, pf), p(-w / 2, 0), p(w / 2, 0), p(w / 2, H), p(-w / 2, H), 1, 1);
        W.at(x + rx * versatz + dx * 0.09, Y0 + H / 2, z + rz * versatz + dz * 0.09, atan2(dx, dz)).put(
          'wuerfel',
          0x8b9093,
          0,
          0,
          0,
          w,
          H,
          0.04,
        );
      });
    }
    const B_ = '#2456a4',
      K = '#ffffff';
    wegweiser(
      -243.4,
      -226.4,
      0.5,
      0.86,
      5.1,
      [
        [['Gossau', 'Herisau'], B_, K, 'l'],
        [['Altstätten', 'Appenzell'], B_, K, 'r'],
        [['Rotmonten', 'Wildpark'], K, '#1d2022', 'g'],
        [['Universität'], K, '#1d2022', 'g'],
      ],
      2.3,
      -0.7,
    );
    wegweiser(
      -241.9,
      -261,
      0.72,
      -0.69,
      4.6,
      [
        [['P Zentrum Ost'], B_, K, 'l'],
        [['P Marktplatz'], '#d9772a', K, 'l'],
        [['Rotmonten'], K, '#1d2022', 'r'],
      ],
      2.3,
    );
    wegweiser(
      -283.6,
      -205.4,
      -0.72,
      0.69,
      4.8,
      [
        [['Altstätten', 'Appenzell'], B_, K, 'g'],
        [['Wildpark', 'Universität'], K, '#1d2022', 'l'],
        [['Zentrum'], K, '#1d2022', 'r'],
      ],
      2.3,
    );
    wegweiser(
      -266.6,
      -270,
      0.33,
      -0.94,
      4.2,
      [
        [['Gossau', 'Herisau'], B_, K, 'r'],
        [['P Marktplatz'], '#d9772a', K, 'g'],
      ],
      2,
    );
    // Strassenschilder
    for (let [t, x, z, dx, dz] of [
      ['Blumenbergplatz', -254.2, -258.8, -0.6, 0.8],
      ['Unterer Graben', -239.6, -251.8, -0.7, -0.7],
      ['Rosenbergstrasse', -270.3, -214, -0.7, -0.7],
    ]) {
      let y = mast(x, z, 2.7, 0.035);
      for (let s of [-1, 1]) {
        let p = (a, b) => [x + (dz * a + dx * 0.06) * s, y + b, z + (dz * 0.06 - dx * a) * s];
        quad(
          signMat(t, '#2456a4', '#ffffff'),
          p(-0.75, 2.35),
          p(0.75, 2.35),
          p(0.75, 2.6),
          p(-0.75, 2.6),
          1,
          1,
        );
      }
    }

    // ---- Fahrleitung des Trolleybus: je zwei Drähte pro Fahrtrichtung, Masten und Querspanner
    function fahrdraht(P, o, h = 5.7) {
      let at = P.map(([x, z], i) => {
        let a = P[Math.max(0, i - 1)],
          c = P[Math.min(P.length - 1, i + 1)],
          l = hypot(c[0] - a[0], c[1] - a[1]),
          nx = -(c[1] - a[1]) / l,
          nz = (c[0] - a[0]) / l;
        return [x + nx * o, z + nz * o, nx, nz];
      });
      for (let s of [-0.3, 0.3])
        for (let i = 1; i < at.length; i++) {
          let [a, b, c, d] = at[i - 1],
            [e, f, g, k] = at[i];
          stab([a + c * s, G(a, b) + h, b + d * s], [e + g * s, G(e, f) + h, f + k * s], 0.011, 0x1d2022);
        }
    }
    const nord = [
      [-205.6, -345.3],
      [-221.3, -329.5],
      [-231.1, -319.6],
      [-242.8, -302.9],
      [-252.2, -283.5],
      [-259.5, -264],
      [-262.6, -250],
      [-261.5, -238],
      [-258, -224],
      [-250.5, -210.5],
      [-243, -197],
      [-233.2, -179.6],
      [-229, -171.5],
    ];
    for (let o of [-1.9, 1.9]) fahrdraht(nord, o);
    for (let [a, b] of [
      [
        [-228, -334.6],
        [-216.5, -325.6],
      ],
      [
        [-247.6, -314],
        [-234.6, -305.8],
      ],
      [
        [-259.5, -291.5],
        [-245, -286.8],
      ],
      [
        [-267.6, -268],
        [-251.5, -262.6],
      ],
      [
        [-274.6, -241.4],
        [-245.6, -238.9],
      ],
      [
        [-266.6, -213.4],
        [-241.9, -219],
      ],
      [
        [-258.9, -199.6],
        [-233.5, -206],
      ],
      [
        [-246.9, -184.6],
        [-231.2, -188.4],
      ],
    ]) {
      let ya = mast(...a, 7.4, 0.11, 0x737a7c),
        yb = mast(...b, 7.4, 0.11, 0x737a7c);
      stab(
        [a[0], ya + 6.9, a[1]],
        [(a[0] + b[0]) / 2, (ya + yb) / 2 + 6.1, (a[1] + b[1]) / 2],
        0.012,
        dunkel,
      );
      stab(
        [(a[0] + b[0]) / 2, (ya + yb) / 2 + 6.1, (a[1] + b[1]) / 2],
        [b[0], yb + 6.9, b[1]],
        0.012,
        dunkel,
      );
    }

    // ---- Haltestelle Blumenbergplatz: lange Halle mit hellem Dach, Bank, Anzeige, Automat
    {
      let y = G(-236.2, -212);
      for (let [x, z, u, v] of [
        [-237, -217.4, -236.3, -210.9],
        [-236.2, -210.6, -234.6, -203.5],
      ]) {
        let l = hypot(u - x, v - z),
          R = atan2(-(v - z), u - x),
          cx = (x + u) / 2,
          cz = (z + v) / 2;
        W.at(cx, y, cz, R);
        W.put('wuerfel', 0xd8d6cc, 0, 2.86, 0, l, 0.16, 2.7)
          .put('wuerfel', 0x8b908f, 0, 2.76, 0, l - 0.1, 0.06, 2.6)
          .put('wuerfel', 0xb6bcbd, 0, 1.35, -1.15, l - 0.3, 2.5, 0.07)
          .put('wuerfel', 0x6e3f2e, 0, 0.48, -0.8, l * 0.6, 0.06, 0.42);
        for (let m of [-0.48, -0.16, 0.16, 0.48])
          W.put('wuerfel', 0x4b5154, m * l, 1.4, 0.95, 0.08, 2.8, 0.08).put(
            'wuerfel',
            0x4b5154,
            m * l,
            1.4,
            -1.12,
            0.08,
            2.8,
            0.1,
          );
        for (let m of [-0.3, 0.3]) W.put('wuerfel', 0x4b5154, m * l * 0.8, 0.24, -0.8, 0.08, 0.48, 0.3);
        W.put('wuerfel', 0xa8332c, l * 0.3, 1.55, -1.08, 1.3, 1.5, 0.05).put(
          'wuerfel',
          0xf0eee4,
          -l * 0.25,
          1.55,
          -1.08,
          1.2,
          1.4,
          0.05,
        );
        for (let k = -1; k < 2; k++)
          collisions.push([
            cx - sin(R) * 1.1 + k * l * 0.3 * cos(R),
            cz - cos(R) * 1.1 - k * l * 0.3 * sin(R),
            0.5,
          ]);
      }
      let h = mast(-240.2, -216, 3.1, 0.05);
      for (let s of [-1, 1]) {
        let p = (a, b) => [-240.2 + 0.3 * a, h + b, -216 + 0.95 * a],
          o = 0.04 * s;
        quad(
          signMat('Blumenbergplatz', '#f4f2e8', '#20252a'),
          [p(-0.9, 2.4)[0] + o, h + 2.5, p(-0.9)[2]],
          [p(0.9)[0] + o, h + 2.5, p(0.9)[2]],
          [p(0.9)[0] + o, h + 2.8, p(0.9)[2]],
          [p(-0.9)[0] + o, h + 2.8, p(-0.9)[2]],
          1,
          1,
        );
      }
      W.at(-240.2, h, -216, -1.27).put('wuerfel', 0xd23a2e, 0, 2.98, 0, 0.6, 0.3, 0.05);
      W.at(-238.4, G(-238.4, -208.6), -208.6, 0.3)
        .put('wuerfel', 0x2f5d8a, 0, 0.85, 0, 0.6, 1.7, 0.45)
        .put('wuerfel', 0xdfe5e6, 0, 1.25, 0.23, 0.4, 0.4, 0.02);
      collisions.push([-238.4, -208.6, 0.35]);
    }
    // Briefkasten, Hydrant, Poller, Abfalleimer, Steuerkästen
    const kasten = (x, z, w, h, d, c, r = 0) => {
      W.at(x, G(x, z), z, r)
        .put('wuerfel', c, 0, h / 2, 0, w, h, d)
        .put('wuerfel', 0x5a5f61, 0, h + 0.02, 0, w + 0.05, 0.05, d + 0.05);
      collisions.push([x, z, Math.max(w, d) * 0.5]);
    };
    kasten(-267.6, -260.2, 0.5, 1.25, 0.4, 0xe7c02e, 1.2);
    kasten(-271.3, -252.9 - 2.4, 0.95, 1.25, 0.4, 0x9aa19c, 0.2);
    kasten(-247.9, -259, 1.1, 1.3, 0.42, 0x8f9893, 0.7);
    kasten(-245.2, -233.6, 0.45, 0.95, 0.45, 0x59615f);
    kasten(-276, -229.6 - 1.9, 0.45, 0.95, 0.45, 0x59615f);
    W.at(-250.7, G(-250.7, -266.3), -266.3)
      .put('rund', 0xb8342b, 0, 0.35, 0, 0.26, 0.7)
      .put('kugel', 0xb8342b, 0, 0.72, 0, 0.28);
    collisions.push([-250.7, -266.3, 0.2]);
    for (let [x, z] of [
      [-252, -259.8],
      [-250.6, -258.6],
      [-265.9, -213.4],
      [-264.8, -210.2],
      [-263.4, -206.8],
      [-226.3, -257.5],
      [-224.9, -258.4],
    ]) {
      W.at(x, G(x, z), z)
        .put('rund', 0x80878a, 0, 0.45, 0, 0.13, 0.9)
        .put('rund', 0xe9e7dc, 0, 0.8, 0, 0.14, 0.1);
      collisions.push([x, z, 0.12]);
    }
    // Runde Unterflursäule beim Parkplatz (helle Haube)
    W.at(-239.8, G(-239.8, -267.3), -267.3)
      .put('rund', 0xa9b0af, 0, 1.1, 0, 1.5, 2.2)
      .put('rund', 0xdfe2df, 0, 2.28, 0, 1.9, 0.2);
    collisions.push([-239.8, -267.3, 1]);

    // ---- Mauern zwischen Strassenhöhe (O) und Fuss (U)
    const bruch = placed(plasterTex(26, true), 0x8f8c84),
      roh = placed(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#b3b2ab');
          grain(g, 26);
          for (let y = 0; y < 256; y += 26) f(0, y, 256, 2, '#8d8c8566');
          for (let i = 0; i < 9; i++) f(rand() * 256, 0, 3 + rand() * 9, 256, '#6f6e6818');
        }),
        0xd2d1ca,
      );
    function mauer(O, U, m, tief, auf = 0.14) {
      for (let i = 1; i < O.length; i++) {
        let [e, f] = U[i - 1],
          [g, h] = U[i],
          y = gelaende(...O[i - 1]),
          k = gelaende(...O[i]),
          l = hypot(g - e, h - f),
          R = atan2(f - h, g - e);
        quad(m, [e, tief(e, f), f], [g, tief(g, h), h], [g, k + auf, h], [e, y + auf, f], l / 3, 1.4);
        stab([e, y + auf, f], [g, k + auf, h], 0.13, 0xb4b2aa);
        for (let t = 0.25; t < l; t += 0.55)
          collisions.push([e + ((g - e) * t) / l, f + ((h - f) * t) / l, 0.3]);
      }
    }
    // Zwischen Hauptstrasse und unterem Graben: Mauer mit schwarzem Geländer, Treppe an der Hausecke
    {
      let O = GO.slice(1),
        U = GU.slice(1);
      mauer(O, U, bruch, () => 0.6);
      for (let i = 1; i < U.length; i++) {
        let [a, b] = U[i - 1],
          [c, d] = U[i],
          y = G(...O[i - 1]) + 0.1,
          k = G(...O[i]) + 0.1,
          l = hypot(c - a, d - b),
          n = Math.round(l / 1.5);
        for (let h of [0.35, 0.68, 1.02]) stab([a, y + h, b], [c, k + h, d], h > 1 ? 0.035 : 0.02, 0x1c2022);
        for (let j = 0; j <= n; j++) {
          let t = j / n,
            x = a + (c - a) * t,
            z = b + (d - b) * t,
            q = y + (k - y) * t;
          stab([x, q - 0.1, z], [x, q + 1.02, z], 0.028, 0x1c2022);
        }
      }
      // Treppe zum unteren Graben
      let A = [-227.6, -256.9],
        B = [-223.2, -257.6],
        oben = G(-229.4, -257.2),
        unten = gelaende(-222.6, -257.7);
      for (let i = 0; i < 12; i++) {
        let t = (i + 0.5) / 12,
          X = A[0] + (B[0] - A[0]) * t,
          Z = A[1] + (B[1] - A[1]) * t,
          y = oben + 0.1 - ((oben - unten) * (i + 1)) / 13;
        W.at(X, y, Z, -0.16).put('wuerfel', 0xaeaca3, 0, -0.6, 0, 0.4, 1.2, 2);
      }
      for (let s of [-1, 1]) stab([A[0], oben + 1, A[1] + s], [B[0], unten + 1, B[1] + s], 0.03, 0x1c2022);
    }
    // Bahngraben: raue Steinwand mit Betonbrüstung und Zaunfeldern, Tunnelportal, zwei Gleise
    {
      const P = BP,
        O = BO,
        U = BU;
      mauer(O, U, bruch, () => -3, 0.05);
      for (let i = 1; i < U.length; i++)
        fill(
          [O[i - 1], O[i], [U[i][0] - 0.12, U[i][1] - 0.1], [U[i - 1][0] - 0.12, U[i - 1][1] - 0.1]],
          Y.gehweg,
          gehweg,
        );
      linie(O, 0.24, rand_, 0, 0, Y.rand);
      for (let i = 1; i < U.length; i++) {
        let [a, b] = U[i - 1],
          [c, d] = U[i],
          y = gelaende(...O[i - 1]) + 0.1,
          k = gelaende(...O[i]) + 0.1,
          l = hypot(c - a, d - b),
          n = 2,
          R = atan2(-(d - b), c - a);
        quad(roh, [a, y, b], [c, k, d], [c, k + 0.95, d], [a, y + 0.95, b], l / 3, 0.4);
        W.at(0, 0, 0);
        stab([a, y + 0.97, b], [c, k + 0.97, d], 0.09, 0xbdbcb4);
        for (let j = 0; j < n; j++) {
          let s = (j + 0.5) / n,
            X = a + (c - a) * s,
            Z = b + (d - b) * s,
            q = y + (k - y) * s;
          W.at(X, q, Z, R)
            .put('wuerfel', 0xcfc2a4, 0, 1.62, 0, l / n - 0.14, 1.15, 0.03)
            .put('wuerfel', 0x5d6466, -l / n / 2, 1.6, 0, 0.07, 1.35, 0.07);
        }
      }
      // Portal quer über beide Gleise
      let A = P(4.3, 1.4),
        B = P(4.2, 9.4),
        top = 3.7,
        at = (s, y) => [A[0] + (B[0] - A[0]) * s, y, A[1] + (B[1] - A[1]) * s],
        schwarz = placed(null, 0x0b0c0d);
      for (let [a, b, c, d] of [
        [0, 0.07, -3, top],
        [0.93, 1, -3, top],
        [0, 1, 3, top + 1],
      ])
        quad(roh, at(a, c), at(b, c), at(b, d), at(a, d), (b - a) * 2.6, (d - c) / 3);
      let hin = P(2, 1.4),
        hinB = P(2, 9.4);
      quad(
        schwarz,
        [hin[0], -3, hin[1]],
        [hinB[0], -3, hinB[1]],
        [hinB[0], 3, hinB[1]],
        [hin[0], 3, hin[1]],
        1,
        1,
      );
      for (let i = 0; i <= 8; i++) {
        let s = i / 8;
        stab(at(s, top + 1), at(s, top + 2.3), 0.03, 0x5d6466);
      }
      for (let y of [1.3, 1.75, 2.25]) stab(at(0, top + y), at(1, top + y), 0.018, 0x5d6466);
      for (let q = 1.6; q < 9.6; q += 0.55) collisions.push([...P(4.2, q), 0.3]);
      fill(
        [P(-3.2, -0.5), P(-3.2, 9.4), P(4.1, 9.4), P(4.1, 2.4), P(4.1, -0.9), P(-2.9, -0.9)],
        Y.gehweg + 0.004,
        gehweg,
      );
      // Schotter, Schwellen, Schienen, Fahrleitungsjoche
      let schotter = placed(
          tex(256, 256, (g, f) => {
            f(0, 0, 256, 256, '#6b6259');
            for (let i = 0; i < 2600; i++) {
              let l = 70 + rand() * 80;
              f(rand() * 256, rand() * 256, 3, 3, `rgb(${(l + 10) | 0},${l | 0},${(l - 8) | 0})`);
            }
          }),
          0xd9d2c8,
        ),
        h = -1.25;
      for (let t = 2; t < 68; t += 6) {
        let [a, b] = P(t, 1.6),
          [c, d] = P(t + 6, 1.6),
          [e, f] = P(t + 6, 8.4),
          [g, k] = P(t, 8.4);
        quad(schotter, [a, h, b], [c, h, d], [e, h, f], [g, h, k], 2, 2);
      }
      let R = atan2(-0.75, -0.66);
      for (let q of [3.5, 6.7]) {
        for (let t = 3; t < 68; t += 0.62) {
          let [x, z] = P(t, q);
          put('trim', x, h + 0.07, z, R, 0.24, 0.12, 2.3, 0x5d5148);
        }
        for (let s of [-0.55, 0.55])
          stab(
            [P(2.2, q + s)[0], h + 0.2, P(2.2, q + s)[1]],
            [P(68, q + s)[0], h + 0.2, P(68, q + s)[1]],
            0.05,
            0x8d7f74,
          );
        stab([P(2.2, q)[0], h + 5.2, P(2.2, q)[1]], [P(68, q)[0], h + 5.2, P(68, q)[1]], 0.012, dunkel);
      }
      for (let t of [7, 26, 46, 66]) {
        let a = P(t, 2.1),
          b = P(t, 8.5);
        for (let p of [a, b]) stab([p[0], h - 0.5, p[1]], [p[0], h + 7.2, p[1]], 0.1, 0x747c80);
        for (let y of [6.6, 7.1]) stab([a[0], h + y, a[1]], [b[0], h + y, b[1]], 0.05, 0x747c80);
        for (let i = 0; i < 8; i++) {
          let s = i / 8,
            e = (i + 1) / 8;
          stab(
            [a[0] + (b[0] - a[0]) * s, h + (i % 2 ? 7.1 : 6.6), a[1] + (b[1] - a[1]) * s],
            [a[0] + (b[0] - a[0]) * e, h + (i % 2 ? 6.6 : 7.1), a[1] + (b[1] - a[1]) * e],
            0.025,
            0x747c80,
          );
        }
      }
      // Kleiner Bau mit rotem Dach neben dem Portal
      W.at(-284.6, G(-286, -196), -193.4, 0.66)
        .put('wuerfel', 0xb9b4a8, 0, 1.1, 0, 2.6, 2.2, 2.4)
        .put('wuerfel', 0xb23a30, 0, 2.3, 0, 3, 0.18, 2.8);
      collisions.push([-284.6, -193.4, 1.7]);
    }
    W.fertig();

    // ---- Häuser
    // Höchster Punkt der vermessenen Dächer an einer Stelle
    function dach(x, z) {
      let m = -99,
        s = measured.shapes;
      for (let i = 0; i < measured.roofs; i++) {
        let q = i * 9,
          a = s[q] / 50,
          b = s[q + 2] / 50;
        if (Math.abs(a - x) > 40 || Math.abs(b - z) > 40) continue;
        let c = s[q + 3] / 50,
          d = s[q + 5] / 50,
          e = s[q + 6] / 50,
          f = s[q + 8] / 50,
          D = (d - f) * (a - e) + (e - c) * (b - f);
        if (Math.abs(D) < 1e-6) continue;
        let u = ((d - f) * (x - e) + (e - c) * (z - f)) / D,
          v = ((f - b) * (x - e) + (a - e) * (z - f)) / D;
        if (u >= 0 && v >= 0 && u + v <= 1)
          m = Math.max(m, (u * s[q + 1] + v * s[q + 4] + (1 - u - v) * s[q + 7]) / 50);
      }
      return m;
    }
    function fenster(
      f,
      m,
      y,
      w,
      h,
      { stein = 0xd5d2c8, fluegel = 0xf4f2ea, sims = false, rollo = 0, laden = 0 } = {},
    ) {
      let k = Math.abs(m * 7 + y * 3) % 1,
        g = k < 0.5 ? 0xffffff : 0xd6dade;
      f.add(k < 0.35 ? 'curtain' : 'pane', m, y, 0.05, w, h, 1, g);
      f.add('frame', m, y, 0.03, w, h, 1, stein);
      f.add('sash', m, y, 0.03, w, h, 1, fluegel);
      f.add('frameFar', m, y, 0.05, w, h, 1, stein);
      if (sims) f.add('hood', m, y + h / 2 + 0.13, 0.02, w, 1, 1, stein);
      if (rollo > k) f.add('part', m, y + h * 0.3, 0.07, w * 0.96, h * 0.4, 0.05, 0xe6e4da);
      if (laden)
        for (let s of [-1, 1])
          for (let t of ['shutter', 'shutterFar']) f.add(t, m + s * w * 0.9, y, 0.03, w * 0.5, h, 1, laden);
    }
    // Palace: graue Front mit dunkelroten Fenstern, Sockelbau mit Vordach und Schriftzug
    for (let [x, z, u, v, b, e, , , raised] of waende('424712634')) {
      let f = wandRahmen(x, z, u, v, b, e),
        { l, H, add } = f,
        front = Math.abs(l - 15) < 0.4 && b < 6,
        rot = 0x6b2a28,
        stein = 0xdcd8cc,
        sockel = 0x8c9186;
      if (l < 2 || H < 3) continue;
      let oberkante = Math.max(...[-0.6, -1.2, -2].map((d) => dach(f.pt(0, 0, d)[0], f.pt(0, 0, d)[2])));
      if (!front && oberkante < e - 2) continue; // Stufe im Dach
      if (front) {
        add('part', 0, 3.45, 0.06, l, 6.9, 0.14, sockel);
        for (let m of [-7.3, -4.75, -2.35, 2.35, 4.75, 7.3])
          add('part', m, 3.4, 0.16, 0.42, 6.8, 0.22, 0x9ca094);
        for (let m of [-5.95, -3.55, 3.55, 5.95]) {
          f.flaeche(shopGlasses[4], m - 0.9, m + 0.9, 0.55, 2.75, 0.16, 0.6, 1);
          add('part', m, 2.82, 0.18, 1.95, 0.12, 0.12, 0x3c2422);
          add('part', m, 0.48, 0.18, 1.95, 0.12, 0.16, 0x3c2422);
          for (let s of [-0.92, 0.92]) add('part', m + s, 1.65, 0.18, 0.08, 2.3, 0.1, 0x3c2422);
          fenster(f, m, 5.35, 1.45, 2.1, { stein: 0xa9ad9f, fluegel: rot });
          f.add('sash', m, 5.35, 0.16, 1.45, 2.1, 1, rot);
          f.add('pane', m, 5.35, 0.15, 1.45, 2.1, 1, 0xb9a9a4);
        }
        for (let s of [-0.75, 0.75]) {
          add('part', s, 1.35, 0.18, 1.35, 2.6, 0.12, 0x4a2220);
          f.flaeche(shopGlasses[5], s - 0.52, s + 0.52, 0.5, 2.4, 0.26, 0.4, 1);
        }
        for (let m of [-1.3, 0, 1.3]) {
          add('pane', m, 5.35, 0.15, 1.05, 2.1, 1, 0xb9a9a4);
          add('sash', m, 5.35, 0.16, 1.05, 2.1, 1, rot);
        }
        // Geriffeltes Band mit weissen Würfeln
        add('part', 0, 3.72, 0.24, l, 0.95, 0.18, 0x777c72);
        for (let m = -7.2; m < 7.3; m += 0.24) add('trim', m, 3.72, 0.34, 0.1, 0.9, 0.05, 0x9da196);
        for (let m of [-7.3, -4.75, 4.75, 7.3]) add('part', m, 3.72, 0.4, 0.5, 0.62, 0.2, 0xe9e7dd);
        add('part', 0, 3.25, 1.05, 5.2, 0.34, 1.8, 0x2f2523);
        {
          let s = placed(
            tex(512, 64, (g, c) => {
              c(0, 0, 512, 64, '#2f2523');
              g.fillStyle = '#f6f2e6';
              g.font = 'italic bold 50px "Brush Script MT","Snell Roundhand",cursive,Georgia';
              g.textAlign = 'center';
              g.fillText('Cinema Palace', 256, 48, 440);
            }),
          );
          f.flaeche(s, -2.5, 2.5, 3.1, 3.72, 1.99);
        }
        add('part', 0, 6.95, 0.22, l + 0.2, 0.26, 0.46, stein);
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 5; j++)
            fenster(f, (j - 2) * 2.75, 8.85 + i * 3.05, 1.35, 1.95, {
              stein,
              fluegel: rot,
              sims: i < 2,
              rollo: 0.35,
            });
        add('part', 0, 13.35, 0.18, l + 0.1, 0.22, 0.38, stein);
        add('part', 0, H - 0.2, 0.3, l + 0.4, 0.4, 0.7, 0x5b463a);
        // Balkon in der Mitte, Relief darüber
        add('part', 0, 10.6, 0.55, 3.6, 0.16, 1.15, stein);
        for (let q = 0; q < 16; q++) add('trim', (q / 15 - 0.5) * 3.5, 11.1, 1.08, 0.03, 0.95, 0.03, dunkel);
        add('part', 0, 11.6, 1.08, 3.6, 0.06, 0.06, dunkel);
        for (let s of [-1.75, 1.75]) add('part', s, 11.1, 0.6, 0.05, 1, 1, dunkel);
        add('part', 0, 13, 0.12, 1.1, 0.36, 0.12, 0xc7c2b2);
        // Senkrechte Leuchtschrift an der Nordostecke
        let s = placed(
          tex(128, 768, (g, c) => {
            g.clearRect(0, 0, 128, 768);
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.font = 'bold 124px Arial';
            [...'PALACE'].forEach((n, i) => {
              g.fillStyle = '#b32a25';
              g.fillText(n, 70, 68 + i * 126, 112);
              g.fillStyle = '#fbf8ee';
              g.fillText(n, 62, 64 + i * 126, 112);
            });
          }),
        );
        s.alphaTest = 0.5;
        for (let [o, a, c] of [
          [0.1, 1.45, 0.35],
          [-0.1, 0.35, 1.45],
        ]) {
          let m = l / 2 - 0.15 + o;
          quad(s, f.pt(m, 7.3, a), f.pt(m, 7.3, c), f.pt(m, 14.2, c), f.pt(m, 14.2, a), 1, 1);
        }
        f.add('part', l / 2 - 0.15, 10.75, 0.9, 0.12, 6.9, 1, 0xc9c5b8);
        for (let y of [7.4, 10.7, 14.1]) add('part', l / 2 - 0.12, y, 0.8, 0.06, 0.06, 1.5, dunkel);
      } else {
        let n = Math.max(1, Math.round(l / 2.7)),
          k = raised ? 1 : Math.max(1, Math.round((H - 1) / 3.2)),
          F = (H - 1) / k;
        for (let i = 0; i < k; i++)
          for (let j = 0; j < n; j++)
            if (l > 2.6)
              fenster(
                f,
                ((j + 0.5) * l) / n - l / 2,
                0.9 + F * (i + 0.55),
                Math.min(1.25, (l / n) * 0.5),
                Math.min(1.8, F * 0.6),
                { stein, fluegel: rot, rollo: 0.3 },
              );
        add('part', 0, H - 0.15, 0.24, l + 0.2, 0.34, 0.55, e < 13 ? 0xcfccc2 : 0x5b463a);
        if (!raised) add('part', 0, 0.3, 0.05, l, 1.2, 0.14, sockel);
      }
    }
    // Dachlaterne des Palace: dunkelgrün, mit Zeltdach
    {
      let x = -282.6,
        z = -231.6,
        y = dach(x, z);
      if (y < 0) y = 26;
      let L = new Werk(x, y - 0.9, z, 0.82);
      L.put('wuerfel', 0x2f463c, 0, 0.7, 0, 3.9, 1.5, 3.9)
        .put('wuerfel', 0x8a8174, 0, 1.9, 0, 3.3, 1.2, 3.3)
        .put('wuerfel', 0x2f463c, 0, 2.55, 0, 4.1, 0.16, 4.1);
      for (let s of [-1, 1])
        for (let t of [-1, 0, 1])
          L.put('wuerfel', 0x2f463c, s * 1.66, 1.9, t * 1.5, 0.16, 1.2, 0.16).put(
            'wuerfel',
            0x2f463c,
            t * 1.5,
            1.9,
            s * 1.66,
            0.16,
            1.2,
            0.16,
          );
      L.put(new T.ConeGeometry(2.95, 1.5, 4).rotateY(PI / 4), 0x7a5d4e, 0, 3.38, 0).glied(
        [0, 4, 0],
        [0, 5, 0],
        0.04,
        0x2f463c,
      );
      L.fertig();
    }
    // Blumenbergplatz 5/7: heller langer Bau der Nachkriegszeit, unten verglast
    for (let [x, z, u, v, b, e, , , raised] of waende('308388005')) {
      let f = wandRahmen(x, z, u, v, b, e),
        { l, H, add } = f;
      if (l < 2 || H < 3) continue;
      let n = Math.max(1, Math.round(l / 3.3)),
        s = l / n,
        lang = l > 30 && b < 8,
        F = lang ? 2.85 : H / Math.round(H / 3),
        k = lang ? 3 : Math.round(H / 3),
        y0 = lang ? 3.85 : 0.3;
      if (lang) {
        for (let j = 0; j < n; j++) {
          let m = (j + 0.5) * s - l / 2;
          f.flaeche(
            shopGlasses[j % 4 == 1 ? 5 : j % 3],
            m - s / 2 + 0.2,
            m + s / 2 - 0.2,
            0.35,
            2.9,
            0.04,
            1,
            1,
          );
          add('part', m, 2.95, 0.08, s - 0.3, 0.1, 0.1, 0x7c8587);
          add('part', m, 1.6, 0.08, 0.07, 2.6, 0.08, 0x7c8587);
        }
        for (let j = 0; j <= n; j++)
          add(
            'part',
            Math.max(-l / 2 + 0.2, Math.min(l / 2 - 0.2, j * s - l / 2)),
            1.75,
            0.16,
            0.38,
            3.5,
            0.3,
            0xf3f1ea,
          );
        add('part', 0, 3.3, 0.2, l, 0.55, 0.34, 0xf3f1ea);
        f.flaeche(signMat('WIR', '#f3f1ea', '#2b5b8c'), -3, 3, 3.05, 3.55, 0.39);
        f.flaeche(signMat('Stern Cycling', '#f3f1ea', '#24282a'), 8, 13, 3.05, 3.55, 0.39);
      }
      for (let i = 0; i < k; i++)
        for (let j = 0; j < n; j++) {
          let m = (j + 0.5) * s - l / 2,
            y = y0 + F * (i + 0.5);
          if (lang && (j < 2 || j > n - 3)) {
            add('pane', m, y + 0.05, 0.05, s * 0.72, F * 0.78, 1, 0xffffff);
            add('sash', m, y + 0.05, 0.03, s * 0.72, F * 0.78, 1, 0xffffff);
            add('frameFar', m, y + 0.05, 0.05, s * 0.72, F * 0.78, 1, 0xf3f1ea);
            add('part', m, y - F / 2 + 0.06, 0.6, s + 0.02, 0.16, 1.25, 0xe9e2cf);
            add('part', m, y - F / 2 + 0.56, 1.18, s + 0.02, 0.9, 0.1, 0xf1e8d0);
            if (j == 0 || j == n - 1)
              add('part', m + (j ? 1 : -1) * (s / 2 - 0.04), y - F / 2 + 0.56, 0.6, 0.09, 0.9, 1.2, 0xf1e8d0);
          } else
            for (let q of lang ? [-1, 0, 1] : [0])
              fenster(f, m + q * s * 0.3, y, lang ? s * 0.27 : 1.2, 1.5, {
                stein: 0xe2dccb,
                fluegel: 0xfafaf5,
                rollo: 0.2,
              });
        }
      for (let i = 1; lang && i < k; i++) add('part', 0, y0 + F * i + 0.04, 0.04, l, 0.1, 0.1, 0xded6c2);
      add('part', 0, H - 0.12, 0.3, l + 0.5, 0.22, 0.8, 0x6a5346);
    }
    // Blumenbergplatz 9: blaugraue Platten und Fensterbänder auf der Terrassenmauer
    for (let [x, z, u, v, b, e, , , raised] of waende('308388007')) {
      let f = wandRahmen(x, z, u, v, b, e),
        { l, H, add } = f;
      if (l < 1.6 || H < 2.4) continue;
      let k = Math.max(1, Math.round(H / 3.5)),
        F = H / k,
        n = Math.max(1, Math.round(l / 1.65)),
        s = l / n;
      for (let i = 0; i < k; i++) {
        let y = F * (i + 0.56);
        add('part', 0, y, 0.03, l - 0.3, 1.75, 0.05, 0x39434b);
        for (let j = 0; j < n; j++) {
          let m = (j + 0.5) * s - l / 2;
          add('pane', m, y, 0.07, s - 0.16, 1.6, 1, (j * 7 + i * 3) % 5 ? 0xffffff : 0xc3cbd0);
          add('trim', m + s / 2, y, 0.09, 0.1, 1.75, 0.08, 0xdfe4e6);
        }
        add('part', 0, y - F / 2 + 0.1, 0.05, l, 0.06, 0.05, 0x8796a2);
        for (let j = 0; j < n; j += 2)
          add('trim', j * s - l / 2, y - F * 0.42, 0.05, 0.04, 0.75, 0.04, 0x8796a2);
      }
      add('part', 0, H - 0.1, 0.12, l + 0.1, 0.3, 0.3, 0xdfe4e6);
      if (b < 8 && !raised) {
        add('part', 0, -0.5, 0.3, l, 3.2, 0.5, 0xa8a69d);
        if (l > 11.5 && l < 12.5)
          f.flaeche(signMat('Meeting Point', '#39434b', '#ffffff'), -2, 2, 1.2, 1.7, 0.58);
      }
    }
    // Unterer Graben 1: Gauben mit Spitzhelmen in Kupfergrün, Ecktürmchen gegen den Marktplatz
    for (let [x, z, u, v, b, e, , , raised] of measured.houses
      .filter((h) => h[0] == '396544239')
      .flatMap((h) => h[6])) {
      let f = wandRahmen(x, z, u, v, b, e),
        { l, H, add } = f;
      if (raised || l < 5 || H < 12) continue;
      let n = Math.max(1, Math.round(l / 3.1));
      for (let j = 0; j < n; j++) {
        let m = ((j + 0.5) * l) / n - l / 2;
        add('part', m, H + 1, -0.5, 1.25, 1.7, 1.5, 0xb9b6aa);
        add('pane', m, H + 1, 0.27, 0.72, 1.15, 1, 0xffffff);
        add('sash', m, H + 1, 0.26, 0.72, 1.15, 1, 0xffffff);
        add('hip', m, H + 1.85, -1.1, 1.15, 1.5, 1.25, 0x7aa491);
        add('part', m, H + 3.5, -0.55, 0.06, 0.7, 0.06, 0x7aa491);
      }
      // Rote Backsteinbögen über dem Erdgeschoss
      let g = Math.min(4.3, H * 0.4);
      add('part', 0, g + 0.34, 0.08, l, 0.16, 0.12, 0xa4563c);
      for (let i = 1; i < 4; i++)
        add('part', 0, g + 0.15 + ((H - g - 0.35) / 4) * i - 0.28, 0.05, l, 0.14, 0.08, 0xa4563c);
    }
    for (let [x, z, r] of [
      [-226.1, -182.9, 1.75],
      [-218.2, -183.4, 1.35],
    ]) {
      let L = new Werk(x, 0, z),
        y = 5.6,
        K = 0x6f9f8b;
      L.dreh(
        [
          [0.3, y - 1.4],
          [r * 0.7, y - 0.7],
          [r, y],
          [r, y + 0.3],
        ],
        8,
        0xaeaca2,
        0,
        0,
        0,
        PI / 8,
      ).dreh(
        [
          [r * 0.94, y + 0.2],
          [r * 0.94, 18.1],
          [0, 18.1],
        ],
        8,
        0xc99d63,
        0,
        0,
        0,
        PI / 8,
      );
      for (let i = 0; i < 5; i++)
        L.dreh(
          [
            [r * 1.03, y + 0.1 + i * 3],
            [r * 1.05, y + 0.35 + i * 3],
          ],
          8,
          0xaeaca2,
          0,
          0,
          0,
          PI / 8,
        );
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 8; j++) {
          let a = (j * PI) / 4,
            d = r * 0.9;
          L.put('wuerfel', 0xe4e1d6, sin(a) * d, y + 1.75 + i * 3, cos(a) * d, r * 0.5, 1.9, 0.08, a).put(
            'wuerfel',
            0x3d4c57,
            sin(a) * (d + 0.03),
            y + 1.75 + i * 3,
            cos(a) * (d + 0.03),
            r * 0.38,
            1.65,
            0.08,
            a,
          );
        }
      L.dreh(
        [
          [r * 1.18, 17.9],
          [r * 1.22, 18.2],
          [r * 1.05, 18.45],
          [r * 1.12, 19.1],
          [r * 0.98, 20.1],
          [r * 0.55, 21.1],
          [r * 0.26, 21.9],
          [r * 0.2, 22.5],
          [r * 0.34, 22.8],
          [0.05, 23.3],
        ],
        16,
        K,
      )
        .glied([0, 23.2, 0], [0, 25, 0], 0.05, K, 0.02)
        .put('kugel', 0xd9b04e, 0, 24.2, 0, 0.28);
      L.fertig();
    }
    // Alt St. Gallen: Schriftzug auf weisser Tafel gegen die Strasse
    for (let [x, z, u, v, b, e, , , raised] of waende('311104321')) {
      let f = wandRahmen(x, z, u, v, b, e);
      if (f.l < 6.5 || raised) continue;
      let s = placed(
        tex(512, 64, (g, c) => {
          c(0, 0, 512, 64, '#f0ead8');
          g.strokeStyle = '#7c2f24';
          g.lineWidth = 3;
          g.strokeRect(4, 4, 504, 56);
          g.fillStyle = '#2a211d';
          g.font = 'bold 42px "UnifrakturMaguntia","Old English Text MT","Blackletter",Georgia';
          g.textAlign = 'center';
          g.fillText('Restaurant Alt St. Gallen', 256, 46, 480);
        }),
      );
      let w = Math.min(6.4, f.l - 0.8);
      f.flaeche(s, -w / 2, w / 2, 3.45, 4.15, 0.2);
    }
    // Gartenzaun Rosenbergstrasse 2
    for (let [x, z, u, v] of [[-293.4, -215.2, -288, -219.5]]) {
      let l = hypot(u - x, v - z),
        R = atan2(z - v, u - x),
        y = game.ground((x + u) / 2, (z + v) / 2);
      put('part', (x + u) / 2, y + 0.25, (z + v) / 2, R, l, 0.5, 0.25, 0xa9a497);
      put('part', (x + u) / 2, y + 1.35, (z + v) / 2, R, l, 0.05, 0.05, dunkel);
      for (let i = 0; i <= l / 0.22; i++) {
        let t = (i * 0.22) / l;
        put('trim', x + (u - x) * t, y + 0.95, z + (v - z) * t, R, 0.03, 0.95, 0.03, dunkel);
      }
      for (let t = 0.3; t < l; t += 0.5)
        collisions.push([x + ((u - x) * t) / l, z + ((v - z) * t) / l, 0.25]);
    }
  }
}
