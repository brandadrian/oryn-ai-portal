// SANGAL ONE · Universität auf dem Rosenberg: Terrasse, Park, Treppen, Kunst im Freien, Schilder, Velos, Haltestelle
// Die Häuser selbst stehen in places.js. Vorbild: Fotos des Hochschularchivs und der Kunstführer der HSG, siehe refs.md
// Achsen des Hauptgebäudes: u längs der Südostfront nach Nordosten, v von der Front weg zum Park; Nullpunkt an der Ostecke
import * as T from 'three';
import { game } from '../../core/state.js';
import { PI, atan2, box, cos, grain, hypot, mesh, quad, rand, sin, tex } from '../../core/renderer.js';
import { QUARTER_HOUSES, landmark, nearCrown, paintHooks, stemGeo } from '../district-build.js';
import { placeBuilder, placeMat } from './stadium.js';
import { tileHeight, tileKey } from '../districts.js';
import { dice, put } from '../facades.js';
import { leafMat } from '../trees.js';
import { leafGeo } from '../../core/parts.js';

export const campusAt = (u, v) => [-165.1 + u * 0.635 + v * 0.772, -789.8 - u * 0.772 + v * 0.635];
export function setup() {
  {
    const ROT = atan2(0.772, 0.635),
      KEYS = ['0,-2', '1,-2', '0,-3', '1,-3'],
      BT = 0xd9d5cb,
      GRUEN = 0x00713d;
    // Bekieste Dächer, auf den Luftbildern braun
    for (let [id, c] of [
      ['77480283', 0x7c6f5a],
      ['452838094', 0x78694f],
      ['77480247', 0x7c6f5a],
      ['253800885', 0x7c6a50],
    ])
      Object.assign(QUARTER_HOUSES[id], { roof: c });
    let mt = null;
    function materials() {
      if (mt) return mt;
      const beton = placeMat(
        tex(256, 256, (g, f) => {
          f(0, 0, 256, 256, '#dedcd6');
          for (let y = 0; y < 256; y += 12) {
            let v = (206 + rand() * 26) | 0;
            f(0, y, 256, 12, `rgb(${v},${v},${v - 6})`);
            f(0, y, 256, 1.4, '#96948c70');
          }
          for (let i = 0; i < 12; i++)
            f(rand() * 256, rand() * 256, 3 + rand() * 9, 40 + rand() * 120, '#6f6d6816');
          grain(g, 15);
        }),
      );
      // Alle Schriften auf einem Bild, je Zeile ein Schild
      const rows = [
        ['Universität St.Gallen', '#ffffff', '#00713d'],
        ['SQUARE', '#2c3336', '#f4f6f4'],
        ['Bibliothek', '#ffffff', '#00713d'],
        ['Uni / Gatterstrasse', '#ffffff', '#b5121b'],
        ['HSG', '#ffffff', '#00713d'],
      ];
      const schrift = placeMat(
        tex(1024, 640, (g, f) =>
          rows.forEach(([t, fg, bg], i) => {
            f(0, i * 128, 1024, 128, bg);
            g.fillStyle = fg;
            g.font = 'bold 84px Arial';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(t, 512, i * 128 + 66, 960);
          }),
        ),
        { roughness: 0.6 },
      );
      schrift.map.anisotropy = 8;
      const wasser = new T.MeshStandardMaterial({ color: 0x3f5f63, roughness: 0.12, metalness: 0.35 });
      return (mt = {
        beton,
        schrift,
        wasser,
        bronze: new T.MeshStandardMaterial({ color: 0x9a7a4c, roughness: 0.42, metalness: 0.55 }),
        stein: new T.MeshStandardMaterial({ color: 0x8f8f88, roughness: 0.95, side: T.DoubleSide }),
      });
    }
    // Betonkörper mit Schalungsbild: von u0,v0 bis u1,v1, Höhen absolut
    function block(B, u0, u1, v0, v1, y0, y1, M = mt.beton, c = BT) {
      let P = [
          [u0, v1],
          [u1, v1],
          [u1, v0],
          [u0, v0],
        ].map((p) => campusAt(...p)),
        L = [u1 - u0, v1 - v0, u1 - u0, v1 - v0];
      for (let i = 0; i < 4; i++) {
        let [a, b] = P[i],
          [e, d] = P[(i + 1) % 4],
          l = L[i] / 4;
        B.quad(
          M,
          c,
          [a, y0, b],
          [e, y0, d],
          [e, y1, d],
          [a, y1, b],
          [0, y0 / 4],
          [l, y0 / 4],
          [l, y1 / 4],
          [0, y1 / 4],
        );
      }
      B.quad(
        M,
        c,
        ...P.map(([a, b]) => [a, y1, b]),
        [0, 0],
        [L[0] / 4, 0],
        [L[0] / 4, L[1] / 4],
        [0, L[1] / 4],
      );
    }
    // Zeile n des Schriftbilds auf ein Rechteck
    function schild(B, n, X, Y, Z, rot, w, h, d = 0, part = 0.5) {
      let c = cos(rot),
        s = sin(rot),
        p = (m, y) => [X + m * c + d * s, Y + y, Z - m * s + d * c],
        v1 = 1 - n / 5,
        v0 = 1 - (n + 1) / 5;
      B.quad(
        mt.schrift,
        0xffffff,
        p(-w / 2, -h / 2),
        p(w / 2, -h / 2),
        p(w / 2, h / 2),
        p(-w / 2, h / 2),
        [0.5 - part, v0],
        [0.5 + part, v0],
        [0.5 + part, v1],
        [0.5 - part, v1],
      );
    }
    // Hindernisse: jede Kachel kennt alle, gefragt wird nur nach der eigenen
    const SOLIDS = [],
      wall = (...P) => {
        let r = P.flat(),
          X = P.map((p) => p[0]),
          Z = P.map((p) => p[1]);
        SOLIDS.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), r]);
      };
    const wallUV = (u0, u1, v0, v1) =>
      wall(campusAt(u0, v0), campusAt(u1, v0), campusAt(u1, v1), campusAt(u0, v1));
    // Brüstung am Rand der Terrasse, offen bei der Treppe: [u0,u1,v0,v1]
    const TOP = 70.55,
      RAND = [
        [-29, 3.2, 16.6, 17.1],
        [7.4, 18.4, 16.6, 17.1],
        [18.4, 18.9, 10.4, 17.1],
      ];
    const TROG = [
        [-25, -19, 17.1, 18],
        [-14, -8, 17.1, 18],
        [-3, 2.6, 17.1, 18],
        [8.5, 14, 17.1, 18],
      ],
      TEICH = [0.5, 8.8, -7.4, -0.6];
    for (let r of [...RAND, ...TROG, [TEICH[0] - 0.4, TEICH[1] + 0.4, TEICH[2] - 0.4, TEICH[3] + 0.4]])
      wallUV(...r);
    // Würfel aus Beton zum Sitzen
    const CUBES = [
      [-26, 10.5],
      [-24.2, 13.4],
      [-22.4, 9.2],
      [-20.6, 14.2],
      [-19.4, 11.2],
      [-4.4, 13.6],
      [-2.6, 10.4],
      [-0.6, 14.2],
      [-1.6, 7.6],
      [10.5, 12.6],
      [12.4, 9.4],
      [14.2, 13.2],
    ];
    for (let k of KEYS) landmark(k, (t) => t.solids.push(...SOLIDS));
    // Asphalt zwischen den Häusern, der Park bleibt Wiese
    paintHooks.push((t, g, phase) => {
      if (phase || !['0,-2', '1,-2'].includes(t.key)) return;
      let poly = (P) => {
        g.beginPath();
        for (let [X, Z] of P) g.lineTo(X - t.cx, Z - t.cz);
        g.closePath();
        g.fill();
      };
      g.fillStyle = '#86847f';
      poly([
        [-236, -779],
        [-209, -747],
        [-191, -735.5],
        [-172, -757.5],
        campusAt(-29, 16.8),
        campusAt(18.6, 16.8),
        campusAt(18.6, 8),
        campusAt(8, -10),
        [-214, -789],
      ]);
    });

    // Treppen: echte Stufen auf allen Wegen, die in der Karte Treppen sind
    const inCampus = (X, Z) => X > -255 && X < -60 && Z > -1000 && Z < -690;
    // Jede Kachel zeichnet nur die Teile auf ihrem eigenen Boden, denn die Nachbarkachel ist vielleicht noch nicht geladen
    function stairs(t) {
      let H = (X, Z) => tileHeight(t, X, Z),
        mine = (X, Z) => tileKey(X, Z) == t.key;
      for (let [, kind, , , p] of t.roads)
        if (kind == 'steps')
          for (let i = 2; i < p.length; i += 2) {
            let A = [t.cx + p[i - 2] / 100, t.cz + p[i - 1] / 100],
              C = [t.cx + p[i] / 100, t.cz + p[i + 1] / 100],
              mx = (A[0] + C[0]) / 2,
              mz = (A[1] + C[1]) / 2;
            if (!inCampus(mx, mz)) continue;
            let l = hypot(C[0] - A[0], C[1] - A[1]),
              dx = (C[0] - A[0]) / l,
              dz = (C[1] - A[1]) / l,
              W = hypot(mx + 143, mz + 768) < 22 ? 3.8 : 2,
              n = Math.max(2, Math.round(l / 0.4)),
              s = l / n,
              rot = atan2(dx, dz);
            // Die Stufe liegt knapp über dem Boden, damit man nicht darin versinkt
            for (let k = 0; k < n; k++) {
              let m = (k + 0.5) * s,
                X = A[0] + dx * m,
                Z = A[1] + dz * m;
              if (mine(X, Z))
                put('part', X, H(X, Z) - 0.25, Z, rot, W, 0.6, s + 0.04, k % 2 ? 0xc9c5bb : 0xd6d2c8);
            }
            if (l < 2) continue;
            // Handlauf auf einer Seite
            let side = W / 2 - 0.1,
              px = -dz * side,
              pz = dx * side,
              q = Math.max(1, Math.round(l / 2.4)),
              at = (k) => [A[0] + (dx * l * k) / q + px, A[1] + (dz * l * k) / q + pz];
            for (let k = 0; k <= q; k++) {
              let [X, Z] = at(k);
              if (mine(X, Z)) put('part', X, H(X, Z) + 0.5, Z, rot, 0.05, 1, 0.05, 0x4b5053);
            }
            for (let k = 0; k < q; k++) {
              let a = at(k),
                b = at(k + 1),
                X = (a[0] + b[0]) / 2,
                Z = (a[1] + b[1]) / 2,
                h = H(...b) - H(...a);
              if (mine(X, Z))
                put(
                  'part',
                  X,
                  (H(...a) + H(...b)) / 2 + 1,
                  Z,
                  atan2(-dz, dx),
                  hypot(l / q, h),
                  0.05,
                  0.05,
                  0x4b5053,
                  atan2(h, l / q),
                );
            }
          }
    }
    for (let k of KEYS) landmark(k, stairs);

    // Velo: einmal gebaut, als Instanzen gestellt
    let bikeGeo = null;
    function bike() {
      if (bikeGeo) return bikeGeo;
      let pos = [],
        nor = [],
        col = [],
        O = new T.Object3D(),
        c = new T.Color(),
        add = (g, color) => {
          g = g.toNonIndexed();
          pos.push(...g.attributes.position.array);
          nor.push(...g.attributes.normal.array);
          c.set(color);
          for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
        };
      for (let X of [-0.52, 0.52])
        add(new T.TorusGeometry(0.33, 0.022, 4, 14).translate(X, 0.35, 0), 0x2a2b2c);
      let rod = (a, b, A, B, r, k) => {
        let l = hypot(A - a, B - b);
        O.position.set((a + A) / 2, (b + B) / 2, 0);
        O.rotation.set(0, 0, atan2(B - b, A - a) - PI / 2);
        O.updateMatrix();
        add(new T.CylinderGeometry(r, r, l, 5).applyMatrix4(O.matrix), k);
      };
      for (let r of [
        [-0.52, 0.35, -0.18, 0.78],
        [-0.52, 0.35, -0.05, 0.33],
        [-0.05, 0.33, -0.22, 0.9],
        [-0.05, 0.33, 0.4, 0.8],
        [-0.2, 0.78, 0.38, 0.86],
        [0.52, 0.35, 0.36, 1],
      ])
        rod(...r, 0.02, 0xffffff);
      add(new T.BoxGeometry(0.26, 0.05, 0.13).translate(-0.23, 0.93, 0), 0x202224);
      add(new T.CylinderGeometry(0.014, 0.014, 0.5, 5).rotateX(PI / 2).translate(0.35, 1.02, 0), 0x3a3d40);
      let g = new T.BufferGeometry();
      for (let [k, a] of [
        ['position', pos],
        ['normal', nor],
        ['color', col],
      ])
        g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
      return (bikeGeo = g);
    }
    const bikeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
    // Liste [x,z,Winkel,Farbe] als ein Zeichenaufruf
    function instances(geo, m, list, group, shadow = true) {
      let o = new T.InstancedMesh(geo, m, list.length),
        O = new T.Object3D(),
        c = new T.Color();
      list.forEach(([X, Y, Z, r, sx = 1, sy = 1, sz = 1, color = 0xffffff], i) => {
        O.position.set(X, Y, Z);
        O.rotation.set(...r, 'YXZ');
        O.scale.set(sx, sy, sz);
        O.updateMatrix();
        o.setMatrixAt(i, O.matrix);
        o.setColorAt(i, c.set(color));
      });
      o.computeBoundingSphere();
      o.castShadow = shadow;
      o.receiveShadow = true;
      group.add(o);
      return o;
    }
    function racks(t, group, X, Z, rot, n, full) {
      let list = [],
        r = dice(X * 7),
        dx = cos(rot),
        dz = -sin(rot),
        L = n * 0.62;
      for (let i = 0; i < n; i++) {
        let m = (i + 0.5) * 0.62 - L / 2,
          a = X + dx * m,
          b = Z + dz * m,
          y = game.ground(a, b);
        put('part', a, y + 0.4, b, rot, 0.05, 0.8, 0.05, 0x8b9094);
        put('part', a + sin(rot) * 0.6, y + 0.4, b + cos(rot) * 0.6, rot, 0.05, 0.8, 0.05, 0x8b9094);
        put('part', a + sin(rot) * 0.3, y + 0.8, b + cos(rot) * 0.3, rot, 0.05, 0.05, 0.65, 0x8b9094);
        if (r() < full)
          list.push([
            a + dx * 0.28,
            y,
            b + dz * 0.28,
            [0, rot + PI / 2 + (r() - 0.5) * 0.12, 0.05],
            1,
            1,
            1,
            [0x2f5f8a, 0xb33a2e, 0x3c4043, 0x2f7a4d, 0xe0dccf, 0xd8a22c, 0x7a3550][Math.floor(r() * 7)],
          ]);
      }
      if (list.length) instances(bike(), bikeMat, list, group);
      let c = (cos(rot) * L) / 2,
        s = (-sin(rot) * L) / 2;
      for (let k = -1; k <= 1; k += 0.5) t.trunks.push([X + c * k, Z + s * k, 0.7]);
    }

    // Plastiken von Alicia Penalba: elf flügelartige Betonkörper auf der Wiese
    const wing = new T.SphereGeometry(0.5, 14, 10);
    {
      let p = wing.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let X = p.getX(i),
          Y = p.getY(i),
          Z = p.getZ(i);
        p.setXYZ(i, X * (1.15 - 0.9 * Y) + Y * Y * 0.35, Y, Z * 0.34 + X * X * 1.1 + Y * Y * 0.5);
      }
      wing.computeVertexNormals();
    }
    const WINGS = [
      [-24, 21, 1.9, 2, 0.3, 0.5],
      [-22.4, 22.2, 1.5, 1.7, 1.9, -0.5],
      [-20.6, 20.6, 2.1, 1.5, 3.6, 0.8],
      [-18.2, 24.2, 1.7, 2.3, 0.9, 0.3],
      [-16.6, 23.2, 2, 1.6, 2.6, -0.7],
      [-20.8, 27.4, 1.4, 1.5, 4.4, 0.6],
      [-14.2, 27.6, 1.8, 2, 5.3, 0.4],
      [-12.8, 28.8, 1.3, 1.4, 0.4, -0.6],
      [-16.8, 30.6, 0.6, 2.1, 1.2, 0.1],
      [-22.6, 31, 1.6, 1.3, 2.2, 0.9],
      [-11, 23.4, 1.6, 1.9, 3.9, -0.4],
    ];
    // Schalenbaum von Hans Arp: drei geschnittene Schalen übereinander
    const schale = (a, b, p) =>
      new T.LatheGeometry(
        p.map(([r, y]) => new T.Vector2(r, y)),
        24,
      )
        .rotateZ(a)
        .rotateY(b);
    function kronen(t, group, list, colors) {
      let r = dice(list.length * 91),
        m = instances(
          nearCrown,
          leafMat,
          list.map(([X, Y, Z, w, h]) => [
            X,
            Y,
            Z,
            [0, r() * 7, 0],
            w,
            h,
            w,
            colors[Math.floor(r() * colors.length)],
          ]),
          group,
        );
      m.receiveShadow = false;
    }

    landmark('0,-2', (t, group) => {
      let M = materials(),
        B = placeBuilder(),
        r = dice(4711);
      // Brüstung der Terrasse mit Pflanztrögen; gegen den Park steht sie als Stützmauer im Hang
      for (let q of RAND) {
        let tief = Math.min(
          ...[
            [q[0], q[3] + 1.5],
            [q[1], q[3] + 1.5],
            [(q[0] + q[1]) / 2, q[3] + 1.5],
          ].map((p) => game.ground(...campusAt(...p))),
        );
        block(B, ...q, Math.min(tief, TOP) - 1, TOP + 0.95);
      }
      for (let q of TROG) {
        block(B, ...q, TOP - 3.5, TOP + 0.5);
        for (let u = q[0] + 0.3; u < q[1]; u += 0.45) {
          let [X, Z] = campusAt(u, 17.55);
          put('part', X, TOP + 0.5, Z, ROT, 0.4, 0.06, 0.6, 0x5b4a38);
          for (let k = 0; k < 2; k++)
            box(
              X + (r() - 0.5) * 0.3,
              TOP + 0.62 + r() * 0.2 - game.ground(X, Z),
              Z + (r() - 0.5) * 0.3,
              0.5,
              0.45,
              0.5,
              [0x3f6a2c, 0x4f7d34, 0x6a8f3c, 0xb9566a][Math.floor(r() * 3.4)],
              r() * 6,
              leafGeo,
            );
        }
      }
      for (let [u, v] of CUBES) {
        let [X, Z] = campusAt(u, v),
          y = game.ground(X, Z);
        block(B, u - 0.4, u + 0.4, v - 0.4, v + 0.4, y - 0.1, y + 0.48);
        t.trunks.push([X, Z, 0.45]);
      }
      // Teich in der Nische mit Betonrand, daneben der Schalenbaum auf seinem Sockel
      let [a, b, c, d] = TEICH;
      for (let q of [
        [a - 0.4, b + 0.4, c - 0.4, c],
        [a - 0.4, b + 0.4, d, d + 0.4],
        [a - 0.4, a, c, d],
        [b, b + 0.4, c, d],
      ])
        block(B, ...q, TOP - 0.3, TOP + 0.38);
      {
        let P = [
          [a, d],
          [b, d],
          [b, c],
          [a, c],
        ]
          .map((p) => campusAt(...p))
          .map(([X, Z]) => [X, TOP + 0.22, Z]);
        quad(M.wasser, ...P, 2, 2);
      }
      for (let [u, v, w, h] of [
        [4.6, 1, 0.55, 0.75],
        [3.2, 0.6, 0.5, 0.4],
        [6, 1.5, 0.5, 0.45],
        [2.5, 2, 0.45, 0.45],
      ])
        block(B, u - w, u + w, v - w, v + w, TOP - 0.1, TOP + h);
      {
        let [X, Z] = campusAt(4.6, 1),
          y = TOP + 0.75;
        mesh(
          schale(0.05, 0, [
            [0, 0],
            [0.22, 0],
            [0.34, 0.2],
            [0.42, 0.5],
            [0.4, 0.72],
            [0.3, 0.84],
            [0, 0.84],
          ]),
          M.bronze,
          X,
          y,
          Z,
          group,
        );
        mesh(
          schale(-0.22, 1, [
            [0, 0],
            [0.3, 0],
            [0.44, 0.18],
            [0.46, 0.36],
            [0.36, 0.5],
            [0, 0.52],
          ]),
          M.bronze,
          X,
          y + 0.82,
          Z,
          group,
        );
        mesh(
          schale(0.25, 2, [
            [0, 0],
            [0.24, 0],
            [0.4, 0.24],
            [0.43, 0.52],
            [0.34, 0.68],
            [0, 0.6],
          ]),
          M.bronze,
          X,
          y + 1.26,
          Z,
          group,
        );
        t.trunks.push([X, Z, 0.8]);
      }
      instances(
        wing,
        M.stein,
        WINGS.map(([u, v, w, h, rot, tilt]) => {
          let [X, Z] = campusAt(u, v);
          t.trunks.push([X, Z, 0.75]);
          return [X, game.ground(X, Z) + h * 0.36, Z, [tilt, rot, tilt * 0.6], w, h, 1.5];
        }),
        group,
      );
      // Glaspyramiden auf dem Dach des Hauptgebäudes
      let pyr = new T.ConeGeometry(0.7071, 1, 4, 1).rotateY(PI / 4);
      for (let [X, Z, w] of [
        [-191.3, -790.3, 5],
        [-195.5, -787, 2.3],
        [-187.2, -793.6, 2.3],
        [-188.2, -786.4, 2.3],
        [-194.6, -794.2, 2.3],
        [-184.2, -789.4, 2.3],
        [-191.6, -783, 2.3],
      ]) {
        let g0 = game.ground(X, Z);
        box(X, 87.5 - g0, Z, w + 0.3, 0.7, w + 0.3, 0xd8dbda, ROT);
        box(X, 87.85 + w * 0.25 - g0, Z, w, w * 0.5, w, 0x9fc4cc, ROT, pyr);
      }
      // Wegweiser mit Leuchtfeld auf drei Rohren: Dufourstrasse und Terrasse
      for (let [X, Z, rot, n] of [
        [-231.5, -806.5, -2.4, 0],
        [...campusAt(9.4, 15), ROT + PI, 0],
      ]) {
        let y = game.ground(X, Z),
          C = cos(rot),
          s = -sin(rot);
        for (let m of [-0.62, 0.62])
          put('part', X + C * m, y + 1.9, Z + s * m, rot, 0.12, 3.8, 0.12, 0x7d8387);
        put('part', X, y + 0.9, Z, rot, 0.09, 1.8, 0.09, 0x7d8387);
        put('part', X, y + 2.75, Z, rot, 1.12, 1.7, 0.1, 0xf2f3f0);
        schild(B, 4, X, y + 3.1, Z, rot, 1, 0.55, 0.07, 0.14);
        schild(B, n, X, y + 2.35, Z, rot, 1.02, 0.2, 0.07, 0.48);
        t.trunks.push([X, Z, 0.6]);
      }
      // Schrift auf niedriger Betonmauer an der Dufourstrasse
      {
        let X = -227.2,
          Z = -801.6,
          rot = -2.3,
          y = game.ground(X, Z);
        put('part', X, y + 0.75, Z, rot, 6.2, 1.7, 0.35, 0xd0ccc2);
        schild(B, 0, X, y + 0.95, Z, rot, 5.4, 0.72, 0.2);
        for (let k = -1; k <= 1; k += 0.5)
          t.trunks.push([X + cos(rot) * 2.9 * k, Z - sin(rot) * 2.9 * k, 0.5]);
      }
      racks(t, group, -209.9, -777.5, ROT + PI / 2, 16, 0.75);
      racks(t, group, -201.8, -770.8, ROT + PI / 2, 16, 0.6);
      B.flush(group);
    });

    landmark('1,-2', (t, group) => {
      let M = materials(),
        B = placeBuilder();
      // Mammutbaum vor dem Lehrpavillon
      let X = -131.5,
        Z = -773,
        y = game.ground(X, Z),
        r = dice(1898);
      box(X, 7, Z, 1.7, 14, 1.7, 0x7c4a32, 0, stemGeo);
      t.trunks.push([X, Z, 1.1]);
      kronen(
        t,
        group,
        Array.from({ length: 15 }, (_, i) => {
          let k = i / 14;
          return [X + (r() - 0.5) * 0.8, y + 5 + k * 25, Z + (r() - 0.5) * 0.8, (1 - k) * 4.9 + 0.7, 2.5];
        }),
        [0x3d5c2c, 0x46672f, 0x385527],
      );
      // Zwei rohe Quader am Anfang der grossen Treppe
      for (let m of [-2.9, 2.9]) {
        let [q, w] = [-128.4 + m * 0.64, -752.3 - m * 0.77],
          g = game.ground(q, w);
        put('part', q, g + 0.9, w, ROT, 1.3, 2, 1.7, 0xcfcbc1);
        t.trunks.push([q, w, 0.95]);
      }
      B.flush(group);
    });

    // Blutbuche an der Strasse
    landmark('1,-3', (t, group) => {
      let U = -116,
        V = -843,
        h = game.ground(U, V);
      box(U, 3, V, 1, 7, 1, 0x6d6259, 0, stemGeo);
      t.trunks.push([U, V, 0.6]);
      kronen(
        t,
        group,
        [
          [U, h + 8.5, V, 6.4, 5.4],
          [U + 2, h + 11.5, V - 1, 4.6, 4.2],
          [U - 2.2, h + 6.5, V + 1.6, 4.6, 3.6],
        ],
        [0x6b2f36, 0x74343a, 0x5d2a33],
      );
    });

    // Bibliothek und Square: Schilder, Sitzbänke, Velos
    landmark('0,-3', (t, group) => {
      let M = materials(),
        B = placeBuilder();
      {
        let X = -192.5,
          Z = -866.5,
          rot = -1.9,
          y = game.ground(X, Z),
          C = cos(rot),
          s = -sin(rot);
        for (let m of [-0.62, 0.62])
          put('part', X + C * m, y + 1.9, Z + s * m, rot, 0.12, 3.8, 0.12, 0x7d8387);
        put('part', X, y + 2.75, Z, rot, 1.12, 1.7, 0.1, 0xf2f3f0);
        schild(B, 4, X, y + 3.1, Z, rot, 1, 0.55, 0.07, 0.14);
        schild(B, 2, X, y + 2.35, Z, rot, 1.02, 0.24, 0.07, 0.4);
        t.trunks.push([X, Z, 0.6]);
      }
      // Fahnen
      for (let i = 0; i < 3; i++) {
        let X = -218.5 + i * 2.6,
          Z = -818.2 - i * 3.1,
          y = game.ground(X, Z);
        put('part', X, y + 4.2, Z, -2.4, 0.11, 8.4, 0.11, 0xd5d8d8);
        put(
          'part',
          X + 0.5,
          y + 6.5,
          Z - 0.45,
          -2.4 + PI / 2 + 1.6,
          1.25,
          3,
          0.03,
          i == 1 ? 0xffffff : GRUEN,
        );
        t.trunks.push([X, Z, 0.15]);
      }
      // Haltestelle mit Dach aus Glas
      {
        let X = -225.2,
          Z = -817.2,
          rot = -2.29,
          y = game.ground(X, Z),
          C = cos(rot),
          s = -sin(rot),
          N = sin(rot),
          K = cos(rot),
          P = (m, d) => [X + C * m + N * d, Z + s * m + K * d];
        for (let m of [-2, 0, 2]) {
          let [q, w] = P(m, -0.6);
          put('part', q, y + 1.25, w, rot, 0.08, 2.5, 0.08, 0x474d50);
        }
        put('pane', ...[P(0, -0.62)[0], y + 1.3, P(0, -0.62)[1]], rot, 3.9, 1.9, 1, 0xb9cdd2);
        put('part', P(0, 0.9)[0], y + 2.55, P(0, 0.9)[1], rot, 4.5, 0.1, 1.8, 0x596064);
        put('part', P(0, -0.15)[0], y + 0.48, P(0, -0.15)[1], rot, 2.6, 0.06, 0.4, 0xa9744a);
        put('part', P(0, -0.25)[0], y + 0.24, P(0, -0.25)[1], rot, 2, 0.45, 0.08, 0x474d50);
        let [q, w] = P(3.2, 0.9);
        put('part', q, y + 1.4, w, rot, 0.08, 2.8, 0.08, 0xc9cdcf);
        put('part', q, y + 2.55, w, rot, 1.25, 0.34, 0.06, 0xb5121b);
        schild(B, 3, q, y + 2.55, w, rot, 1.2, 0.3, 0.05);
        schild(B, 3, q, y + 2.55, w, rot + PI, 1.2, 0.3, 0.05);
        put('part', q, y + 1.5, w, rot, 0.45, 0.65, 0.06, 0xf2f2ee);
        for (let m of [-2, -1, 0, 1, 2]) t.trunks.push([...P(m, -0.5), 0.35]);
        t.trunks.push([q, w, 0.15]);
      }
      // Schriftzug auf einer hellen Stele vor dem Square
      {
        let X = -199.6,
          Z = -943.5,
          rot = -1.45,
          y = game.ground(X, Z);
        put('part', X, y + 0.8, Z, rot, 4.4, 1.3, 0.3, 0xf4f6f4);
        schild(B, 1, X, y + 0.85, Z, rot, 4, 0.95, 0.17, 0.42);
        for (let k of [-1, 0, 1]) t.trunks.push([X + cos(rot) * 1.7 * k, Z - sin(rot) * 1.7 * k, 0.6]);
      }
      for (let [X, Z, rot] of [
        [-184, -893, 1.35],
        [-184.8, -899.5, 1.35],
        [-186.5, -914, 1.5],
      ]) {
        let y = game.ground(X, Z);
        put('part', X, y + 0.45, Z, rot, 1.9, 0.07, 0.5, 0xa06a42);
        for (let m of [-0.7, 0.7])
          put('part', X + cos(rot) * m, y + 0.21, Z - sin(rot) * m, rot, 0.12, 0.44, 0.44, 0xc9c5bb);
        t.trunks.push([X, Z, 0.5]);
      }
      racks(t, group, -186.3, -934, 1.5, 14, 0.7);
      B.flush(group);
    });
  }
}
