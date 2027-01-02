// SANGAL ONE · Marktplatz, Bohl, Waaghaus und Karlstor von Hand in der vermessenen Stadt
import { releaseCanvasAfterUpload } from '../../../world/rendering/canvas-memory';
import * as T from 'three';
import { game } from '../../core/state.js';
import {
  PI,
  S,
  atan2,
  cos,
  cube,
  grain,
  grass,
  hypot,
  mat,
  mesh,
  quad,
  sin,
  street,
  tex,
  tri,
} from '../../core/renderer.js';
import {
  dice,
  facade,
  flatColor,
  paneMat,
  placed,
  plasterTex,
  put,
  shopGlass,
  shopGlasses,
  stoneWall,
  whiteWall,
} from '../facades.js';
import { TILE_TINTS, corner, flatRoof, styleOf } from '../measured.js';
import { ball, clock, cone, leafGeo } from '../../core/parts.js';
import { measured } from '../../core/loaded-data.js';
import { HAND, rubble, slateRoof } from './market-houses.js';
import { collisions } from '../trees.js';
import { HOUSES } from './houses.js';
import { cycle, stall, terrasse } from '../street.js';

export let marketFurniture;
export function setup() {
  {
    const cyl = new T.CylinderGeometry(0.5, 0.5, 1, 12),
      thin = new T.CylinderGeometry(0.5, 0.5, 1, 6),
      torus = new T.TorusGeometry(0.4, 0.1, 6, 14),
      G = game.ground;
    const flat = (g) => {
      g = g.toNonIndexed();
      g.computeVertexNormals();
      return g;
    };
    // Pyramidenstumpf mit Grundseite 1 und oberer Seite k
    const stump = (k) =>
      (stump[k] ||= flat(new T.CylinderGeometry(0.7071 * k, 0.7071, 1, 4).rotateY(PI / 4)));
    // Kleinteile in echter Höhe, je Ort und Form zu Instanzen gebündelt
    const lumps = new Map(),
      O = new T.Object3D(),
      V = (...a) => new T.Vector3(...a);
    function keep(site, geo, c) {
      O.updateMatrix();
      if (!lumps.has(site)) lumps.set(site, new Map());
      let s = lumps.get(site);
      if (!s.has(geo)) s.set(geo, []);
      s.get(geo).push([O.matrix.clone(), c]);
    }
    function lump(site, geo, x, y, z, w, h, d, c, rot = 0, tilt = 0, nod = 0) {
      O.position.set(x, y, z);
      O.rotation.set(nod, rot, tilt, 'YXZ');
      O.scale.set(w, h, d);
      keep(site, geo, c);
    }
    function rod(site, a, b, r, c, geo = thin) {
      let p = V(...a),
        q = V(...b),
        d = q.clone().sub(p),
        l = d.length();
      O.position.copy(p.add(q).multiplyScalar(0.5));
      O.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      O.scale.set(r * 2, l, r * 2);
      keep(site, geo, c);
    }
    function flushLumps() {
      for (let s of lumps.values())
        for (let [geo, list] of s) {
          let o = new T.InstancedMesh(geo, flatColor, list.length),
            c = new T.Color();
          list.forEach(([m, k], i) => {
            o.setMatrixAt(i, m);
            o.setColorAt(i, c.set(k));
          });
          o.computeBoundingSphere();
          o.castShadow = o.receiveShadow = true;
          S.add(o);
        }
    }
    // Wandebene: m nach rechts, y über dem Mauerfuss, d nach aussen; stufe [von, bis, vor]: vorspringendes Mittelstück
    function face(x, z, u, v, y0, site, stufe) {
      let l = hypot(u - x, v - z),
        rot = atan2(z - v, u - x),
        pt = (m, y, d = 0) => {
          if (stufe && m >= stufe[0] && m <= stufe[1]) d += stufe[2];
          return [
            (x + u) / 2 + m * cos(rot) + d * sin(rot),
            y0 + y,
            (z + v) / 2 - m * sin(rot) + d * cos(rot),
          ];
        };
      return {
        l,
        rot,
        pt,
        part: (m, y, d, w, h, t, c, tilt, kind = 'part') => put(kind, ...pt(m, y, d), rot, w, h, t, c, tilt),
        lump: (geo, m, y, d, w, h, t, c, tilt, nod) =>
          lump(site, geo, ...pt(m, y, d), w, h, t, c, rot, tilt, nod),
        rod: (a, b, r, c, geo) => rod(site, pt(...a), pt(...b), r, c, geo),
        // Ebene Form direkt in die Sammelgeometrie, spart Zeichenaufrufe
        sheet: (geo, mt, m, y, d) => {
          let p = geo.attributes.position,
            t = geo.attributes.uv,
            ix = geo.index.array;
          for (let i = 0; i < ix.length; i += 3) {
            let k = [ix[i], ix[i + 1], ix[i + 2]];
            tri(
              mt,
              ...k.map((j) => pt(m + p.getX(j), y + p.getY(j), d)),
              k.flatMap((j) => [t.getX(j), t.getY(j)]),
            );
          }
        },
        mesh: (geo, mt, m, y, d) => {
          let o = mesh(geo, mt, ...pt(m, y, d));
          o.rotation.y = rot;
          return o;
        },
        quad: (mt, L, R, b, t, d, w = 1, h = 1) =>
          quad(mt, pt(L, b, d), pt(R, b, d), pt(R, t, d), pt(L, t, d), w, h),
      };
    }
    // Bogen: halbe Breite a, Kämpfer s, Scheitel h (h-s>a gibt einen Spitzbogen)
    function curve(a, s, h, n = 8) {
      let r = h - s,
        R = (a * a + r * r) / (2 * a),
        e = Math.asin(Math.min(1, r / R)),
        p = [];
      for (let i = 0; i <= n; i++) {
        let w = (e * i) / n;
        p.push([-a + R - R * cos(w), s + R * sin(w)]);
      }
      return [
        ...p,
        ...p
          .slice(0, -1)
          .reverse()
          .map(([x, y]) => [-x, y]),
      ];
    }
    const shapeOf = (p) => {
        let s = new T.Shape();
        p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
        return s;
      },
      arches = {};
    function archRing(a, s, h, t, d) {
      return (arches['r' + [a, s, h, t, d]] ||= new T.ExtrudeGeometry(
        shapeOf([
          [-a, 0],
          ...curve(a, s, h),
          [a, 0],
          [a + t, 0],
          ...curve(a + t, s, h + t).reverse(),
          [-a - t, 0],
        ]),
        { depth: d, bevelEnabled: false },
      ));
    }
    function archPane(a, s, h) {
      return (arches['p' + [a, s, h]] ||= (() => {
        let g = new T.ShapeGeometry(shapeOf([[-a, 0], ...curve(a, s, h), [a, 0]])),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / a / 2 + 0.5, p.getY(i) / h);
        return g;
      })());
    }
    let marketClean;
    const glasT = new T.MeshStandardMaterial({
      color: 0xd2e3da,
      transparent: true,
      opacity: 0.5,
      roughness: 0.2,
      side: T.DoubleSide,
      depthWrite: false,
    });
    glasT.userData.placed = true;
    const archGlass = paneMat.clone(),
      gloom = placed(null, 0x3a3632);
    archGlass.userData.placed = true;
    const letters = (text, c, font = 'bold 88px Georgia', w = 512) => {
      let m = placed(
        tex(w, 128, (g) => {
          g.clearRect(0, 0, w, 128);
          g.fillStyle = c;
          g.font = font;
          g.textAlign = 'center';
          g.fillText(text, w / 2, 92, w - 10);
        }),
      );
      m.alphaTest = 0.45;
      return m;
    };
    // Dreiecke der Vermessung entfernen, wo ein gebautes Teil sie ersetzt
    function carve(m, test) {
      let q = game.groups.get(m);
      if (!q) return;
      let [v, t] = q,
        V2 = [],
        U = [];
      for (let i = 0, k = 0; i < v.length; i += 9, k += 6)
        if (!test([0, 3, 6].map((j) => v.slice(i + j, i + j + 3)))) {
          for (let j = 0; j < 9; j++) V2.push(v[i + j]);
          for (let j = 0; j < 6; j++) U.push(t[k + j]);
        }
      q[0] = V2;
      q[1] = U;
    }
    // Fensterpaar mit hölzernen Läden
    function shutters(f, m, y, w, h, c) {
      for (let s of [-1, 1])
        for (let k of ['shutter', 'shutterFar'])
          f.part(m + s * (w * 0.77 + 0.12), y, 0.05, w * 0.5, h * 1.04, 1, c, 0, k);
    }
    function pane(f, m, y, w, h, c, bars = 2, d = 0.03) {
      f.part(m, y, d, w, h, 1, 0xdfe6ea, 0, 'pane');
      for (let [k, e] of [
        ['frame', c],
        ['sash', 0xffffff],
      ])
        f.part(m, y, d - 0.01, w, h, 1, e, 0, k);
      f.part(m, y, d, w, h, 1, c, 0, 'frameFar');
      for (let i = 1; i < bars; i++) f.part(m + (i / bars - 0.5) * w, y, d + 0.03, 0.09, h, 0.08, 0xf2f0ea);
    }
    function archWindow(f, m, y, a, s, h, c, wood) {
      f.sheet(archPane(a, s, h), archGlass, m, y, 0.34);
      f.lump(archRing(a, s, h, 0.16, 0.12), m, y, 0.32, 1, 1, 1, c);
      f.part(m, y - 0.07, 0.4, a * 2 + 0.5, 0.14, 0.3, c);
      for (let i = -1; i < 2; i++)
        f.part(m + i * a * 0.5, y + h * 0.46, 0.37, 0.05, h * 0.88, 0.05, 0xf4f2ec);
      for (let i = 1; i < 5; i++) f.part(m, y + i * h * 0.19, 0.37, a * 1.95, 0.045, 0.05, 0xf4f2ec);
      if (wood)
        for (let e of [-1, 1]) {
          let L = e * (a + 0.2),
            R = e * (a * 1.95 + 0.2),
            q = [
              [L, 0],
              [L, h * 0.98],
              [(L + R) / 2, h * 0.93],
              [R, s * 0.95],
              [R, 0],
            ];
          f.lump(
            (arches['s' + [e, a, s, h]] ||= new T.ExtrudeGeometry(shapeOf(q), {
              depth: 0.07,
              bevelEnabled: false,
            })),
            m,
            y,
            0.32,
            1,
            1,
            1,
            wood,
          );
          for (let k of [0.2, 0.75]) f.part(m + (L + R) / 2, y + h * k, 0.42, a * 0.9, 0.1, 0.05, 0x565b5c);
        }
    }
    function roundDoor(f, m, y, a, s, h, c, t, d) {
      f.sheet(archPane(a, s, h), archGlass, m, y, d);
      f.lump(archRing(a, s, h, t, d ? 0.22 : 0.14), m, y, d ? d + 0.05 : 0.02, 1, 1, 1, c);
      for (let k of [-0.34, 0.34])
        f.part(m + k * a * 2, y + h * 0.45, d + 0.05, 0.1, h * 0.9, 0.08, 0x8f8a80);
      f.part(m, y + s, d + 0.05, a * 2, 0.14, 0.1, 0x8f8a80);
      f.part(m, y + s * 0.5, d + 0.05, 0.08, s, 0.08, 0xb9b4a8);
    }

    // ---- Waaghaus: Treppengiebel, Uhr, Bogentore, Laternentürmchen ----
    {
      const grey = 0x8d8a83,
        wood = 0x74797a,
        dark = 0x45403a;
      // Vereinfachte Turmspitze der Vermessung durch das gebaute Türmchen ersetzen
      for (let m of [whiteWall, ...TILE_TINTS, flatRoof])
        carve(m, (p) => p.every((q) => hypot(q[0] - 40.6, q[2] + 197.7) < 2) && p.some((q) => q[1] > 15));
      const clockFace = placed(
        tex(512, 512, (g, f) => {
          f(0, 0, 512, 512, '#17493c');
          f(20, 20, 472, 472, '#a8302e');
          g.lineWidth = 7;
          g.strokeStyle = '#ecd6b4';
          for (let [X, Y] of [
            [70, 70],
            [442, 70],
            [70, 442],
            [442, 442],
          ])
            for (let i = 0; i < 4; i++) {
              g.beginPath();
              g.arc(X + (i % 2 ? 18 : -18), Y + (i > 1 ? 18 : -18), 15, i, i + 5);
              g.stroke();
            }
          let disc = (r, c) => {
            g.fillStyle = c;
            g.beginPath();
            g.arc(256, 256, r, 0, 7);
            g.fill();
          };
          disc(232, '#d9c58a');
          disc(224, '#163f36');
          disc(150, '#d9c58a');
          disc(144, '#163f36');
          g.fillStyle = '#e6d49a';
          g.font = 'bold 50px Georgia';
          g.textAlign = 'center';
          g.translate(256, 256);
          'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((n) => {
            g.fillText(n, 0, -170, 54);
            g.rotate(PI / 6);
          });
          for (let i = 0; i < 16; i++) {
            g.rotate(PI / 8);
            g.beginPath();
            g.moveTo(-12, -40);
            g.lineTo(0, i % 2 ? -72 : -98);
            g.lineTo(12, -40);
            g.fill();
          }
          for (let [a, l, w] of [
            [0.95, 196, 13],
            [2.45, 140, 18],
          ]) {
            g.save();
            g.rotate(a);
            f(-w / 2, -l, w, l + 46, '#f0dfa6');
            g.restore();
          }
        }),
      );
      function gable(x, z, u, v, y0, back, ground2) {
        let f = face(x, z, u, v, y0, 'waag'),
          l = f.l / 2 + 0.06,
          n = 10,
          up = 0.7,
          w = (l - 0.95) / n,
          e0 = 9.55,
          p = [
            [-l, 0],
            [l, 0],
          ];
        for (let k = 0; k <= n; k++)
          p.push([l - k * w, e0 + k * up], [l - (k < n ? k + 1 : k) * w, e0 + k * up]);
        p.pop();
        let left = p
          .slice(2)
          .map(([a, b]) => [-a, b])
          .reverse();
        let s = shapeOf([...p, ...left]);
        for (let [m, y, a, h, t] of ground2)
          s.holes.push(shapeOf([[m - a, y], ...curve(a, h, t).map(([a, b]) => [m + a, y + b]), [m + a, y]]));
        let g = new T.ExtrudeGeometry(s, { depth: 0.3 + back, bevelEnabled: false }),
          q = g.attributes.uv;
        for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) / 3, q.getY(i) / 3);
        f.mesh(g, whiteWall, 0, 0, -back);
        for (let k = 0; k < n; k++)
          for (let e of [-1, 1])
            f.part(
              e * (l - (k + 0.5) * w + 0.03),
              e0 + k * up + 0.05,
              (0.3 - back) / 2,
              w + 0.14,
              0.1,
              0.46 + back,
              dark,
            );
        f.part(0, e0 + n * up + 0.05, (0.3 - back) / 2, 2.1, 0.12, 0.5 + back, dark);
        return [f, e0 + n * up];
      }
      // Westgiebel am Bohl
      {
        let hole = [
            [-3.85, 0, 1.55, 1.9, 3.45],
            [3.85, 0, 1.75, 1.95, 3.7],
          ],
          [f, top] = gable(24.48, -210.18, 19.99, -195.66, -2.95, 0.45, hole);
        for (let [m, y, a, s, h] of hole) roundDoor(f, m, y, a, s, h, grey, 0.34, 0.03);
        for (let [m, a, s, h] of hole.map((h) => [h[0], h[2], h[3], h[4]]))
          f.lump(archRing(a, s, h, 0.42, 0.1), m, 0, 0.26, 1, 1, 1, grey);
        archWindow(f, 0, 4.75, 0.82, 1.1, 1.95, grey, wood);
        archWindow(f, 0, 8.35, 0.78, 1.05, 1.85, grey, wood);
        let g = (m, y, w, h, b, c) => {
          for (let [k, d] of [
            ['pane', 0.33],
            ['frame', 0.3],
            ['frameFar', 0.33],
            ['sash', 0.33],
          ])
            f.part(m, y, d, w, h, 1, k == 'pane' ? 0xdfe6ea : k == 'sash' ? 0xffffff : grey, 0, k);
          if (b) f.part(m, y, 0.37, 0.12, h, 0.06, 0xf2f0ea);
          if (c)
            for (let e of [-1, 1])
              for (let k of ['shutter', 'shutterFar'])
                f.part(m + e * (w / 2 + 0.42), y, 0.32, 0.7, h * 1.12, 1, wood, 0, k);
        };
        for (let e of [-1, 1]) {
          g(e * 3.85, 5.5, 1.5, 1.35, 1, 1);
          g(e * 3.75, 9, 0.85, 0.9, 0, 0);
        }
        // Uhr, Mondkugel und Bärenaufsatz
        f.part(0, 13.05, 0.36, 2.65, 2.65, 0.14, 0x17493c);
        f.quad(clockFace, -1.28, 1.28, 11.77, 14.33, 0.44);
        f.part(0, 15.35, 0.36, 0.72, 0.72, 0.1, 0x17493c);
        f.lump(ball, 0, 15.35, 0.46, 0.34, 0.34, 0.34, 0xe4b85e);
        let b = 0x4c443b;
        f.lump(cube, 0, top + 0.2, -0.05, 1.5, 0.2, 0.7, b);
        f.lump(cube, 0, top + 0.68, -0.05, 0.95, 0.8, 0.5, b);
        f.lump(cube, 0, top + 0.68, 0.18, 0.55, 0.6, 0.1, 0x2f2a25);
        f.lump(ball, 0, top + 0.62, 0.24, 0.24, 0.46, 0.12, 0x6b6053);
        f.lump(cube, 0, top + 1.14, -0.05, 1.3, 0.13, 0.66, b);
        f.lump(stump(0.05), 0, top + 1.36, -0.05, 1.3, 0.32, 0.66, b);
        for (let e of [-1, 1]) f.lump(ball, e * 0.62, top + 0.44, -0.05, 0.3, 0.5, 0.4, b);
      }
      // Ostgiebel, gleich gebaut
      {
        let hole = [
            [-3.9, 0, 1.5, 1.7, 3.2],
            [3.9, 0, 1.5, 1.7, 3.2],
          ],
          [f] = gable(56.95, -184.47, 58.18, -200.24, -2.2 - 0.75, 0.9, hole);
        for (let [m, y, a, s, h] of hole) {
          roundDoor(f, m, y, a, s, h, grey, 0.3, 0.03);
          f.lump(archRing(a, s, h, 0.36, 0.1), m, 0, 0.26, 1, 1, 1, grey);
        }
        archWindow(f, 0, 5, 0.8, 1.05, 1.85, grey, wood);
        archWindow(f, 0, 8.5, 0.75, 1, 1.75, grey, wood);
        for (let m of [-3.9, 3.9])
          for (let [k, d] of [
            ['pane', 0.33],
            ['frame', 0.3],
            ['frameFar', 0.33],
            ['sash', 0.33],
          ])
            f.part(m, 5.7, d, 1.4, 1.3, 1, k == 'pane' ? 0xdfe6ea : k == 'sash' ? 0xffffff : grey, 0, k);
      }
      // Längsseiten: Fensterreihe mit grauen Läden, Bogentore, Dachgauben
      for (let [x, z, u, v, y, doors] of [
        [19.99, -195.55, 56.93, -184.55, -2.6, [1, 6]],
        [58.17, -200.16, 24.43, -210.2, -2.8, [2, 6]],
      ]) {
        let f = face(x, z, u, v, y, 'waag'),
          n = 9,
          s = (f.l - 2) / n;
        for (let j = 0; j < n; j++) {
          let m = (j + 0.5) * s - f.l / 2 + 1;
          pane(f, m, 6.05, 1.35, 1.35, grey);
          shutters(f, m, 6.05, 1.25, 1.35, wood);
        }
        for (let j of doors) {
          let m = (j + 0.05) * s - f.l / 2 + 1;
          f.part(m, 1.7, -0.1, 2.3, 3.4, 0.2, 0xf4f0e6);
          roundDoor(f, m, 0, 1.1, 1.85, 2.95, grey, 0.34, 0.05);
        }
        f.part(0, 8.2, 0.12, f.l - 0.6, 0.28, 0.34, 0x6b5b4a);
        f.part(0, 0.18, 0.06, f.l, 0.4, 0.12, 0xa9a59b);
        for (let [k, c, y2] of [
          [6, 0.5, 9.9],
          [3, 1, 12.6],
        ])
          for (let i = 0; i < k; i++) {
            let m = ((i + c * 0.5 + 0.25) * f.l) / k - f.l / 2;
            if (c == 1 && i == 1) m += 3;
            let d = -(y2 - 8.4) / 1.02;
            f.part(m, y2, d - 0.1, 1.15, 1, 1.5, 0x6a4b3c);
            f.part(m, y2 + 0.02, d + 0.66, 0.72, 0.68, 1, 0xdfe6ea, 0, 'pane');
            f.part(m, y2 + 0.02, d + 0.64, 0.72, 0.68, 1, 0xe9e4d8, 0, 'frameFar');
            f.part(m, y2 + 0.68, d - 0.25, 1.5, 0.1, 2.1, 0x8d4a35);
            f.part(m, y2 + 0.6, d + 0.78, 1.5, 0.1, 0.14, 0x5a4034);
          }
      }
      // Dachreiter: achteckige Laterne mit Kupferzwiebel, Kugel und Fahne
      {
        let X = 40.6,
          Z = -197.7,
          R = -0.29,
          cu = 0x6fa890,
          st = 0xc9c0ab,
          L = (g, y, w, h, c) => lump('waag', g, X, y, Z, w, h, w, c, R),
          oct = new T.CylinderGeometry(0.5, 0.5, 1, 8),
          skirt = new T.CylinderGeometry(0.42, 0.5, 1, 8);
        L(skirt, 13.25, 3, 1.3, 0x4f4a45);
        L(oct, 13.98, 2.7, 0.18, st);
        for (let i = 0; i < 8; i++) {
          let a = R + (i * PI) / 4 + PI / 8,
            x = X + 1.06 * sin(a),
            z = Z + 1.06 * cos(a);
          lump('waag', cyl, x, 15, z, 0.24, 1.9, 0.24, st);
          lump('waag', cube, x, 14.28, z, 0.34, 0.4, 0.34, st, a);
          lump(
            'waag',
            cube,
            X + 1.02 * sin(a + PI / 8),
            14.3,
            Z + 1.02 * cos(a + PI / 8),
            0.72,
            0.34,
            0.1,
            st,
            a + PI / 8,
          );
          lump(
            'waag',
            cube,
            X + 1.02 * sin(a + PI / 8),
            15.72,
            Z + 1.02 * cos(a + PI / 8),
            0.72,
            0.3,
            0.14,
            st,
            a + PI / 8,
          );
        }
        L(oct, 16, 2.75, 0.22, st);
        L(ball, 15.2, 0.6, 0.7, 0x6b5a35);
        let on = new T.LatheGeometry(
            [
              [1.5, 0],
              [1.42, 0.12],
              [0.86, 0.42],
              [0.84, 0.55],
              [1.1, 0.8],
              [1.2, 1.12],
              [1.08, 1.45],
              [0.72, 1.78],
              [0.4, 2.05],
              [0.24, 2.4],
              [0.3, 2.62],
              [0.16, 2.85],
              [0.1, 3.6],
              [0.03, 4.3],
            ].map((p) => V(...p)),
            16,
          ),
          o = mesh(on, placed(plasterTex(16), cu), X, 16.1, Z);
        o.rotation.y = R;
        L(ball, 20.3, 0.26, 0.26, 0xe4b85e);
        rod('waag', [X, 20.3, Z], [X, 21.6, Z], 0.025, 0xd9b25a);
        lump('waag', cube, X + 0.3 * cos(R), 21.3, Z - 0.3 * sin(R), 0.6, 0.3, 0.03, 0xd9b25a, R);
      }
    }

    // ---- Karlstor: Bruchstein, Spitzbogen, Relief, Treppe zur Moosbruggstrasse ----
    {
      const light = 0xd8d2bf,
        lat = 0x23282b;
      let slot = (f, m, y, w, h, b) => {
        f.part(m, y, 0.06, w + b * 2, h + b * 2, 0.14, light);
        f.part(m, y, 0.135, w, h, 1, 0x6c757b, 0, 'pane');
        for (let i = 1; i < 5; i++) f.part(m + (i / 5 - 0.5) * w, y, 0.15, 0.04, h, 0.03, lat, 0, 'trim');
        for (let i = 1; i < (h > 0.8 ? 4 : 2); i++)
          f.part(m, y + (i / (h > 0.8 ? 4 : 2) - 0.5) * h, 0.15, w, 0.04, 0.03, lat, 0, 'trim');
      };
      // Innere Seite zum Klosterhof
      {
        let f = face(143.82, 94.28, 136.92, 105.95, 2.1, 'karl');
        for (let y of [11.2, 8.1]) for (let m of [-4.9, -1.3, 2.1, 5.2]) slot(f, m, y, 1.15, 1.25, 0.3);
        for (let m of [-3.1, 0.55, 3.7]) slot(f, m, 5.45, 1.15, 1.25, 0.3);
        for (let m of [-4, 4.4]) slot(f, m, 0.95, 1, 0.35, 0.28);
        f.lump(archRing(1.68, 2.5, 4.15, 0.5, 0.16), 0.08, 0, 0.02, 1, 1, 1, 0xb9b9a8);
        f.part(0, 12.75, 0.16, f.l, 0.42, 0.4, 0xcbc4ae);
        for (let y = 0.3; y < 12.4; y += 0.62)
          for (let e of [-1, 1])
            f.part(
              e * (f.l / 2 - ((y / 0.62) & 1 ? 0.3 : 0.42)),
              y,
              0.03,
              (y / 0.62) & 1 ? 0.6 : 0.84,
              0.56,
              0.1,
              0xa6a294,
              0,
              'trim',
            );
      }
      // Äussere Seite zur Moosbruggstrasse
      {
        let f = face(148.77, 113.35, 155.95, 101.57, 0, 'karl'),
          m0 = -0.15,
          s = 0xcfc8ad,
          s2 = 0xb5af96;
        for (let m of [-4.2, 3.9]) {
          slot(f, m, 13.6, 1.15, 0.36, 0.42);
          slot(f, m, 11.3, 1.15, 0.36, 0.42);
        }
        for (let m of [-4.6, -1.75, 1.25, 4.1]) slot(f, m, 8.75, 1.15, 0.36, 0.42);
        slot(f, 4.3, 3.4, 1.15, 0.4, 0.42);
        f.lump(archRing(1.68, 4.5, 6.25, 0.62, 0.2), 0.02, -0.5, 0.02, 1, 1, 1, 0xa9ac9c);
        for (let i = -5; i < 6; i++) {
          let w = i * 0.27,
            r = 2.4;
          f.part(
            0.02 + r * sin(w),
            4.1 + r * cos(w) * 1.05,
            0.06,
            0.5,
            0.5,
            0.12,
            i % 2 ? 0xb4b7a8 : 0x9a9d8e,
            -w,
            'trim',
          );
        }
        f.part(0, 14.45, 0.16, f.l, 0.5, 0.44, 0xcfc59f);
        for (let y = 0.4; y < 14.1; y += 0.66)
          for (let e of [-1, 1])
            f.part(
              e * (f.l / 2 - ((y / 0.66) & 1 ? 0.34 : 0.5)),
              y,
              0.03,
              (y / 0.66) & 1 ? 0.68 : 1,
              0.6,
              0.1,
              0xa6a294,
              0,
              'trim',
            );
        for (let m of [-4.7, 4.1]) {
          f.lump(torus, m, 6.3, 0.1, 0.95, 0.95, 0.9, light);
          f.lump(ball, m, 6.3, 0.08, 0.5, 0.55, 0.3, s2);
        }
        // Relief von 1570: Kreuzigung, Wappen zwischen zwei Heiligen, Löwenköpfe
        let P = (x, y, d, w, h, t, c = s) => f.lump(cube, m0 + x, y, d, w, h, t, c),
          B = (x, y, w, h, t = 0.3, c = s, d = 0.18) => f.lump(ball, m0 + x, y, d, w, h, t, c);
        P(0, 11.72, 0.1, 3.85, 2, 0.2, s2);
        P(0, 13.55, 0.08, 3.9, 1.9, 0.16, s2);
        P(0, 10.12, 0.08, 3.8, 0.62, 0.16, s2);
        P(0, 10.68, 0.3, 4.3, 0.16, 0.6);
        P(0, 10.5, 0.22, 4, 0.24, 0.44);
        P(0, 12.7, 0.26, 4, 0.18, 0.52);
        P(0, 12.52, 0.2, 3.8, 0.2, 0.4);
        for (let x of [-1.78, -0.82, 0.78, 1.75]) {
          f.lump(cyl, m0 + x, 11.6, 0.3, 0.2, 1.5, 0.2, s);
          P(x, 10.84, 0.3, 0.3, 0.16, 0.3);
          P(x, 12.38, 0.3, 0.3, 0.16, 0.3);
        }
        for (let e of [-1, 1]) {
          P(e * 1.96, 13.6, 0.22, 0.2, 1.15, 0.44);
          P(e * 1.55, 14.1, 0.22, 0.95, 0.2, 0.44);
          P(e * 1.13, 14.3, 0.22, 0.22, 0.55, 0.44);
          B(e * 1.32, 13.3, 0.78, 0.72, 0.24);
          B(e * 1.32, 13.8, 0.3, 0.3, 0.24);
          // Gallus und Otmar in ihren Nischen
          B(e * 1.28, 12.1, 0.72, 0.5, 0.14, s2);
          f.lump(cone, m0 + e * 1.28, 11.4, 0.26, 0.62, 1.25, 0.42, s);
          B(e * 1.28, 11.72, 0.56, 0.6, 0.36);
          B(e * 1.28, 12.12, 0.24, 0.3, 0.26, s, 0.3);
          f.lump(torus, m0 + e * 0.55, 11.3, 0.24, 0.5, 0.55, 0.8, s);
          f.lump(torus, m0 + e * 0.5, 11.95, 0.24, 0.42, 0.42, 0.8, s);
          // Maria und Johannes
          f.lump(cone, m0 + e * 0.58, 13.25, 0.24, 0.5, 1, 0.36, s);
          B(e * 0.58, 13.55, 0.4, 0.5, 0.3);
          B(e * 0.58, 13.86, 0.2, 0.24, 0.22, s, 0.28);
          f.lump(torus, m0 + e * 1.55, 10.1, 0.16, 0.5, 0.5, 1, s);
          f.lump(torus, m0 + e * 1.05, 10.05, 0.16, 0.44, 0.4, 1, s);
          B(e * 0.34, 10.1, 0.52, 0.52, 0.34);
          B(e * 0.34, 10.1, 0.3, 0.34, 0.44, s2, 0.24);
        }
        B(0, 11.35, 0.8, 0.95, 0.3);
        B(0, 11.35, 0.56, 0.72, 0.36, s2);
        B(0, 12, 0.42, 0.5, 0.34);
        P(0, 14.16, 0.22, 1.5, 0.1, 0.1, s2);
        P(0, 13.7, 0.2, 0.12, 1.5, 0.1, s2);
        f.rod([m0 - 0.66, 14.24, 0.3], [m0, 14.02, 0.34], 0.055, s);
        f.rod([m0 + 0.66, 14.24, 0.3], [m0, 14.02, 0.34], 0.055, s);
        B(0, 13.78, 0.3, 0.62, 0.22, s, 0.32);
        f.rod([m0, 13.5, 0.34], [m0, 12.95, 0.34], 0.085, s);
        B(0, 14.2, 0.2, 0.24, 0.22, s, 0.36);
        f.lump(cone, m0, 9.65, 0.16, 0.6, 0.5, 0.3, s, PI);
      }
      // Gewölbe und Boden des Durchgangs, Weg frei machen
      {
        let A = [140.35, 100.17],
          E = [152.36, 107.4],
          l = hypot(E[0] - A[0], E[1] - A[1]),
          dx = (E[0] - A[0]) / l,
          dz = (E[1] - A[1]) / l,
          { foot, area } = measured;
        for (let s = -1.2; s < l + 1; s += 0.1)
          for (let q = -1.3; q < 1.31; q += 0.1) {
            let i = Math.floor((A[0] + dx * s - dz * q - area[0]) * 4),
              j = Math.floor((A[1] + dz * s + dx * q - area[2]) * 4);
            foot.grid[j * foot.w + i] = 0;
          }
        // Gewölbe statt der flachen Decke
        for (let m of [flatRoof, rubble, slateRoof])
          carve(m, (p) =>
            p.every(([X, Y, Z]) => {
              let s = (X - A[0]) * dx + (Z - A[1]) * dz,
                q = (Z - A[1]) * dx - (X - A[0]) * dz;
              return Y > 4.1 && Y < 4.3 && s > -1 && s < l + 1 && Math.abs(q) < 2.2;
            }),
          );
        {
          let c = curve(1.74, 4.16, 6.3, 7),
            p = (s, [q, y]) => [A[0] + dx * s - dz * q, y, A[1] + dz * s + dx * q];
          for (let i = 1; i < c.length; i++)
            for (let k = 0; k < 4; k++)
              quad(
                stoneWall,
                p((k * l) / 4, c[i - 1]),
                p(((k + 1) * l) / 4, c[i - 1]),
                p(((k + 1) * l) / 4, c[i]),
                p((k * l) / 4, c[i]),
                1.2,
                0.2,
              );
        }
        // Stufen hinab zur Strasse, seitlich Mauern mit Hecke
        let R = atan2(-dz, dx),
          at = (s, q) => [E[0] + dx * s - dz * q, E[1] + dz * s + dx * q];
        for (let i = 0; i < 27; i++) {
          let s = 1 + i * 0.55,
            [x, z] = at(s, 0),
            [u, v] = at(s - 0.27, 0);
          put(
            'part',
            x,
            Math.max(G(u, v), G(x, z)) - 0.08,
            z,
            R,
            0.6,
            0.34,
            3.5,
            i % 2 ? 0xa9a69c : 0x9d9a91,
          );
        }
        for (let e of [-1, 1])
          for (let i = 0; i < 7; i++) {
            let [x, z] = at(1.9 + i * 2.1, e * 2.05),
              y = G(x, z);
            put('part', x, y + 0.15, z, R, 2.16, 1.5, 0.3, 0xbdb9ae);
            let [u, v] = at(1.9 + i * 2.1, e * 2.7);
            put('part', u, y + 0.5, v, R, 2.16, 1.2, 0.8, 0x3c662c);
            for (let k = 0; k < 7; k++)
              lump(
                'karl',
                leafGeo,
                u + (k - 3) * 0.31 * dx - dz * 0.25 * ((k % 3) - 1),
                y + 1.02 + 0.06 * (k % 2),
                v + (k - 3) * 0.31 * dz + dx * 0.25 * ((k % 3) - 1),
                0.62,
                0.42,
                0.62,
                [0x3f6b2e, 0x4d7a35, 0x35592a][(i + k) % 3],
                k,
              );
            if (x < 159) collisions.push([x, z, 0.5], [...at(0.9 + i * 2.1, e * 2.05), 0.5]);
          }
        for (let e of [-1, 1]) {
          let p = (s, q) => {
            let [X, Z] = at(s, e * q);
            return [X, 0.1, Z];
          };
          quad(grass, p(0.4, 3), p(15.5, 3), p(13.5, e < 0 ? 11 : 10), p(0.4, e < 0 ? 11 : 6), 4, 2);
        }
        for (let e of [-1, 1])
          rod(
            'karl',
            ((p) => [p[0], G(...p) + 1.05, p[1]])(at(1, e * 1.75)),
            ((p) => [p[0], G(...p) + 1.05, p[1]])(at(15, e * 1.75)),
            0.025,
            0x3a3f42,
          );
      }
    }

    // ---- Bank am Marktplatz: Sandstein, Pfeilerhalle, flacher Dachüberstand ----
    for (let [x, z, u, v, n, piers, text] of [
      [-83.6, -161.71, -106.36, -148.75, 12, 5, 1],
      [-75.22, -146.93, -83.6, -161.72, 8, 4, 0],
    ]) {
      let f = face(x, z, u, v, -1.9, 'bank'),
        c = 0xd6c6a4,
        c2 = 0xc9b288,
        l = f.l;
      for (let i = 0; i < 3; i++) {
        let y = [8.3, 11.4, 14.7][i];
        for (let j = 0; j < n; j++) {
          let m = ((j - (n - 1) / 2) * (l - 2.4)) / n;
          f.part(m, y, 0.03, 1.15, 2, 1, 0xe8e6de, 0, j % 3 ? 'curtain' : 'pane');
          f.part(m, y, 0.02, 1.15, 2, 1, c2, 0, 'frameFar');
          f.part(m, y, 0.06, 1.15, 0.07, 0.05, 0x6b4a3a);
          for (let e of [-1, 1]) f.part(m + e * 0.58, y, 0.06, 0.08, 2, 0.08, 0x6b4a3a);
        }
        f.part(0, y - 1.1, 0.08, l - 2, 0.14, 0.18, c);
      }
      f.part(0, 20.25, 0.5, l + 1.6, 0.24, 2, 0x8a7a62);
      f.part(0, 20.43, 0.5, l + 1.8, 0.1, 2.2, 0x4d4740);
      for (let j = 0; j < n; j++) f.part(((j + 0.5) * l) / n - l / 2, 20, 0.5, 0.16, 0.28, 1.1, c2);
      for (let j = 0; j <= piers; j++) {
        let m = (j * (l - 0.9)) / piers - (l - 0.9) / 2;
        f.part(m, 2.7, 0.95, 0.9, 5.4, 0.8, c);
        let [X, , Z] = f.pt(m, 0, 0.95);
        collisions.push([X, Z, 0.5]);
      }
      f.part(0, 6.05, 0.7, l + 0.9, 1.5, 1.5, c);
      f.part(0, 6.86, 0.7, l + 1, 0.12, 1.62, 0xb9a884);
      f.part(0, 2.7, 0.04, l, 5.4, 0.08, 0xb9a57c);
      for (let j = 0; j < piers; j++) {
        let m = ((j + 0.5) * (l - 0.9)) / piers - (l - 0.9) / 2;
        for (let e of [-1, 1]) {
          f.part(m + e * 1.05, 2.45, 0.1, 1.5, 3.5, 0.06, 0x7a4a2c);
          f.quad(shopGlass, m + e * 1.05 - 0.65, m + e * 1.05 + 0.65, 0.85, 4.1, 0.15, 0.5, 1);
        }
      }
      f.quad(letters('acrevis Bank', '#c2322e', 'bold 84px Arial'), -2.6, 2.6, 5.45, 6.75, 1.47);
      f.quad(
        letters('ST. GALLISCHE   CREDITANSTALT', '#8c7650', 'bold 54px Georgia', 1024),
        -Math.min(7, l * 0.4),
        Math.min(7, l * 0.4),
        16.9,
        18.65,
        0.05,
      );
      f.lump(cyl, 0, 17.75, 0.06, 1.5, 0.14, 1.5, 0xc4ad82, 0, PI / 2);
    }

    {
      let f = face(-98.12, -134.12, -75.22, -146.93, -2, 'bank'),
        n = 11;
      for (let y of [2.4, 5, 8.3, 11.4, 14.7])
        for (let j = 0; j < n; j++) {
          let m = ((j - (n - 1) / 2) * (f.l - 2)) / n;
          f.part(m, y, 0.15, 1.15, y < 6 ? 1.7 : 2, 1, 0xe8e6de, 0, j % 3 ? 'curtain' : 'pane');
          f.part(m, y, 0.14, 1.15, y < 6 ? 1.7 : 2, 1, 0xc9b288, 0, 'frameFar');
          f.part(m, y, 0.18, 1.15, 0.07, 0.05, 0x6b4a3a);
          for (let e of [-1, 1]) f.part(m + e * 0.58, y, 0.18, 0.08, y < 6 ? 1.7 : 2, 0.08, 0x6b4a3a);
        }
      f.part(0, 20.25, 0.5, f.l + 1.6, 0.24, 2, 0x8a7a62);
      f.part(0, 20.43, 0.5, f.l + 1.8, 0.1, 2.2, 0x4d4740);
      f.part(0, 6.6, 0.12, f.l, 0.3, 0.24, 0xd6c6a4);
      f.part(0, 0.3, 0.1, f.l, 0.7, 0.2, 0xa99c84);
    }
    // ---- Haus am Bohl 17: Mansarddach, Dreieckgiebel, graue Läden ----
    {
      let f = face(51.07, -229.73, 54.37, -209.19, -2.5, 'bohl17'),
        l = f.l,
        st = 0xb5a992,
        sh = 0x565656,
        s = (l - 1.6) / 7;
      f.part(0, 1.95, 0.05, l, 3.9, 0.1, 0xc3b6a2);
      for (let i = 1; i < 6; i++) f.part(0, i * 0.64, 0.11, l, 0.05, 0.02, 0xa69a87, 0, 'trim');
      f.part(0, 3.95, 0.12, l + 0.1, 0.22, 0.26, st);
      for (let j = 0; j < 7; j++) {
        let m = (j - 3) * s;
        for (let y of [5.55, 8.45]) {
          pane(f, m, y, 1.05, 1.6, st);
          shutters(f, m, y, 1.2, 1.6, sh);
          f.part(m, y + 1, 0.14, 1.5, 0.1, 0.3, st);
        }
        f.part(m, 4.72, 0.26, 1, 0.16, 0.22, 0x7a4a34);
        for (let k = -2; k < 3; k++)
          f.lump(leafGeo, m + k * 0.2, 4.88, 0.3, 0.26, 0.26, 0.26, k % 2 ? 0xc8402f : 0x4d7a35);
        if (j == 3) {
          f.part(m, 1.35, 0.12, 1.5, 2.7, 0.1, 0x2f2620);
          f.part(m, 3.15, 0.5, 2.6, 0.14, 1, st);
          for (let k = -6; k < 7; k++) f.part(m + k * 0.2, 3.68, 0.96, 0.03, 0.9, 0.03, 0xe9e4d4, 0, 'trim');
          f.part(m, 4.12, 0.96, 2.6, 0.05, 0.05, 0xe9e4d4);
        } else if (j < 6) {
          pane(f, m, 1.85, 1, 1.45, st, 2, 0.13);
          for (let k = -2; k < 3; k++) f.part(m + k * 0.18, 1.85, 0.2, 0.03, 1.4, 0.03, 0x2a2c2e, 0, 'trim');
        } else
          (f.sheet(archPane(1.25, 1.3, 2.5), gloom, m, 0.02, 0.13),
            f.lump(archRing(1.25, 1.3, 2.5, 0.28, 0.14), m, 0, 0.06, 1, 1, 1, st));
      }
      // Mansardgeschoss mit Ziegeln, Gauben und Giebelfeld
      let tile = TILE_TINTS[1];
      quad(
        tile,
        f.pt(-l / 2, 10.15, 0.3),
        f.pt(l / 2, 10.15, 0.3),
        f.pt(l / 2 - 0.2, 12.75, 0.02),
        f.pt(-l / 2 + 0.2, 12.75, 0.02),
        l / 2.2,
        1.3,
      );
      f.part(0, 10, 0.2, l + 0.5, 0.3, 0.6, st);
      f.part(0, 12.78, 0.16, l + 0.3, 0.16, 0.5, 0x6a6258);
      for (let j of [-3, -2, 2, 3]) {
        let m = j * s;
        f.part(m, 11.35, 0.2, 1.3, 1.9, 0.5, 0x6a5548);
        pane(f, m, 11.3, 0.8, 1.35, 0xd9d2c2, 1);
        f.part(m, 11.3, 0.46, 0.84, 1.4, 0.02, 0xd9d2c2);
        f.part(m, 11.3, 0.48, 0.7, 1.25, 1, 0xdfe6ea, 0, 'pane');
        f.part(m, 11.3, 0.49, 0.7, 1.25, 1, 0xffffff, 0, 'sash');
      }
      f.part(0, 11.4, 0.25, 3 * s + 0.5, 2.5, 0.5, 0xf1ebdc);
      for (let j of [-1, 0, 1]) {
        let m = j * s;
        for (let [k, c] of [
          ['pane', 0xdfe6ea],
          ['frame', st],
          ['frameFar', st],
          ['sash', 0xffffff],
        ])
          f.part(m, 11.35, k == 'pane' || k == 'frameFar' ? 0.53 : 0.5, 1, 1.55, 1, c, 0, k);
        for (let e of [-1, 1])
          for (let k of ['shutter', 'shutterFar']) f.part(m + e * 0.84, 11.35, 0.52, 0.5, 1.6, 1, sh, 0, k);
      }
      let w = 1.5 * s + 0.55,
        t = (a, b) =>
          tri(
            HAND['309961305'].wall,
            f.pt(-w, 12.8, a),
            f.pt(w, 12.8, a),
            f.pt(0, 14.75, a),
            [0, 0, 3, 0, 1.5, 1],
          );
      t(0.45);
      f.part(0, 12.78, 0.4, w * 2 + 0.3, 0.2, 0.5, st);
      for (let e of [-1, 1]) {
        f.part((e * w) / 2, 13.85, 0.42, hypot(w, 1.95) + 0.2, 0.18, 0.4, st, -e * atan2(1.95, w));
        let a = f.pt(0, 14.75, 0.4),
          b = f.pt(e * w, 12.85, 0.4),
          c = f.pt(0, 14.75, -4.5);
        quad(tile, b, a, c, f.pt(e * w, 12.85, -1.2), 2, 2);
      }
      f.lump(ball, 0, 13.5, 0.48, 0.6, 0.72, 0.1, 0x4d5a62);
      f.quad(letters('Vontobel', '#3a4046', 'bold 80px Arial'), -1.9, 1.9, 6.55, 7.5, 0.06);
      // Schmalseite am Platz und Rückseite zum Brühltor
      for (let [x, z, u, v, n] of [
        [54.37, -209.18, 65.67, -210.69, 4],
        [65.7, -210.69, 64.5, -218.8, 3],
      ]) {
        let f = face(x, z, u, v, -2.4, 'bohl17'),
          s = (f.l - 1) / n;
        f.part(0, 1.95, 0.05, f.l, 3.9, 0.1, 0xc3b6a2);
        f.part(0, 3.95, 0.12, f.l, 0.22, 0.26, st);
        f.part(0, 10, 0.2, f.l + 0.3, 0.3, 0.5, st);
        quad(
          tile,
          f.pt(-f.l / 2, 10.15, 0.3),
          f.pt(f.l / 2, 10.15, 0.3),
          f.pt(f.l / 2, 12.5, 0.03),
          f.pt(-f.l / 2, 12.5, 0.03),
          f.l / 2.2,
          1.3,
        );
        for (let j = 0; j < n; j++) {
          let m = (j - (n - 1) / 2) * s;
          for (let y of [5.55, 8.45]) {
            pane(f, m, y, 1.05, 1.6, st);
            shutters(f, m, y, 1.2, 1.6, sh);
          }
          pane(f, m, 1.85, 1, 1.45, st, 2, 0.13);
        }
      }
    }

    // ---- Hecht: runder Eckturm mit Kuppel, grauer Vorbau ----
    {
      let X = -56.45,
        Z = -226.75,
        R = 2,
        b = -2.95,
        w = HOUSES['311107335'].wall;
      for (let i = 0; i < 5; i++)
        for (let a of [-1.5, -0.75, 0, 0.55]) {
          let y = i < 4 ? b + 4.45 + 2.99 * (i + 0.5) : 14.95;
          for (let k of ['pane', 'frame', 'frameFar', 'sash'])
            put(
              k,
              X + (R + 0.03) * sin(a),
              y,
              Z + (R + 0.03) * cos(a),
              a,
              0.85,
              i < 4 ? 1.75 : 1.5,
              1,
              k == 'frame' || k == 'frameFar' ? 0xc9c3b4 : k == 'pane' ? 0xdfe6ea : 0xffffff,
            );
        }
      for (let a of [-1.5, -0.75, 0, 0.55])
        (put('pane', X + (R + 0.05) * sin(a), b + 2.1, Z + (R + 0.05) * cos(a), a, 1.15, 2.5, 1, 0xe8dcc4),
          put(
            'frameFar',
            X + (R + 0.05) * sin(a),
            b + 2.1,
            Z + (R + 0.05) * cos(a),
            a,
            1.15,
            2.5,
            1,
            0x54595c,
          ));
      for (let [y, r, h, c] of [
        [16.25, R + 0.25, 0.24, 0x55575a],
        [13.55, R + 0.16, 0.22, 0xc9c3b4],
        [1.5, R + 0.14, 0.24, 0xc9c3b4],
      ])
        lump('hecht', cyl, X, y, Z, r * 2, h, r * 2, c);
      let o = mesh(
        new T.LatheGeometry(
          [
            [R + 0.2, 0],
            [R + 0.1, 0.5],
            [R - 0.3, 1.25],
            [R - 1, 1.85],
            [0.35, 2.15],
            [0.12, 2.3],
            [0.1, 2.9],
            [0.01, 3],
          ].map((p) => V(...p)),
          20,
        ),
        mat(null, 0x4a4e52),
        X,
        16.3,
        Z,
      );
    }
    // Gemalter Hotelschriftzug auf dem Giebel über dem Marktplatz
    {
      let f = face(-135.02, -187.7, -139.9, -195.2, -0.8, 'markt');
      for (let [t, y, h] of [
        ['HOTEL', 15.1, 1.1],
        ['RESTAURANT', 14.1, 0.8],
      ])
        f.quad(letters(t, '#6b5f52', 'bold 92px Georgia'), -2.6, 2.6, y - h / 2, y + h / 2, 0.06);
    }

    // ---- Häuser am Platz, nach den Fassadenfotos der Stadt (Massangaben in Bildpunkten der Fotos) ----
    // Gemeinsame Bildtafel für Schriften, Storen und Plakate: ein einziger Zeichenaufruf
    const tafel = (() => {
      const N = 2048,
        HH = 76,
        c = document.createElement('canvas');
      c.width = c.height = N;
      let g = c.getContext('2d'),
        t = releaseCanvasAfterUpload(new T.CanvasTexture(c)),
        m = placed(t),
        x = 0,
        y = 0,
        known = new Map();
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      m.alphaTest = 0.4;
      return {
        m,
        add(key, w, draw) {
          if (known.has(key)) return known.get(key);
          if (x + w > N) {
            x = 0;
            y += HH + 4;
          }
          g.save();
          g.beginPath();
          g.rect(x, y, w, HH);
          g.clip();
          g.translate(x, y);
          draw(g, w, HH);
          g.restore();
          let s = [x / N, 1 - (y + HH) / N, w / N, HH / N];
          x += w + 4;
          known.set(key, s);
          return s;
        },
        text(t, c, font, bg) {
          let key = t + c + font + bg;
          g.font = font;
          let w = Math.ceil(Math.min(1400, g.measureText(t).width + (bg ? 40 : 12)));
          return [
            tafel.add(key, w, (g, w, h) => {
              if (bg) {
                g.fillStyle = bg;
                g.fillRect(0, 0, w, h);
              }
              g.fillStyle = c;
              g.font = font;
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillText(t, w / 2, h / 2 + 3);
            }),
            w / HH,
          ];
        },
      };
    })();
    const ARIAL = 'bold 56px Arial',
      GEORGIA = 'bold 56px Georgia';
    function bild([a, b, w, h], A, B, C2, D) {
      let U = (i, j) => [a + w * i, b + h * j];
      tri(tafel.m, A, B, C2, [...U(0, 0), ...U(1, 0), ...U(1, 1)]);
      tri(tafel.m, A, C2, D, [...U(0, 0), ...U(1, 1), ...U(0, 1)]);
    }
    // Schrift: h ist die Höhe der Zeile, die Breite ergibt sich daraus
    function schild(f, t, c, m, y, h, d = 0.1, font = ARIAL, bg = '', max = 99) {
      let [s, k] = tafel.text(t, c, font, bg),
        w = Math.min(max, h * k);
      h = w / k;
      bild(
        s,
        f.pt(m - w / 2, y - h / 2, d),
        f.pt(m + w / 2, y - h / 2, d),
        f.pt(m + w / 2, y + h / 2, d),
        f.pt(m - w / 2, y + h / 2, d),
      );
    }
    function store(f, L, R, top, bot, out, a, b = a) {
      let s = tafel.add('stoff' + a + b, 192, (g, w, h) => {
          for (let i = 0; i < 12; i++) {
            g.fillStyle = i % 2 ? a : b;
            g.fillRect((i * w) / 12, 0, w / 12 + 1, h);
          }
        }),
        n = Math.max(1, Math.round((R - L) / 3)),
        q = (R - L) / n;
      for (let i = 0; i < n; i++) {
        let l = L + i * q,
          r = l + q;
        bild(s, f.pt(l, bot, out), f.pt(r, bot, out), f.pt(r, top, 0.16), f.pt(l, top, 0.16));
        bild(
          s,
          f.pt(l, bot - 0.24, out + 0.02),
          f.pt(r, bot - 0.24, out + 0.02),
          f.pt(r, bot, out),
          f.pt(l, bot, out),
        );
      }
      f.part((L + R) / 2, top + 0.03, 0.12, R - L + 0.1, 0.14, 0.24, 0x8b8d8c);
    }
    const goldM = () =>
      tafel.add('M', 84, (g, w, h) => {
        g.strokeStyle = '#ffc21c';
        g.lineWidth = 11;
        for (let e of [-1, 1]) {
          g.beginPath();
          g.ellipse(w / 2 + e * 17, h + 4, 17, 66, 0, PI, 2 * PI);
          g.stroke();
        }
      });
    function zeichen(f, s, m, y, w, h, d) {
      bild(
        s,
        f.pt(m - w / 2, y - h / 2, d),
        f.pt(m + w / 2, y - h / 2, d),
        f.pt(m + w / 2, y + h / 2, d),
        f.pt(m - w / 2, y + h / 2, d),
      );
    }
    const fronten = [],
      los = dice(2026);
    // Hausfront mit Umrechnung vom Foto: [links, rechts, Boden, Traufe]
    function foto([x, z, u, v], y0, eave, [x0, x1, yb, yt], stufe) {
      let f = face(x, z, u, v, y0, 'platz', stufe),
        H = eave - y0,
        kx = f.l / (x1 - x0),
        ky = H / (yb - yt),
        X = (p) => (p - (x0 + x1) / 2) * kx,
        Y = (p) => (yb - p) * ky;
      fronten.push([x, z, u, v]);
      // An einer Stufe der Mauer in Stücke teilen
      let teile = (l, r) =>
        !stufe
          ? [[l, r]]
          : [
              [l, Math.min(r, stufe[0] - 0.01)],
              [Math.max(l, stufe[0]), Math.min(r, stufe[1])],
              [Math.max(l, stufe[1] + 0.01), r],
            ].filter(([a, b]) => b > a);
      let o = {
        ...f,
        H,
        X,
        Y,
        // Kasten von der Mauer bis d
        box(a, b, t, u2, d, c, s = 0) {
          for (let [l, r] of teile(X(a), X(b)))
            f.part((l + r) / 2, Y((t + u2) / 2), s + (d - s) / 2, r - l, (u2 - t) * ky, d - s, c);
        },
        band(t, u2, d, c) {
          let e = f.l / 2 + (d > 0.2 ? 0.05 : 0);
          for (let [l, r] of teile(-e, e))
            f.part((l + r) / 2, Y((t + u2) / 2), d / 2, r - l, (u2 - t) * ky, d, c);
        },
        // Fensterreihe: Mitten, Breite, oben, unten, Gewände; n Sprossen macht ein modernes Fenster
        win(xs, w, t, u2, c, { n = -1, s = 0xffffff, sh, d = 0.03, glas = 0xdfe6ea, dach, blume } = {}) {
          for (let p of xs) {
            let m = X(p),
              y = Y((t + u2) / 2),
              W = w * kx,
              h = (u2 - t) * ky,
              q = 0.8 + los() * 0.2,
              k = new T.Color(glas).multiplyScalar(q).getHex();
            f.part(m, y, d, W, h, 1, k, 0, los() < 0.45 && n < 0 ? 'curtain' : 'pane');
            if (n < 0)
              for (let [kk, e] of [
                ['frame', c],
                ['frameFar', c],
                ['sash', s],
              ])
                f.part(m, y, kk == 'frameFar' ? d : d - 0.02, W, h, 1, e, 0, kk);
            else {
              f.part(m, y + h / 2, d + 0.02, W + 0.08, 0.07, 0.1, s);
              f.part(m, y - h / 2, d + 0.03, W + 0.12, 0.07, 0.14, c);
              for (let i = 0; i <= n + 1; i++)
                f.part(
                  m + (i / (n + 1) - 0.5) * W,
                  y,
                  d + 0.02,
                  i && i <= n ? 0.06 : 0.08,
                  h,
                  0.08,
                  s,
                  0,
                  i && i <= n ? 'trim' : 'part',
                );
            }
            if (dach) f.part(m, y + h / 2 + 0.24, 0.12, W + 0.5, 0.1, 0.24, c);
            if (sh)
              for (let e of [-1, 1])
                for (let kk of ['shutter', 'shutterFar'])
                  f.part(m + e * (W * 0.78 + 0.06), y, 0.03, W * 0.5, h * 1.03, 1, sh, 0, kk);
            if (blume) {
              f.part(m, y - h / 2 - 0.05, 0.2, W + 0.1, 0.18, 0.22, 0x6b4a3a);
              for (let i = -2; i < 3; i++)
                f.lump(
                  leafGeo,
                  m + (i * W) / 5,
                  y - h / 2 + 0.12,
                  0.24,
                  0.3,
                  0.3,
                  0.3,
                  i % 2 ? 0xc22f2f : 0x4d7a35,
                );
            }
          }
        },
        // Schaufenster mit Rahmen
        shop(a, b, t, u2, v, n = 1, c = 0x2b2d2e, d = 0.11) {
          let l = X(a),
            r = X(b),
            lo = Y(u2),
            hi = Y(t);
          f.quad(shopGlasses[v], l, r, lo, hi, d, Math.max(0.4, (r - l) / 3.2), 1);
          f.part((l + r) / 2, hi, d + 0.02, r - l + 0.1, 0.1, 0.1, c);
          f.part((l + r) / 2, lo, d + 0.02, r - l + 0.1, 0.1, 0.1, c);
          for (let i = 0; i <= n; i++)
            f.part(l + ((r - l) * i) / n, (lo + hi) / 2, d + 0.02, 0.08, hi - lo, 0.1, c);
        },
        // Balkon mit Gitter
        gitter(a, b, t, u2, D = 0.9, c = 0x2a2d30) {
          let l = X(a),
            r = X(b),
            lo = Y(u2),
            hi = Y(t),
            n = Math.round((r - l) / 0.22);
          f.part((l + r) / 2, lo - 0.09, D / 2, r - l + 0.1, 0.18, D, 0xa8a89f);
          f.part((l + r) / 2, hi, D - 0.04, r - l, 0.06, 0.06, c);
          for (let i = 0; i <= n; i++)
            f.part(l + ((r - l) * i) / n, (lo + hi) / 2, D - 0.04, 0.03, hi - lo, 0.03, c, 0, 'trim');
          for (let m of [l, r]) {
            f.part(m, hi, D / 2, 0.05, 0.06, D, c);
            for (let i = 1; i < 4; i++)
              f.part(m, (lo + hi) / 2, (D * i) / 4, 0.03, hi - lo, 0.03, c, 0, 'trim');
          }
        },
        // Dachfenster
        gaube(xs, w, t, u2, c = 0x4d4a48, back = -0.55) {
          for (let p of xs) {
            let m = X(p),
              W = w * kx,
              y = Y((t + u2) / 2),
              h = (u2 - t) * ky;
            f.part(m, y - 0.15, back - 1.1, W + 0.35, h + 0.5, 2.2, c);
            f.part(m, y, back + 0.03, W, h, 1, 0xdfe6ea, 0, 'pane');
            f.part(m, y, back + 0.02, W, h, 1, 0xffffff, 0, 'sash');
            f.part(m, y, back + 0.02, W, h, 1, 0xe9e6de, 0, 'frameFar');
            f.part(m, y + h / 2 + 0.12, back - 2.1, W + 0.6, 0.6, W + 1.4, 0x4a403c, 0, 'hip');
          }
        },
        schild: (t, c, p, q, h, d, font, bg, max) => schild(f, t, c, X(p), Y(q), h, d, font, bg, max),
        store: (a, b, t, u2, out, c, c2) => store(f, X(a), X(b), Y(t), Y(u2), out, c, c2),
        giebel(a, b, t, u2, c, wand, d = 0.3) {
          let l = X(a),
            r = X(b),
            lo = Y(u2),
            hi = Y(t),
            m = (l + r) / 2,
            w = r - l,
            e = hypot(w / 2, hi - lo);
          tri(wand, f.pt(l, lo, d), f.pt(r, lo, d), f.pt(m, hi, d), [0, 0, w / 3, 0, w / 6, (hi - lo) / 3]);
          for (let s of [-1, 1]) {
            f.part(
              m + (s * w) / 4,
              (lo + hi) / 2 + 0.05,
              d - 0.05,
              e + 0.15,
              0.16,
              0.5,
              c,
              -s * atan2(hi - lo, w / 2),
            );
            quad(
              slateRoof,
              f.pt(m, hi + 0.1, d + 0.15),
              f.pt(m + s * (w / 2 + 0.15), lo + 0.02, d + 0.15),
              f.pt(m + s * (w / 2 + 0.15), lo + 0.02, -2),
              f.pt(m, hi + 0.1, -3.4),
              1,
              1,
            );
          }
          f.part(m, lo, d - 0.03, w + 0.2, 0.16, 0.5, c);
        },
      };
      return o;
    }
    const gleich = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

    // Nordseite Marktplatz, von Westen
    {
      let W = (id) => HAND[id]?.wall || HOUSES[id.split(':')[0]].wall;
      // Nr. 24: gemeisseltes Band, Blechdach über den Läden
      {
        let f = foto([-183.2, -174.1, -172.2, -174.8], 0.5, 18.2, [60, 378, 575, 45]),
          c = 0xbdb39c;
        f.win([127, 224, 320], 50, 82, 122, c);
        f.win([227, 326], 54, 160, 213, c, { dach: 1 });
        f.band(415, 418, 0.1, c);
        for (let p of [228, 332]) {
          f.sheet(archPane(1.35, 1.1, 2.1), archGlass, f.X(p), f.Y(312), 0.05);
          f.lump(archRing(1.35, 1.1, 2.1, 0.2, 0.1), f.X(p), f.Y(312), 0.03, 1, 1, 1, c);
          f.win([p], 78, 355, 410, c, { n: 3 });
          for (let i of [-0.45, 0.45]) f.part(f.X(p) + i, f.Y(287), 0.09, 0.07, 1.7, 0.06, 0xffffff);
        }
        f.box(60, 378, 418, 575, 0.06, 0xa9a696);
        for (let [a, b] of [
          [82, 160],
          [192, 268],
          [302, 378],
        ])
          f.shop(a, b, 464, 572, 5, 2);
        quad(
          slateRoof,
          f.pt(-f.l / 2 - 0.2, f.Y(455), 1.5),
          f.pt(f.l / 2, f.Y(455), 1.5),
          f.pt(f.l / 2, f.Y(418), 0.1),
          f.pt(-f.l / 2 - 0.2, f.Y(418), 0.1),
          4,
          1,
        );
        f.part(0, f.Y(457), 0.78, f.l + 0.3, 0.14, 1.5, 0x8f9290);
        // Runderker an der Ecke zum Augustinergässchen
        let [x, , z] = f.pt(f.X(105), 0, 0.1),
          w = W('311073818'),
          y = (p) => 0.5 + f.Y(p),
          R = 1.75,
          zyl = (a, b, r, m) => {
            let o = mesh(new T.CylinderGeometry(r, r, y(a) - y(b), 20), m, x, (y(a) + y(b)) / 2, z);
            return o;
          };
        zyl(140, 415, R, w);
        zyl(132, 142, R + 0.25, slateRoof);
        zyl(205, 242, R + 0.06, placed(plasterTex(30), 0xb5a88c));
        zyl(302, 312, R + 0.12, w);
        zyl(412, 420, R + 0.14, w);
        for (let [a, b] of [
          [152, 202],
          [250, 300],
          [346, 402],
        ])
          for (let q of [-0.95, -0.32, 0.32, 0.95]) {
            let h = y(a) - y(b),
              m = f.rot + q;
            for (let k of ['pane', 'frame', 'frameFar', 'sash'])
              put(
                k,
                x + (R + 0.03) * sin(m),
                (y(a) + y(b)) / 2,
                z + (R + 0.03) * cos(m),
                m,
                0.85,
                h,
                1,
                k == 'pane' ? 0xdfe6ea : k == 'sash' ? 0xffffff : c,
              );
          }
      }
      // Nr. 22: Eckhaus mit Runderker
      {
        let f = foto([-172.1, -174.8, -160.2, -175.4], 0.1, 16.8, [515, 890, 580, 105]),
          c = 0xc9c2ae,
          c2 = 0xb5b6ae,
          xs = [574, 654, 735];
        f.win([...xs, 820], 56, 138, 181, c2, { n: 3 });
        for (let [a, b] of [
          [222, 267],
          [307, 352],
          [395, 440],
        ])
          f.win(xs, 55, a, b, c2, { n: 3 });
        f.band(183, 188, 0.12, c2);
        f.band(376, 380, 0.1, c2);
        f.band(446, 451, 0.14, c2);
        f.band(104, 112, 0.6, 0xb9b4a6);
        for (let p of xs) f.box(p - 26, p + 26, 274, 298, 0.06, 0xd8cba6);
        f.box(515, 890, 500, 580, 0.06, 0xb0b0a6);
        f.shop(551, 597, 497, 580, 3, 2, 0x1f3b36);
        f.shop(632, 760, 497, 580, 3, 4, 0x1f3b36);
        f.shop(800, 847, 500, 580, 3, 2, 0x1f3b36);
        f.schild('HOY', '#3a3a38', 695, 474, 1, 0.1, GEORGIA);
        let [x, , z] = f.pt(f.X(838), 0, -0.15),
          y = (p) => 0.1 + f.Y(p),
          R = 1.95,
          w = W('311073803');
        mesh(new T.CylinderGeometry(R, R, y(192) - y(446), 22), w, x, (y(192) + y(446)) / 2, z);
        mesh(new T.CylinderGeometry(R, 0.5, y(446) - y(482), 22), w, x, (y(446) + y(482)) / 2, z);
        mesh(new T.CylinderGeometry(R + 0.2, R + 0.25, 0.3, 22), slateRoof, x, y(190), z);
        for (let p of [290, 377, 447])
          mesh(new T.CylinderGeometry(R + 0.1, R + 0.1, 0.22, 22), w, x, y(p), z);
        for (let [a, b] of [
          [205, 262],
          [295, 350],
          [388, 440],
        ])
          for (let q of [-0.9, -0.3, 0.3, 0.9]) {
            let m = f.rot + q;
            for (let k of ['pane', 'frame', 'frameFar', 'sash'])
              put(
                k,
                x + (R + 0.03) * sin(m),
                (y(a) + y(b)) / 2,
                z + (R + 0.03) * cos(m),
                m,
                0.9,
                y(a) - y(b),
                1,
                k == 'pane' ? 0xdfe6ea : k == 'sash' ? 0xffffff : c2,
              );
          }
        f.gaube([578, 656, 734], 30, 62, 93, 0x4c5052);
      }
      // Nr. 20: schmales Eckhaus mit Balkon, Frischknecht
      {
        let f = foto([-150.5, -178.1, -144.6, -181.1], -0.5, 16.6, [1046, 1232, 598, 112]),
          c = 0x9fa39c,
          bogen = (p, t, u, a) => {
            let h = f.Y(t) - f.Y(u);
            f.sheet(archPane(a, h - a, h), archGlass, f.X(p), f.Y(u), 0.05);
            f.lump(archRing(a, h - a, h, 0.17, 0.14), f.X(p), f.Y(u), 0.02, 1, 1, 1, c);
            f.part(f.X(p), f.Y(u) + h / 2, 0.07, 0.06, h, 0.05, 0xf2f0ea);
          };
        for (let p of [1080, 1158]) bogen(p, 150, 200, 0.55);
        for (let p of [1078, 1120, 1167]) bogen(p, 418, 474, 0.5);
        f.win([1080, 1158], 30, 235, 280, c, { dach: 1 });
        f.win([1080, 1158], 32, 325, 380, c);
        for (let p of [1080, 1158]) f.giebel(p - 28, p + 28, 288, 312, c, W('311073801:-149'), 0.12);
        f.gitter(1033, 1202, 355, 385);
        f.band(204, 210, 0.14, c);
        f.band(405, 410, 0.1, c);
        f.band(112, 128, 0.7, c);
        f.band(485, 492, 0.16, c);
        for (let i = 0; i < 9; i++) f.part((i / 8 - 0.5) * f.l * 0.95, f.Y(135), 0.25, 0.16, 0.3, 0.5, c);
        f.box(1046, 1232, 538, 598, 0.07, 0xd9cbb8);
        for (let [a, b] of [
          [1052, 1090],
          [1100, 1155],
          [1168, 1226],
        ])
          f.shop(a, b, 545, 592, 4, 1, 0x8b8578);
        f.store(1050, 1230, 500, 534, 1.3, '#e7e0d3', '#e7e0d3');
        f.schild('FRISCHKNECHT', '#2b3236', 1139, 480, 0.75, 0.2, ARIAL);
        f.box(1095, 1145, 30, 110, -0.05, 0xe9e7df, -2);
        f.win([1119], 24, 68, 104, c, { d: 0 });
        f.giebel(1090, 1150, 16, 36, c, whiteWall, 0.05);
        // Uhr über dem Eingang zur Engelgasse
        let [x, , z] = f.pt(-f.l / 2 - 0.9, 0, 0.2),
          y = f.pt(0, 4.35, 0)[1];
        for (let e of [0, PI]) {
          let o = mesh(
            new T.CircleGeometry(0.42, 28),
            clock,
            x + 0.09 * sin(f.rot + e),
            y,
            z + 0.09 * cos(f.rot + e),
          );
          o.rotation.y = f.rot + e;
        }
        f.lump(cyl, -f.l / 2 - 0.9, 4.35, 0.2, 0.94, 0.14, 0.94, 0x2c3034, 0, PI / 2);
        f.part(-f.l / 2 - 0.45, 4.35, 0.2, 0.6, 0.06, 0.06, 0x2c3034);
      }
      // Nr. 18: Frischknecht, grüngrauer Stein mit Erker und Loggien
      {
        let f = foto([-144.7, -181.3, -135.1, -187.8], -0.7, 16.4, [1485, 1818, 590, 96]),
          c = 0x9fa093,
          d = 0x8d8f83;
        for (let p of [1548, 1650, 1749]) f.win([p], 70, 215, 268, d, { n: 3, d: 0.05 });
        for (let p of [1548, 1749]) {
          f.win([p], 70, 304, 376, d, { n: 3, d: 0.05 });
          f.win([p], 70, 396, 449, d, { n: 3, d: 0.05 });
          f.gitter(p - 40, p + 40, 350, 378, 0.95);
        }
        for (let p of [1498, 1600, 1700, 1805]) {
          f.box(p - 9, p + 9, 200, 470, 0.16, c);
          f.box(p - 13, p + 13, 203, 228, 0.26, d);
        }
        f.box(1615, 1687, 285, 470, 0.95, 0xb0b1a5);
        for (let [a, b] of [
          [295, 346],
          [392, 441],
        ]) {
          f.win([1651], 46, a, b, d, { n: 1, d: 0.98 });
          for (let e of [-1, 1]) {
            let [x, y, z] = f.pt(f.X(1651) + e * ((36 * f.l) / 333 + 0.03), f.Y((a + b) / 2), 0.5);
            put('pane', x, y, z, f.rot + (e * PI) / 2, 0.6, f.Y(a) - f.Y(b), 1, 0xdfe6ea);
          }
        }
        f.box(1628, 1674, 352, 384, 1, d);
        f.box(1622, 1680, 455, 475, 0.8, d);
        f.gitter(1615, 1687, 252, 284, 0.98);
        f.band(163, 178, 0.55, d);
        f.band(182, 188, 0.2, c);
        f.win([1648], 66, 120, 158, d, { n: 2, d: 0.06 });
        for (let p of [1546, 1749]) {
          f.sheet(archPane(1.15, 1, 1.95), gloom, f.X(p), f.Y(158), 0.05);
          f.lump(archRing(1.15, 1, 1.95, 0.16, 0.1), f.X(p), f.Y(158), 0.04, 1, 1, 1, c);
          f.win([p], 44, 136, 156, d, { d: 0.07 });
        }
        f.band(94, 102, 0.4, d);
        f.giebel(1590, 1708, 45, 94, d, W('311073801:-149'), 0.3);
        f.lump(torus, 0, f.Y(72), 0.35, 0.8, 0.9, 0.6, c);
        f.box(1485, 1818, 526, 590, 0.08, 0xd9c3ad);
        for (let p of [1548, 1650, 1751]) f.shop(p - 32, p + 32, 528, 566, 4, 1, 0x8b8578);
        f.store(1487, 1816, 484, 520, 1.4, '#e7e0d3');
        f.schild('FRISCHKNECHT', '#2b3236', 1744, 471, 0.72, 0.2);
        f.schild('IWC', '#2b3236', 1508, 471, 0.7, 0.2);
      }
      // Nr. 16: Löwen Apotheke
      {
        let f = foto([-134.8, -187.3, -129.3, -191], -1.1, 11.35, [10, 240, 1222, 790]),
          c = 0xd9d5c9,
          x3 = [55, 122, 189],
          rosa = W('311104318');
        f.win(x3, 36, 828, 873, c, { dach: 1 });
        f.win([55, 189], 36, 930, 977, c, { dach: 1 });
        f.win([122], 36, 930, 1005, c, { dach: 1 });
        f.win(x3, 36, 1033, 1080, c, { dach: 1 });
        f.gitter(87, 160, 965, 1005, 0.8);
        f.band(790, 803, 0.55, c);
        f.box(12, 238, 1112, 1222, 0.07, 0xe9e6de);
        f.shop(22, 74, 1128, 1218, 0, 2, 0x6b4a33);
        f.shop(84, 160, 1128, 1218, 0, 2, 0x6b4a33);
        f.shop(172, 228, 1128, 1218, 0, 1, 0x6b4a33);
        f.store(14, 236, 1110, 1124, 0.9, '#a3684c');
        f.schild('LÖWEN-APOTHEKE', '#54564f', 124, 1098, 0.85, 0.1, 'bold 56px Gill Sans, Arial');
        f.part(f.X(114), f.Y(743), -0.9, 2.9, 2.75, 2.2, 0xefd5c6);
        f.win([113], 66, 708, 760, c, { n: 2, d: 0.22 });
        f.giebel(52, 175, 625, 697, c, rosa, 0.22);
      }
      // Nr. 14: gelbes Haus mit langem Balkon
      {
        let f = foto([-129.4, -191.1, -122, -196.4], -1.3, 14.1, [500, 815, 1222, 705]),
          c = 0xa3a89f,
          x5 = [544, 605, 668, 721, 777];
        for (let [a, b, e] of [
          [730, 774],
          [822, 872, 1],
          [918, 962],
          [1005, 1048],
        ])
          f.win(x5, 31, a, b, c, { dach: e });
        f.gitter(572, 755, 950, 986, 0.95);
        f.box(582, 747, 905, 911, 0.35, 0x4a4d4c);
        f.band(703, 718, 0.75, c);
        for (let i = 0; i < 16; i++) f.part((i / 15 - 0.5) * f.l * 0.96, f.Y(724), 0.22, 0.18, 0.28, 0.44, c);
        f.box(503, 812, 1092, 1222, 0.07, 0x2b2d2f);
        f.shop(508, 580, 1126, 1218, 0, 2);
        f.shop(586, 726, 1126, 1218, 0, 3);
        f.shop(732, 806, 1126, 1218, 0, 2);
        f.store(512, 800, 1092, 1118, 1.5, '#b94a44', '#efe6da');
        f.schild('Kiosk-Shop', '#f2c230', 657, 1077, 0.8, 0.14, ARIAL, '#22272b');
        f.gaube([577, 663, 744], 26, 640, 682);
      }
      // Nr. 12: Schwarzer Adler
      {
        let f = foto([-122.1, -196.4, -117.9, -199.6], -1.5, 14.2, [1007, 1175, 1213, 712]),
          c = 0x9fa9a3,
          x3 = [1044, 1096, 1145];
        for (let [a, b, e] of [
          [740, 780],
          [822, 865, 1],
          [912, 955],
          [1000, 1034],
        ])
          f.win(x3, 29, a, b, c, { dach: e });
        f.band(865, 870, 0.1, c);
        f.band(956, 960, 0.1, c);
        f.band(710, 722, 0.7, c);
        for (let i = 0; i < 9; i++) f.part((i / 8 - 0.5) * f.l * 0.95, f.Y(728), 0.2, 0.16, 0.26, 0.4, c);
        f.box(1009, 1173, 1072, 1213, 0.07, 0xd8dad6);
        f.shop(1014, 1168, 1110, 1206, 4, 3);
        f.store(1010, 1172, 1076, 1102, 1.4, '#cfc8b8', '#e2dccf');
        f.schild('DOPPELGÄNGER', '#f2efe6', 1091, 1122, 0.42, 0.17, ARIAL, '#1f2224');
        f.schild('Schwarzer Adler', '#6a7470', 1091, 1057, 0.8, 0.1, 'bold 54px Georgia');
        f.gaube([1065, 1127], 24, 668, 698);
      }
      // Nr. 10: grünes Haus, Conditorei Pfund
      {
        let f = foto([-118, -199.6, -113.4, -202.8], -1.7, 13, [1497, 1683, 1215, 728]),
          c = 0xd5ddd0;
        for (let [a, b, e] of [
          [752, 795],
          [840, 880, 1],
          [924, 966, 1],
        ])
          f.win([1559, 1630], 35, a, b, c, { dach: e });
        f.win([1538, 1593, 1648], 31, 1015, 1063, c);
        f.band(726, 740, 0.6, 0x8d938c);
        f.band(1003, 1007, 0.12, c);
        f.box(1499, 1681, 1082, 1215, 0.07, 0x3a4742);
        f.shop(1505, 1620, 1122, 1208, 1, 3, 0x2c3633);
        f.shop(1626, 1676, 1122, 1212, 1, 1, 0x2c3633);
        f.store(1500, 1682, 1086, 1114, 1.5, '#4f7f68', '#e6e8dc');
        f.schild('Conditorei', '#6f8273', 1560, 988, 0.62, 0.06, 'bold 50px Georgia');
        f.schild('Pfund', '#6f8273', 1642, 988, 0.62, 0.06, 'bold 50px Georgia');
        f.part(f.X(1604), f.Y(984), 0.05, 0.5, 0.75, 0.06, 0xb0603f);
        f.gaube([1558, 1629], 26, 668, 706);
      }
      // Nr. 4: Geschäftshaus mit Betonraster und weit auskragendem Dach
      for (let [w, px, n, sh] of [
        [[-113.4, -202.8, -103.8, -208.9], [35, 378, 580, 52], 6, 1],
        [[-103.8, -209, -89.2, -216.7], [495, 905, 495, 50], 9, 0],
      ]) {
        let f = foto(w, -2.1, 15.75, px),
          c = 0xd6d2c2,
          c2 = 0xbcb7a6,
          [a, b] = px,
          s = (b - a) / n,
          rows = sh
            ? [
                [72, 124],
                [160, 211],
                [247, 297],
                [335, 382],
                [420, 468],
              ]
            : [
                [62, 105],
                [137, 180],
                [207, 250],
                [280, 322],
                [350, 397],
              ];
        for (let r of rows) {
          f.win(gleich(a + s / 2, b - s / 2, n), s * 0.7, ...r, c2, { n: 1, d: 0.05 });
          f.band(r[1] + 4, r[1] + 9, 0.14, c2);
        }
        for (let i = 0; i <= n; i++) {
          let p = a + i * s;
          f.box(p - 3.5, p + 3.5, px[3] + 6, sh ? 480 : 400, 0.24, c);
        }
        f.part(0, f.H + 0.18, 1, f.l + (sh ? 0.2 : 0.9), 0.3, 2.6, 0xcfccc0);
        f.part(0, f.H + 0.02, 1.05, f.l, 0.05, 2.4, 0xe4e1d6);
        f.band(sh ? 480 : 402, sh ? 512 : 428, 0.26, c);
        let g = sh ? [512, 578] : [430, 494],
          k = sh ? 2 : 3,
          q = (b - a) / k;
        for (let i = 0; i < k; i++) {
          let l = a + i * q,
            r = l + q;
          f.shop(l + 6, r - 6, ...g, 1, sh ? 4 : 3);
          f.box(l - 5, l + 5, g[0], g[1], 0.3, c);
          if (sh) {
            f.store(l + 8, r - 8, 512, 530, 1.5, '#3d63a8', '#e8ebef');
            f.schild('HOUSE OF JEANS', '#2f55a8', (l + r) / 2, 500, 0.74, 0.3);
          } else f.store(l + 8, r - 8, 430, 442, 1.1, '#d9d4c8');
        }
        f.box(b - 5, b, g[0], g[1], 0.3, c);
        if (!sh) f.schild('MARKTPLATZ 4', '#4b4e50', a + q / 2, 421, 0.7, 0.3);
      }
      // Metzgergasse 2: Ryser Optik, weiss mit Geranien
      {
        let f = foto([-80.7, -223, -75.1, -230.5], -2.6, 9.15, [1010, 1400, 580, 112]),
          c = 0xa9a79f,
          row = (f, a, b, g) => {
            for (let [p, w] of g) f.win([p], w, a, b, c, { n: w > 60 ? 3 : 1, blume: a < 300 });
          };
        let g = [
          [1059, 50],
          [1144, 80],
          [1245, 82],
          [1331, 50],
        ];
        row(f, 137, 187, g);
        row(f, 247, 300, g);
        row(f, 361, 418, g);
        f.part(0, f.H + 0.02, 0.4, f.l + 0.4, 0.3, 1.1, 0xd7d6d0);
        f.box(1010, 1400, 466, 580, 0.09, 0x9b9c99);
        f.shop(1016, 1104, 498, 550, 5, 2);
        f.shop(1110, 1172, 500, 578, 5, 2);
        f.shop(1180, 1356, 498, 550, 5, 3);
        f.store(1065, 1215, 472, 490, 1.5, '#2c3f9a');
        f.store(1225, 1360, 472, 490, 1.5, '#2c3f9a');
        f.schild('RYSER OPTIK', '#3a6fc4', 1085, 456, 0.82, 0.14);
        f.schild('KONTAKTLINSEN', '#5d9be0', 1290, 456, 0.78, 0.14);
        f.gaube([1205, 1311], 40, 45, 86, 0xbfc0bc);
        let s = foto([-95.9, -237.5, -80.8, -222.9], -2.6, 9.15, [0, 870, 468, 0]),
          xs = gleich(45, 825, 10);
        for (let r of [
          [26, 76],
          [136, 189],
          [250, 306],
        ])
          s.win(xs, 58, ...r, c, { n: 1, blume: r[0] < 200 });
        s.box(0, 870, 354, 468, 0.09, 0x9b9c99);
        for (let i = 0; i < 6; i++) s.shop(20 + i * 142, 140 + i * 142, 386, 440, 5, 2);
        s.schild('RYSER OPTIK', '#3a6fc4', 620, 345, 1, 0.14);
        s.part(0, s.H + 0.02, 0.4, s.l, 0.3, 1.1, 0xd7d6d0);
      }
    }

    // ---- Bohl 1: Hecht mit Kino Scala, Laube zum Durchgehen ----
    {
      let f = foto([-54.69, -225.19, -24.72, -226.67], -3.05, 13.6, [185, 1280, 825, 255], [-8.8, 9.5, 0.6]),
        c = 0xb5b3a8,
        sh = 0x93a5a2,
        xs = [272, 379, 485, 592, 698, 801, 904, 1007, 1112, 1217];
      f.win(xs, 37, 292, 338, c, { sh });
      f.win(xs, 37, 384, 440, c, { sh, dach: 1 });
      f.win(xs, 37, 488, 546, c, { sh, dach: 1 });
      f.win([272, 379, 1217], 42, 607, 678, 0x55585a, { s: 0x3c4043 });
      f.band(337, 343, 0.1, c);
      f.band(686, 692, 0.16, c);
      f.band(253, 268, 0.8, 0x77787a);
      for (let i = 0; i < 46; i++)
        f.part((i / 45 - 0.5) * f.l * 0.99, f.Y(272), 0.25, 0.2, 0.25, 0.5, c, 0, 'trim');
      f.box(185, 415, 692, 825, 0.06, 0x9c9d99);
      f.box(1168, 1280, 692, 825, 0.06, 0x9c9d99);
      f.schild('H', '#8d9a9a', 640, 462, 1.5, 0.12);
      f.schild('E', '#8d9a9a', 694, 462, 1.5, 0.12);
      f.schild('C', '#8d9a9a', 748, 462, 1.5, 0.12);
      f.schild('H', '#8d9a9a', 802, 462, 1.5, 0.12);
      f.schild('T', '#8d9a9a', 856, 462, 1.5, 0.12);
      for (let i = 0; i < 4; i++)
        f.box(415 + i * 190, 605 + i * 190, i == 1 || i == 2 ? 185 : 215, 250, -0.9, 0x4b4f52, -3);
      f.gaube([380, 484, 1003, 1106], 26, 192, 236, 0x565b5d);
      // Steakhouse rechts, Plakate und blauer Kinobogen links
      f.shop(1200, 1240, 722, 822, 3, 1);
      f.schild('AL CAPONE', '#f2ead8', 1215, 705, 0.75, 0.14, ARIAL, '#8c1f24', 4.6);
      let plakat = (i) =>
        tafel.add('plakat' + i, 52, (g, w, h) => {
          let [a, b, c2] = [
            ['#12203c', '#e0a23a', '#f4efe2'],
            ['#6b1f2b', '#e9c9a0', '#ffffff'],
            ['#1f5a55', '#f0d060', '#ffffff'],
            ['#33304f', '#d86b5a', '#f4efe2'],
          ][i % 4];
          g.fillStyle = a;
          g.fillRect(0, 0, w, h);
          g.fillStyle = b;
          g.beginPath();
          g.arc(w * 0.5, h * (0.35 + i * 0.04), 15, 0, 7);
          g.fill();
          g.fillRect(8 + i * 3, h * 0.5, w - 16 - i * 5, 5);
          g.fillStyle = c2;
          g.fillRect(6, h - 16, w - 12, 5);
          g.fillRect(12, h - 8, w - 24, 3);
        });
      for (let [p, i] of [
        [259, 0],
        [289, 1],
        [365, 2],
        [395, 3],
      ]) {
        f.box(p - 15, p + 15, 742, 812, 0.12, 0x24282c);
        zeichen(f, plakat(i), f.X(p), f.Y(777), 0.74, 1.75, 0.13);
      }
      for (let p of [274, 380]) f.schild('blue Cinema', '#ffffff', p, 728, 0.5, 0.15, ARIAL, '#1238d8', 2.2);
      // Laube: Pfeiler, Glasband darüber, Rückwand mit Lokalen
      let g = face(-48.34, -222.52, -30.16, -223.47, -3.05, 'hecht'),
        w = HOUSES['311107335'].wall,
        tief = g.l,
        inside = ([X, Y, Z]) =>
          X > -48.7 && X < -29.9 && Z > -226.1 - 0.05 * (X + 40) && Z < -222.3 && Y < 3.7;
      carve(
        w,
        (p) => p.every(inside) && Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1])) > 1,
      );
      for (let t of [1, -1]) {
        let e = (t * g.l) / 2;
        quad(w, g.pt(e, 3.2, 0), g.pt(e, 3.2, -2.7), g.pt(e, 6.55, -2.7), g.pt(e, 6.55, 0), 0.9, 1.1);
      }
      quad(
        w,
        g.pt(-g.l / 2, 3.2, 0),
        g.pt(g.l / 2, 3.2, 0),
        g.pt(g.l / 2, 6.55, 0),
        g.pt(-g.l / 2, 6.55, 0),
        6,
        1.1,
      );
      quad(
        whiteWall,
        g.pt(-g.l / 2, 3.2, 0),
        g.pt(g.l / 2, 3.2, 0),
        g.pt(g.l / 2, 3.2, -2.7),
        g.pt(-g.l / 2, 3.2, -2.7),
        4,
        1,
      );
      quad(
        w,
        g.pt(-g.l / 2, 0, -2.66),
        g.pt(g.l / 2, 0, -2.66),
        g.pt(g.l / 2, 3.2, -2.66),
        g.pt(-g.l / 2, 3.2, -2.66),
        6,
        1,
      );
      g.part(0, 3.75, 0.06, g.l + 0.1, 1.1, 0.14, 0xb3b1a8);
      g.part(0, 6.42, 0.1, g.l + 0.3, 0.5, 0.3, 0x606468);
      for (let j = 0; j < 6; j++) {
        let m = (j - 2.5) * 2.95;
        g.part(m, 5.25, 0.04, 2.6, 1.75, 1, 0xe6e0d0, 0, 'pane');
        for (let k = 1; k < 4; k++)
          g.part(m + (k / 4 - 0.5) * 2.6, 5.25, 0.07, 0.05, 1.75, 0.05, 0x6a6e72, 0, 'trim');
      }
      for (let j = 0; j < 7; j++) g.part((j - 3) * 2.95, 5.25, 0.1, 0.28, 1.9, 0.2, 0x73777b);
      for (let m of [-8.6, -4.4, 1.2, 5, 8.6]) {
        g.part(m, 1.6, -0.42, 0.8, 3.2, 0.8, 0xa19f97);
        let [X, , Z] = g.pt(m, 0, -0.42);
        collisions.push([X, Z, 0.5]);
      }
      for (let [m, b, v] of [
        [-6.4, 3.6, 3],
        [-1.9, 3.4, 3],
        [3.2, 3.2, 3],
        [7, 2.6, 3],
      ]) {
        g.quad(shopGlasses[v], m - b / 2, m + b / 2, 0.1, 2.6, -2.6, b / 3, 1);
        for (let k = 0; k < 4; k++) g.part(m + (k / 3 - 0.5) * b, 1.35, -2.58, 0.08, 2.5, 0.1, 0xe7e6e0);
        g.part(m, 2.68, -2.56, b + 0.2, 0.14, 0.14, 0x3b3f42);
      }
      schild(g, 'STEAKHOUSE  AL CAPONE', '#f2ead8', 3.4, 2.95, 0.5, -2.5, ARIAL, '#3a2420');
      schild(g, 'RESTAURANT', '#f2ead8', -4.2, 2.95, 0.5, -2.5, ARIAL, '#3a2420');
      let { foot, area } = measured;
      for (let s = -g.l / 2 + 0.2; s < g.l / 2 - 0.2; s += 0.1)
        for (let q = -2.3; q < 0.6; q += 0.1) {
          let [X, , Z] = g.pt(s, 0, q),
            i = Math.floor((X - area[0]) * 4),
            j = Math.floor((Z - area[2]) * 4);
          foot.grid[j * foot.w + i] = 0;
        }
      // Türmchen: Leuchtband des Kinos um den Eingang
      let X0 = -56.45,
        Z0 = -226.75,
        yb = 0.75,
        bogen = (s, a, b, r, y, h) => {
          for (let j = 0; j < 8; j++) {
            let p = a + ((b - a) * j) / 8,
              q = a + ((b - a) * (j + 1)) / 8,
              P = (w, h) => [X0 + r * sin(w), y + h, Z0 + r * cos(w)];
            bild(
              [s[0] + (s[2] * j) / 8, s[1], s[2] / 8, s[3]],
              P(p, -h / 2),
              P(q, -h / 2),
              P(q, h / 2),
              P(p, h / 2),
            );
          }
        };
      lump('hecht', cyl, X0, yb, Z0, 4.7, 0.95, 4.7, 0x1238d8);
      lump('hecht', cyl, X0, yb + 0.5, Z0, 4.9, 0.08, 4.9, 0xd5dae0);
      lump('hecht', cyl, X0, yb - 0.5, Z0, 4.9, 0.08, 4.9, 0xd5dae0);
      bogen(tafel.text('blue Cinema', '#ffffff', ARIAL, '')[0], -1.55, -0.15, 2.38, yb, 0.9);
      bogen(tafel.text('SCALA', '#ffffff', ARIAL, '')[0], 0.05, 0.75, 2.38, yb, 0.9);
    }

    // ---- Bohl 9: Markt am Bohl mit McDonald's ----
    {
      const hell = 0xb9b9b0,
        st = 0x34393e;
      for (let w of [
        [-20.1, -226.95, -14.1, -227.2],
        [3.1, -228.1, 9.1, -228.4],
      ]) {
        let e = w[0] < -15,
          f = foto(w, -3.15, 13.2, e ? [140, 303, 1800, 1172] : [1097, 1262, 1800, 1172]),
          b = e ? 140 : 1097;
        for (let p of e ? [200, 272] : [1127, 1198])
          f.win([p], 38, 1190, 1244, 0xa9aaa4, { n: 0, glas: 0xc9d0d4 });
        for (let p of e ? [232] : [1166]) f.win([p], 40, 1308, 1360, 0x4f7f84, { n: 1, s: 0x4f8588 });
        f.win([e ? 268 : 1131], 46, 1572, 1645, 0x4a4e52, { n: 0 });
        f.band(1246, 1251, 0.12, 0xa9aaa4);
        f.box(b, b + 164, 1648, 1800, 0.08, hell);
        f.schild('MARKT', '#9aa3ad', e ? 250 : 1134, 1449, 0.42, 0.06);
        f.schild('AM BOHL', '#33507e', e ? 250 : 1134, 1464, 0.62, 0.08);
        f.box((e ? 250 : 1134) - 30, (e ? 250 : 1134) + 30, 1473, 1476, 0.08, 0x33507e);
        f.box((e ? 250 : 1134) - 3, (e ? 250 : 1134) + 3, 1476, 1518, 0.08, 0x33507e);
        if (e) {
          f.shop(244, 292, 1676, 1798, 2, 1, 0x22366e);
          zeichen(f, goldM(), f.X(200), f.Y(1672), 0.95, 0.8, 0.24);
          f.part(f.X(200), f.Y(1691), 0.14, 1.1, 0.3, 0.2, 0xc8201e);
          zeichen(f, goldM(), f.X(268), f.Y(1686), 0.8, 0.7, 0.3);
        } else {
          f.shop(1112, 1156, 1676, 1798, 3, 1);
          f.schild('kult', '#ffffff', 1134, 1664, 0.75, 0.14, GEORGIA, '#22252a');
        }
      }
      let f = foto([-13, -225.3, 2.4, -226.1], -3.1, 9.9, [303, 1097, 1800, 1185]);
      f.band(1185, 1190, 0.2, 0xd9dad4);
      for (let p of gleich(414, 987, 8))
        f.win([p], 48, 1246, 1302, 0xdfe0da, { n: 0, s: 0xe9e9e4, glas: 0xaeb8c0 });
      // Glasfront über zwei Geschosse, dahinter das goldene M
      f.box(370, 1030, 1362, 1662, 0.02, 0x1f2a33);
      f.quad(archGlass, f.X(372), f.X(1028), f.Y(1660), f.Y(1366), 0.05, 6, 1);
      for (let i = 0; i <= 16; i++)
        f.part(f.X(370 + i * 41.25), f.Y(1512), 0.16, 0.09, f.Y(1362) - f.Y(1662), 0.24, st);
      for (let p of [1364, 1415, 1465, 1521, 1575, 1615, 1640])
        f.part(
          0,
          f.Y(p),
          0.1,
          f.X(1030) - f.X(370),
          p == 1521 ? 0.18 : 0.07,
          0.14,
          p > 1630 ? 0x25386e : p == 1521 ? 0xaab2b8 : st,
        );
      zeichen(f, goldM(), f.X(700), f.Y(1448), 2.1, 2, 0.3);
      for (let p of gleich(1188, 1350, 5)) f.part(0, f.Y(p), 0.02, f.l, 0.03, 0.03, 0xa3a39b, 0, 'trim');
      // Vordach aus Stahl, Eingang
      f.part(0, f.Y(1672), 0.95, f.X(1080) - f.X(320), 0.1, 1.9, 0x3b4146);
      for (let i = 0; i <= 12; i++) f.part(f.X(330 + i * 62), f.Y(1680), 0.95, 0.08, 0.3, 1.9, 0x2c3135);
      f.box(374, 1027, 1692, 1800, 0.03, 0x24282c);
      f.shop(415, 585, 1706, 1796, 3, 3);
      f.shop(604, 797, 1706, 1798, 3, 4);
      f.shop(815, 1000, 1706, 1796, 5, 3);
      f.box(600, 800, 1690, 1708, 0.2, 0xc8201e);
      f.schild("McDonald's", '#ffffff', 700, 1699, 0.62, 0.22);
      for (let p of [620, 780]) zeichen(f, goldM(), f.X(p), f.Y(1699), 0.4, 0.32, 0.22);
      f.schild('MIAMI LATIN CLUB', '#f0c060', 905, 1699, 0.5, 0.12, ARIAL, '#1c1f22');
      for (let p of [338, 1062]) f.box(p - 33, p + 33, 1672, 1800, 0.1, 0xa9a9a1);
      // Flugdach mit Streben
      let d = face(-20.1, -226.95, 9.1, -228.4, -3.15, 'bohl9');
      d.part(0, 16.75, 0.9, d.l + 4, 0.28, 4.4, 0x8d9397);
      d.part(0, 16.5, 0.7, d.l + 3, 0.2, 3.4, 0xa5abad);
      for (let i = 0; i < 14; i++)
        d.rod([(i / 13 - 0.5) * d.l, 15.6, 0.05], [(i / 13 - 0.5) * d.l, 16.5, 1.9], 0.05, 0x3a3f43);
      d.part(-1, 17.5, -3, 15, 1.3, 5, 0x7b8286);
      d.part(-1, 17.5, -0.48, 14, 0.7, 1, 0x8fa0ab, 0, 'pane');
    }
    // ---- Bohl 11: Holy Cow!, weisses Raster ----
    {
      let f = foto([20.8, -224.6, 38.2, -225.3], -2.8, 10.2, [28, 450, 318, 45]),
        c = 0xf0efe9;
      for (let [a, b] of [
        [58, 101],
        [118, 166],
        [184, 235],
      ])
        for (let p of gleich(73, 406, 5)) {
          f.win([p], 72, a, b, 0x9fb0b4, { n: 0, s: 0xf7f7f3, d: 0.02, glas: 0xb5cdd6 });
          f.box(p + 12, p + 14, a, b, 0.1, 0x7c8f95);
        }
      for (let i = 0; i < 6; i++) {
        let p = 32 + i * 82.6;
        f.box(p - 4, p + 4, 46, 238, 0.2, c);
      }
      for (let p of [52, 110, 176, 242]) f.band(p - 4, p + 4, 0.22, c);
      f.part(0, f.H + 0.12, 0.7, f.l + 1.6, 0.3, 3, 0xd9d8d1);
      f.part(0, f.H + 0.3, 0.7, f.l + 1.7, 0.08, 3.1, 0x6e7376);
      f.box(28, 450, 266, 318, 0.06, 0x3c4245);
      f.shop(32, 120, 268, 315, 3, 2);
      f.shop(124, 190, 268, 317, 3, 3);
      f.shop(194, 290, 268, 315, 3, 2);
      f.shop(294, 446, 268, 315, 5, 3);
      f.store(30, 300, 246, 258, 2, '#3f4447');
      f.schild('HOLY COW!', '#e8b62c', 110, 252, 1.05, 2.05, ARIAL, '#1f2224');
      f.schild('GOURMET BURGERS', '#f2eee0', 262, 252, 0.7, 2.05, ARIAL, '#3f4447');
    }
    // ---- Schwertgasse 1 ----
    {
      let f = foto([38.5, -232.2, 49.6, -233.4], -2.85, 10.6, [520, 945, 565, 82]),
        c = 0xa9aaa8;
      for (let r of [
        [108, 157],
        [200, 250],
        [303, 349],
        [391, 436],
      ])
        f.win([585, 666, 799, 880], 44, ...r, c, { sh: 0xa4a6a8 });
      f.band(80, 92, 0.7, 0x6b6560);
      f.box(520, 945, 446, 565, 0.07, 0xb9b8b2);
      for (let [a, b] of [
        [556, 606],
        [646, 716],
        [748, 820],
        [862, 906],
      ])
        f.shop(a, b, 470, 562, 3, 2);
      f.schild('OSTERIA SAN GALLO', '#f1ead9', 732, 454, 0.85, 0.14, GEORGIA, '#3b3f43');
      f.gaube([585, 662, 788, 864], 26, 34, 64);
    }

    // ---- Bohl 6: Coop City, Putzbau und Metallbau ----
    {
      const rot = '#f0561e';
      let f = foto([-1.4, -192.45, -26.2, -191.5], -3.1, 14.8, [497, 972, 985, 628]),
        c = 0xa9a8a1;
      for (let [a, b] of [
        [650, 675],
        [711, 738],
        [774, 801],
        [838, 864],
      ])
        f.win(gleich(552, 917, 6), 44, a, b, c, { n: 2, d: 0.02, s: 0xe3e2dc });
      for (let p of [692, 757, 821]) f.gitter(893, 966, p - 15, p, 1, 0x5e6365);
      f.band(868, 931, 0.1, 0xb9b7ae);
      for (let i = 1; i < 12; i++) f.box(497 + i * 40, 498 + i * 40, 868, 931, 0.12, 0x9d9b92);
      f.box(497, 972, 931, 985, 0.05, 0xb0aea5);
      f.shop(533, 612, 936, 983, 1, 4);
      for (let [a, b, v] of [
        [633, 682, 4],
        [691, 738, 0],
        [748, 797, 0],
        [808, 914, 2],
        [920, 965, 1],
      ])
        f.shop(a, b, 936, 979, v, 2);
      f.part(f.X(566), f.Y(926), 0.95, 7, 0.08, 1.8, 0x5d7f78);
      f.rod([f.X(535), f.Y(905), 0.1], [f.X(535), f.Y(925), 1.7], 0.03, 0x3a3f43);
      f.rod([f.X(600), f.Y(905), 0.1], [f.X(600), f.Y(925), 1.7], 0.03, 0x3a3f43);
      f.schild('coop city', rot, 578, 888, 1.55, 0.18, 'bold 66px Arial');
      f.schild('coop city', rot, 665, 918, 0.7, 0.16);
      f.part(0, f.H + 0.1, 0.15, f.l, 0.35, 0.5, 0xcfcdc4);
      // Metallbau bis um die Ecke zur Brühlgasse
      for (let [w, n, base] of [
        [[9.8, -192.4, -1.4, -192], 1, -3.05],
        [[18.7, -153.4, 9.8, -192.4], 4, -2.6],
      ]) {
        let k = n * 415,
          f = foto(w, base, 12.75, [0, k, 565, 0]),
          c = 0xaab0b3,
          c2 = 0x8f969a,
          dk = 0x3a3430;
        for (let r of [
          [28, 92],
          [150, 220],
        ])
          for (let i = 0; i < n * 6; i++) {
            let p = (i + 0.5) * 69.2;
            f.win([p + 7], 44, ...r, dk, { n: 0, s: dk, d: 0.02, glas: 0xc9d4dc });
            f.box(p - 28, p - 16, ...r, 0.08, 0xc9cdcf);
          }
        for (let i = 0; i < n * 3; i++) {
          let p = (i + 0.5) * 138.3;
          f.win([p + 7], 110, 276, 352, dk, { n: 0, s: dk, d: 0.02, glas: 0xc9d4dc });
          f.box(p - 64, p - 52, 276, 352, 0.08, 0xc9cdcf);
          f.shop(p - 62, p + 62, 438, 542, i % 3 == 1 ? 4 : 1, 1, 0x5a5f62);
        }
        for (let i = 0; i <= n * 3; i++) f.box(i * 138.3 - 5, i * 138.3 + 5, 8, 545, 0.17, c);
        for (let i = 0; i < n * 3; i++) f.box((i + 0.5) * 138.3 - 4, (i + 0.5) * 138.3 + 4, 8, 228, 0.14, c);
        for (let p of [12, 98, 142, 226, 270, 358, 432]) f.band(p - 4, p + 4, 0.15, c);
        f.box(0, k, 545, 565, 0.15, 0x55595b);
        f.schild('coop city', rot, n > 1 ? k - 170 : 210, 396, 1.2, 0.22, 'bold 66px Arial');
      }
    }
    // ---- Bohl 4: US-Mex ----
    {
      let f = foto([-26.35, -191.25, -40, -189.95], -3, 15.1, [1003, 1390, 1205, 676]),
        c = 0xb9b5a6,
        dk = 0x2f3336,
        rund = (p, t, u, a) => {
          let h = f.Y(t) - f.Y(u);
          f.sheet(archPane(a, h - a, h), archGlass, f.X(p), f.Y(u), 0.05);
          f.lump(archRing(a, h - a, h, 0.13, 0.12), f.X(p), f.Y(u), 0.02, 1, 1, 1, c);
          f.part(f.X(p), f.Y(u) + h / 2, 0.07, 0.05, h, 0.04, 0xf2f0ea);
        };
      for (let p of [1055, 1079, 1103, 1158, 1199, 1241, 1299, 1321, 1343]) rund(p, 708, 743, 0.29);
      f.band(745, 752, 0.18, c);
      f.band(674, 688, 0.75, 0x8d8b82);
      f.win([1078, 1199, 1318], 36, 785, 843, c);
      f.win([1155, 1243], 18, 785, 843, c, { n: 0 });
      f.win([1078, 1199, 1318], 36, 880, 942, c);
      f.box(1003, 1390, 962, 1205, 0.1, 0xcbc8bb);
      f.band(962, 970, 0.24, c);
      for (let p of [1041, 1103, 1164, 1226, 1288, 1349])
        f.win([p], 38, 985, 1026, c, { n: 3, s: dk, d: 0.13 });
      f.band(1030, 1034, 0.16, c);
      f.band(1076, 1086, 0.2, c);
      f.schild('US-MEX', '#c93a2b', 1191, 1055, 1.75, 0.2, 'bold 58px Georgia');
      for (let p of [1118, 1268]) {
        f.lump(ball, f.X(p), f.Y(1055), 0.14, 0.5, 0.6, 0.1, 0x3a2f2a);
        f.lump(cyl, f.X(p), f.Y(1045), 0.14, 1, 0.08, 0.12, 0x3a2f2a);
      }
      for (let [a, b] of [
        [1033, 1069],
        [1098, 1145],
        [1170, 1220],
        [1248, 1296],
        [1320, 1369],
      ])
        f.shop(a, b, 1092, 1200, 3, 2, dk, 0.13);
      for (let p of [1083, 1158, 1234, 1308]) {
        f.part(f.X(p), f.Y(1125), 0.3, 0.22, 0.4, 0.25, 0xf3e3b8);
        f.part(f.X(p), f.Y(1158), 0.14, 0.34, 0.75, 0.08, 0x2b2e30);
      }
      f.gaube([1082, 1204, 1318], 26, 628, 658, 0x3f4143);
    }
    // ---- Bohl 2: Läderach und Restaurant 90 Grad, Glaskasten und rote Bänder ----
    {
      const rot = 0x8e2230,
        eis = 0xa9c4cc;
      let f = foto([-40.8, -190.15, -53.4, -188.05], -2.9, 12.5, [1495, 1892, 1120, 636]),
        band = (f, a, b, t, u) => {
          let n = Math.round((f.X(b) - f.X(a)) / 1.25);
          f.win([(a + b) / 2], b - a, t, u - 12, rot, { n: n - 1, s: 0x3d4f58, d: 0.02, glas: 0xa8bccb });
          f.box(a, b, u - 6, u, 0.2, rot);
          f.box(a, b, u - 12, u - 6, 0.08, 0x3d4f58);
          f.box(a, b, t - 3, t, 0.14, 0x55343a);
        };
      for (let [t, u] of [
        [652, 698],
        [730, 776],
        [813, 860],
      ])
        band(f, 1512, 1886, t, u);
      f.part(0, f.H + 0.15, 0.8, f.l + 2, 0.3, 3.4, 0xc9c8c0);
      f.part(0, f.H + 0.33, 0.8, f.l + 2.1, 0.08, 3.5, 0x6d7274);
      f.box(1495, 1892, 892, 1004, 0.5, 0x5f7f88);
      f.quad(archGlass, -f.l / 2, f.l / 2, f.Y(1002), f.Y(894), 0.53, 3, 1);
      for (let i = 0; i <= 10; i++)
        f.part((i / 10 - 0.5) * f.l, f.Y(948), 0.52, 0.05, f.Y(892) - f.Y(1004), 0.1, 0x8fa9b0);
      for (let p of [893, 940, 965, 1003]) f.part(0, f.Y(p), 0.52, f.l, 0.07, 0.12, 0x8fa9b0);
      f.schild('90°', '#e02a2a', 1566, 980, 1.5, 0.62, 'italic bold 64px Georgia');
      f.schild('Läderach', '#e0b56a', 1845, 968, 1.25, 0.62, 'bold 54px Georgia');
      f.shop(1500, 1660, 1008, 1118, 3, 3);
      f.shop(1672, 1760, 1008, 1118, 2, 2);
      f.shop(1766, 1888, 1008, 1118, 2, 2);
      for (let p of [1664, 1760, 1890]) f.lump(cyl, f.X(p), f.Y(1062), 0.3, 0.3, 3.6, 0.3, 0xa8884f);
      let s = foto([-55.1, -186, -51.95, -168.15], -2.75, 12.9, [45, 482, 432, 70]);
      for (let [t, u] of [
        [88, 123],
        [153, 190],
        [222, 259],
      ]) {
        band(s, 53, 333, t + 2, u);
        band(s, 352, 458, t + 2, u);
      }
      s.part(0, s.H + 0.15, 0.8, s.l + 2, 0.3, 3.4, 0xc9c8c0);
      s.part(0, s.H + 0.33, 0.8, s.l + 2.1, 0.08, 3.5, 0x6d7274);
      s.shop(56, 330, 290, 332, 3, 7, 0x6a5a44);
      for (let p of [85, 125, 198, 235, 298]) s.lump(cyl, s.X(p), s.Y(311), 0.24, 0.28, 1.9, 0.28, 0xe4ddca);
      s.box(50, 334, 333, 368, 0.45, 0x7f9fa6);
      s.quad(archGlass, s.X(50), s.X(334), s.Y(367), s.Y(334), 0.48, 4, 0.5);
      s.schild('Läderach', '#e0b56a', 98, 350, 1.25, 0.56, 'bold 54px Georgia');
      s.schild('90°', '#e02a2a', 262, 350, 1.4, 0.56, 'italic bold 64px Georgia');
      s.win([192], 278, 372, 424, 0x5f6f74, { n: 7, s: 0x6f868c, glas: eis });
      s.win([404], 108, 290, 330, 0x5f6f74, { n: 0, s: 0x7c9096, glas: eis });
      s.box(350, 460, 333, 368, 0.3, 0x7f9fa6);
      s.shop(364, 458, 372, 428, 1, 2);
      s.schild('Leu Boutique', '#f4f1e8', 405, 350, 0.8, 0.34);
    }
    // ---- Marktgasse 3: Rietmann ----
    {
      let f = foto([-51.9, -168.15, -50, -158.45], -2.6, 12.45, [508, 880, 588, 62]),
        c = 0xbdb9ad,
        xs = [551, 622, 692, 762, 830];
      for (let r of [
        [145, 192],
        [254, 301],
        [357, 410],
      ])
        f.win(xs, 31, ...r, c, { dach: 1 });
      f.band(60, 76, 0.75, c);
      for (let i = 0; i < 22; i++) f.part((i / 21 - 0.5) * f.l * 0.97, f.Y(84), 0.25, 0.18, 0.45, 0.5, c);
      f.box(508, 880, 448, 588, 0.07, 0xd9d6cc);
      f.box(515, 866, 452, 466, 0.16, 0x4e8a68);
      f.schild('RIETMANN', '#ffffff', 690, 459, 0.55, 0.19);
      f.shop(535, 580, 508, 584, 2, 1);
      f.shop(596, 790, 508, 586, 2, 4);
      f.shop(806, 838, 508, 586, 5, 1, 0x7a5a34);
      f.store(520, 868, 468, 498, 1.7, '#3f7d5c', '#eef0e6');
      f.gaube([588, 690, 790], 46, 30, 52, 0x3f4143);
    }
    // ---- Neugasse 2: Restaurant Marktplatz mit rundem Glaserker ----
    {
      let f = foto([-109.85, -146, -126, -133.05], -1.5, 17.7, [1480, 1950, 1015, 620]),
        c = 0xb3b2a8,
        rund = 'bold 58px Arial';
      for (let r of [
        [655, 684],
        [713, 744],
        [773, 802],
      ]) {
        f.box(1498, 1932, r[0] - 3, r[1] + 3, 0.05, 0xb9b6a9);
        f.win(gleich(1511, 1919, 12), 21, ...r, c, { n: 1, d: 0.07 });
        f.band(r[1] + 3, r[1] + 6, 0.2, c);
      }
      f.box(1496, 1606, 842, 883, 0.05, 0xb9b6a9);
      f.win([1511, 1551, 1590], 21, 845, 880, c, { n: 1, d: 0.07 });
      f.schild('RESTAURANT MARKTPLATZ', '#63665f', 1770, 757, 1.1, 0.1, rund);
      f.part(0, f.H + 0.1, 0.5, f.l + 0.6, 0.3, 1.4, 0xdedcd2);
      // Erker
      f.box(1642, 1932, 822, 880, 1.3, 0x2c3438);
      f.quad(archGlass, f.X(1648), f.X(1926), f.Y(878), f.Y(824), 1.33, 5, 1);
      for (let i = 0; i <= 5; i++) f.part(f.X(1646 + i * 56), f.Y(851), 1.32, 0.16, 2.9, 0.14, 0x7a4e38);
      for (let p of [1642, 1932]) f.lump(cyl, f.X(p), f.Y(851), 0.65, 1.3, 2.9, 1.3, 0x35424a);
      f.box(1636, 1938, 808, 823, 1.4, 0xa9c0b8);
      f.box(1636, 1938, 879, 906, 1.4, 0xb7b19f);
      for (let p of [1636, 1938])
        for (let [a, b, k] of [
          [808, 823, 0xa9c0b8],
          [879, 906, 0xb7b19f],
        ])
          f.lump(cyl, f.X(p), f.Y((a + b) / 2), 0.7, 1.4, f.Y(a) - f.Y(b), 1.4, k);
      f.schild('Schützengarten-Bier', '#f6f3ea', 1795, 892, 1.35, 1.45, 'italic bold 56px Georgia');
      f.box(1480, 1950, 906, 1015, 0.06, 0xa8a69b);
      f.box(1490, 1588, 914, 1015, 0.08, 0x25282a);
      f.shop(1592, 1664, 930, 1012, 3, 2);
      f.shop(1676, 1910, 914, 985, 3, 6);
      f.part(f.X(1626), f.Y(922), 0.5, 2.6, 0.45, 0.9, 0x3a2f28);
      schild(f, 'MARKTPLATZ', '#e8d49a', f.X(1626), f.Y(922), 0.42, 0.97);
      let s = foto([-115.3, -120.45, -101.65, -131.35], -2.1, 16.7, [992, 1462, 440, 18]);
      for (let r of [
        [50, 83],
        [115, 149],
        [180, 214],
        [262, 299],
      ]) {
        s.box(1020, 1436, r[0] - 3, r[1] + 3, 0.05, 0xb9b6a9);
        s.win(gleich(1038, 1415, 10), 25, ...r, c, { n: 1, d: 0.07 });
        s.band(r[1] + 3, r[1] + 6, 0.16, c);
      }
      s.box(992, 1462, 304, 440, 0.06, 0xb7b5ab);
      s.schild('RESTAURANT MARKTPLATZ', '#63665f', 1228, 241, 1.5, 0.1, rund);
      s.schild('SCHÜTZENGARTENBIER', '#63665f', 1146, 318, 1.1, 0.12, rund);
      s.shop(1062, 1142, 340, 396, 3, 4);
      s.shop(1155, 1232, 340, 396, 3, 4);
      s.shop(1246, 1322, 340, 396, 3, 4);
      s.box(1350, 1452, 338, 440, 0.08, 0x25282a);
      s.shop(1008, 1048, 345, 436, 3, 1);
    }
    // ---- Marktplatz 25: Steinraster mit roten Feldern, Durchgang auf Pfeilern ----
    for (let [w, y, px, n] of [
      [[-165.3, -157.4, -191.6, -155.6], 0.25, [520, 970, 802, 640], 14],
      [[-163, -145.8, -165, -157.42], 0.25, [65, 432, 975, 655], 6],
    ]) {
      let f = foto(w, y, 10.75, px),
        c = 0xd9d5c8,
        [a, b] = px,
        s = (b - a) / n,
        o = n > 6,
        R = o
          ? [
              [648, 678],
              [698, 730],
            ]
          : [
              [675, 728],
              [766, 824],
            ],
        B = o
          ? [
              [683, 691],
              [735, 742],
            ]
          : [
              [736, 751],
              [833, 849],
            ];
      for (let i = 0; i < 2; i++) {
        f.win(gleich(a + s / 2, b - s / 2, n), s * 0.8, ...R[i], 0x3c4043, {
          n: 0,
          s: 0x2f3437,
          d: 0.02,
          glas: 0xc4d0d6,
        });
        for (let j = 0; j < n; j++)
          f.box(a + j * s + s * 0.09, a + j * s + s * 0.91, ...B[i], 0.04, 0x7c2a28);
      }
      for (let j = 0; j <= n; j++)
        f.box(a + j * s - s * 0.07, a + j * s + s * 0.07, px[3] + 2, o ? 750 : 860, 0.14, c);
      for (let p of o ? [641, 694, 750] : [659, 757, 858]) f.band(p - 2, p + 2, 0.17, c);
      f.part(0, f.H + 0.12, 0.7, f.l + 2.6, 0.26, 3.6, 0xdfdcd2);
      f.part(0, f.H + 0.28, 0.7, f.l + 2.7, 0.08, 3.7, 0x6d7274);
      let g = o ? [752, 801] : [866, 974],
        k = o ? 7 : 2;
      for (let j = 0; j < k; j++) {
        let l = a + (j * (b - a)) / k,
          r = l + (b - a) / k;
        f.shop(l + 4, r - 4, ...g, o ? [5, 3, 3, 3, 0, 5, 5][j] : 3, o ? 2 : 3);
        f.box(l - 4, l + 4, ...g, 0.3, c);
      }
      f.box(b - 4, b, ...g, 0.3, c);
    }
    // Unterer Graben 3: Verwaltungsbau der Helvetia mit Steinraster und zurückgesetztem Dachgeschoss
    {
      let f = foto([-161.9, -103.8, -181.3, -140.3], 0.8, 20.4, [990, 1470, 237, 38]),
        c = 0xdcd9ce,
        n = 21,
        s = 480 / n;
      for (let r of [
        [65, 86],
        [97, 118],
        [128, 149],
        [160, 181],
      ]) {
        f.win(gleich(990 + s / 2, 1470 - s / 2, n), s * 0.72, ...r, 0x8d8f8c, {
          n: 0,
          s: 0x565d62,
          d: 0.02,
          glas: 0xb4cad6,
        });
        f.box(990, 1470, r[1] + 2, r[1] + 5, 0.06, 0x6a7278);
        f.band(r[1] + 6, r[1] + 10, 0.16, c);
      }
      for (let i = 0; i <= n; i++) f.box(990 + i * s - 2, 990 + i * s + 2, 60, 187, 0.2, c);
      f.band(54, 61, 0.3, c);
      f.box(990, 1470, 41, 54, 0.04, 0x3d4448);
      for (let i = 0; i <= 10; i++) f.box(990 + i * 48 - 1, 990 + i * 48 + 1, 41, 54, 0.2, c);
      f.part(0, f.H + 0.15, 0.9, f.l + 2, 0.3, 3, 0xdfdcd2);
      f.box(990, 1470, 187, 237, 0.06, 0xc9c6bb);
      f.win(gleich(1014, 1446, 10), 38, 197, 235, 0x3c4043, { n: 2, s: 0x2f3437, d: 0.07, glas: 0xb4cad6 });
      f.schild('helvetia', '#2b3a66', 1230, 192.5, 0.6, 0.2);
    }
    // Übrige Wände dieser Häuser aus dem Baukasten
    for (let h of measured.houses)
      for (let w of h[6]) {
        let hand = HAND[h[0] + ':' + Math.round(h[2])] || HAND[h[0]];
        if (!hand?.platz) continue;
        let [x, z, u, v, base, eave, ridge, street, raised] = w,
          X = (x + u) / 2,
          Z = (z + v) / 2,
          l = hypot(u - x, v - z);
        if (hypot(X + 56.45, Z + 226.75) < 2.7) continue;
        if (
          fronten.some(([a, b, c, d]) => {
            let L = hypot(c - a, d - b),
              ux = (c - a) / L,
              uz = (d - b) / L,
              t = (X - a) * ux + (Z - b) * uz,
              q = Math.abs((X - a) * uz - (Z - b) * ux);
            return (
              q < 3.3 &&
              t > -0.7 &&
              t < L + 0.7 &&
              (Math.abs((u - x) * uz - (v - z) * ux) / (l || 1) < 0.5 || l < 2.8)
            );
          })
        )
          continue;
        let st = styleOf(w[10] || h[0]);
        facade(
          x,
          z,
          u,
          v,
          eave,
          1,
          { ...st, dormers: 0 },
          { base, ridge, street, raised, bare: true, corner: corner.get(w) },
          '',
          false,
        );
      }

    // ---- Rondelle: Marktpavillon von Paul Biegger, 1951. Neuneck mit schwebendem Blechdach über einem Band offener Felder ----
    {
      const X = -81,
        Z = -181.95,
        y = -2.38,
        a0 = 0.13,
        N = 9,
        blech = placed(plasterTex(14), 0x8b9193),
        unten = placed(plasterTex(10), 0xb9b8b0),
        dk = 0x3b4145,
        am = (r, k, h) => [X + r * sin(a0 + (k * 2 * PI) / N), y + h, Z + r * cos(a0 + (k * 2 * PI) / N)];
      // Vereinfachte Formen aus Vermessung und street.js entfernen
      const weg = (p) => p.every((q) => hypot(q[0] - X, q[2] - Z) < 10);
      for (let m of game.groups.keys()) if (m.userData.placed) carve(m, weg);
      marketClean = () => {
        for (let l of game.batches.values())
          for (let i = l.length - 1; i >= 0; i--) {
            let e = l[i][0].elements;
            if (hypot(e[12] - X, e[14] - Z) < 8.6 && !l[i][2]) l.splice(i, 1);
          }
        carve(shopGlass, (p) => p.every((q) => hypot(q[0] - X, q[2] - Z) < 10));
      };
      const dach = (m, r, h, s, g) => {
        for (let k = 0; k < N; k++)
          quad(
            m,
            am(r, k, h),
            am(r, k + 1, h),
            am(s, k + 1, g),
            am(s, k, g),
            (r + s) / 3,
            Math.abs(r - s) / 3,
          );
      };
      // Flugdach als Ring, innen das tiefere Zeltdach mit Oblicht
      dach(blech, 7.3, 3.46, 4.7, 3.3);
      dach(unten, 7.3, 3.34, 4.7, 3.18);
      dach(placed(null, 0x454c50), 7.3, 3.34, 7.3, 3.5);
      dach(placed(null, 0x454c50), 4.7, 3.18, 4.7, 3.34);
      dach(blech, 5.95, 2.52, 0.95, 2.98);
      dach(placed(null, 0xcfe2e6), 0.95, 3.05, 0.04, 3.42);
      dach(unten, 5.95, 2.3, 0.5, 2.3);
      for (let k = 0; k < N; k++)
        for (let j = 0; j < 7; j++) {
          let mix = (r, h) => {
            let A = am(r, k, h),
              B = am(r, k + 1, h);
            return A.map((v, i) => v + ((B[i] - v) * j) / 7);
          };
          rod('rondelle', mix(7.3, 3.49), mix(4.7, 3.33), 0.018, 0x5f676a);
          if (j % 2 == 0) rod('rondelle', mix(5.9, 2.55), mix(0.95, 3.01), 0.016, 0x5f676a);
        }
      // Neun Abteile: Schaufenster über dem Korpus, Schrift, Storen
      const ABTEILE = [
        ['NIL IMBISS', 3, '#7a5a22', '#f6e7bd', '#e9dcc0'],
        ['FIN JANG', 3, '#8c1d22', '#f7e3b0', '#b8322c'],
        ['FIN JANG', 3, '#8c1d22', '#f7e3b0', '#b8322c'],
        ['k kiosk', 0, '#1e4fa0', '#ffffff', '#f2c230'],
        ['SCHWYTER', 2, '', '', '#f1ece0'],
        ['FLATTIES', 3, '#1b1b1d', '#ea4b3c'],
        ['FLATTIES', 3, '#1b1b1d', '#ea4b3c'],
        [],
        ['NIL IMBISS', 3, '#7a5a22', '#f6e7bd', '#e9dcc0'],
      ];
      ABTEILE.forEach(([name, v, bg, fg, stoff], k) => {
        let [x, , z] = am(6, k, 0),
          [u, , w] = am(6, k + 1, 0),
          f = face(x, z, u, w, y, 'rondelle'),
          l = f.l,
          i = l - 0.55;
        f.lump(cyl, -l / 2, 1.2, 0, 0.13, 2.9, 0.13, dk);
        f.lump(cube, 0, 2.4, 0, l, 0.13, 0.16, dk);
        f.lump(cube, 0, 3.13, 0.02, l, 0.12, 0.18, dk);
        f.lump(cube, 0, -0.25, -0.06, l, 0.9, 0.16, 0x8b8a84);
        for (let e of [-1 / 6, 1 / 6]) f.lump(cube, e * l, 2.76, 0, 0.12, 0.66, 0.1, dk);
        for (let e of [-1, 0, 1])
          for (let s of [-1, 1])
            for (let t of [2.47, 3.06])
              f.lump(
                cube,
                (e * l) / 3 + s * (l / 6 - 0.14),
                t,
                0,
                0.2,
                0.12,
                0.08,
                dk,
                s * (t > 2.7 ? -0.7 : 0.7),
              );
        if (!name) {
          // Geschlossenes Scherengitter
          f.lump(cube, 0, 1.1, -0.5, i, 2.4, 0.06, 0x34393c);
          for (let j = -9; j < 10; j++)
            for (let s of [-1, 1])
              f.lump(cube, j * 0.19, 1.15, 0.02 + s * 0.015, 0.025, 2.3, 0.02, 0x8f9698, s * 0.085);
          for (let t of [0.1, 1.2, 2.25]) f.lump(cube, 0, t, 0.03, l - 0.2, 0.05, 0.05, 0x8f9698);
          return;
        }
        f.lump(
          cube,
          0,
          0.5,
          -0.05,
          l - 0.14,
          1,
          0.12,
          v == 2 ? 0xdfe2e0 : bg == '#1b1b1d' ? 0x232426 : 0xd3d6d4,
        );
        for (let j = 0; j < 19; j++)
          f.lump(
            cube,
            (j / 18 - 0.5) * (l - 0.3),
            0.5,
            0.02,
            0.05,
            0.94,
            0.04,
            bg == '#1b1b1d' ? 0x2f3134 : 0xb4b9b9,
          );
        f.lump(cube, 0, 1.04, -0.02, l - 0.1, 0.07, 0.62, v == 2 ? 0xb58a4e : 0xa9adab);
        f.quad(shopGlasses[v], -i / 2, i / 2, 1.05, 2.36, -0.42, l / 3.2, 0.8);
        for (let e of [-1, 1]) f.lump(cube, e * (l / 2 - 0.16), 1.7, -0.22, 0.12, 1.35, 0.42, 0xdcdedb);
        if (v == 2) {
          f.quad(glasT, -i / 2, i / 2, 1.08, 1.5, 0.2, 1, 1);
          for (let j = 0; j < 16; j++)
            f.lump(
              ball,
              (j / 15 - 0.5) * i * 0.94,
              1.2 + 0.12 * (j % 2),
              0.02 + 0.1 * ((j % 3) - 1),
              0.24,
              0.16,
              0.18,
              [0xc98a44, 0xb8742f, 0xdaa560][j % 3],
            );
          schild(f, 'SCHWYTER', '#ffffff', 0, 2.14, 0.46, 0.06, 'bold 60px Arial', '#b9652a');
        }
        if (bg) {
          f.lump(cube, 0, 2.77, 0.09, l - 0.1, 0.72, 0.06, new T.Color(bg).getHex());
          if (fg == '#ea4b3c') {
            schild(f, name, fg, 0.35, 2.78, 0.78, 0.13, 'bold italic 62px Arial');
            f.lump(ball, -1.35, 2.78, 0.13, 0.44, 0.48, 0.06, 0xf0c9a4);
            f.lump(ball, -1.35, 2.96, 0.15, 0.5, 0.2, 0.1, 0xea4b3c);
          } else schild(f, name, fg, 0, 2.78, 0.8, 0.13);
        }
        if (stoff) store(f, -l / 2 + 0.2, l / 2 - 0.2, 2.34, 2.02, 1.05, stoff, bg ? stoff : '#ffffff');
        else schild(f, 'FLATTIES  SMASH BURGER', fg, 0, 2.2, 0.3, -0.1, ARIAL, '#1b1b1d');
      });
      // Stehtische vor dem Burgerladen
      for (let [q, r] of [
        [5.3, 8.6],
        [6.1, 8.9],
        [6.8, 8.5],
      ]) {
        let [x, , z] = am(r, q, 0),
          h = G(x, z);
        lump('rondelle', cyl, x, h + 1.08, z, 0.72, 0.05, 0.72, 0x232527);
        for (let e of [-1, 1]) lump('rondelle', cube, x, h + 0.53, z, 0.05, 1.15, 0.05, 0x3a3f43, q, e * 0.3);
        lump('rondelle', cyl, x, h + 1.16, z, 0.08, 0.12, 0.08, 0xea4b3c);
        collisions.push([x, z, 0.4]);
      }
    }

    const halb = new T.TorusGeometry(0.84, 0.045, 6, 18, PI);
    // ---- Laternen mit zwei Glocken, Wegweiser, Poller ----
    for (let [x, z, a] of [
      [-71.8, -227.2, 0.5],
      [-60.6, -231.5, 0.1],
    ]) {
      let h = G(x, z),
        L = (g, m, t, w, e, d, c, tl) =>
          lump('bohl', g, x + m * cos(a), h + t, z - m * sin(a), w, e, d, c, a, tl),
        c = 0x4d5a5c;
      L(cyl, 0, 0.35, 0.3, 0.7, 0.3, c);
      L(cyl, 0, 2.3, 0.13, 4.2, 0.13, c);
      L(halb, 0, 3.95, 1, 1, 1, c);
      L(ball, 0, 4.95, 0.16, 0.3, 0.16, c);
      for (let e of [-1, 1]) {
        L(cube, e * 0.42, 3.95, 0.84, 0.06, 0.06, c);
        L(cyl, e * 0.84, 3.85, 0.05, 0.3, 0.05, c);
        L(cone, e * 0.84, 3.62, 0.5, 0.26, 0.5, c);
        L(cyl, e * 0.84, 3.42, 0.4, 0.2, 0.4, 0xfff1cf);
      }
      collisions.push([x, z, 0.2]);
    }
    for (let [x, z, a] of [
      [-67.4, -176.6, 0.9],
      [-57.2, -196.4, 0.2],
      [18.6, -199.8, 1.8],
    ]) {
      let h = G(x, z),
        f = face(x - 0.3 * cos(a), z + 0.3 * sin(a), x + 0.3 * cos(a), z - 0.3 * sin(a), h, 'bohl');
      f.lump(cube, 0, 1.25, 0, 0.56, 2.5, 0.16, 0x2a2022);
      for (let e of [-1, 1]) f.lump(cube, e * 0.31, 1.3, 0, 0.07, 2.75, 0.2, 0xc8262c);
      f.lump(cube, 0, 2.64, 0, 0.62, 0.07, 0.2, 0xc8262c);
      ['Marktplatz', 'Kloster', 'Bahnhof', 'Museen', 'Spisergasse'].forEach((t, i) => {
        for (let g of [
          f,
          face(x + 0.3 * cos(a), z - 0.3 * sin(a), x - 0.3 * cos(a), z + 0.3 * sin(a), h, 'bohl'),
        ])
          schild(g, t, '#ffffff', 0, 2.25 - i * 0.26, 0.19, 0.1, '56px Arial', '', 0.5);
      });
      collisions.push([x, z, 0.35]);
    }
    for (let [x, z] of [
      [-74.6, -225.2],
      [-77.4, -221.8],
      [-69.6, -229.4],
      [-58.9, -228.9],
    ]) {
      lump('bohl', cyl, x, G(x, z) + 0.4, z, 0.36, 0.84, 0.36, 0xb3b0a6);
      lump('bohl', ball, x, G(x, z) + 0.82, z, 0.36, 0.22, 0.36, 0xb3b0a6);
      collisions.push([x, z, 0.2]);
    }

    // ---- Gleise, Perrons, Randsteine ----
    const clip = (p, a, b) => p.filter((q) => q[0] >= a && q[0] <= b),
      between = (p, a, b) => {
        let o = [];
        for (let i = 1; i < p.length; i++) {
          let [x, z] = p[i - 1],
            [u, v] = p[i],
            l = Math.ceil(hypot(u - x, v - z) / 1.6);
          for (let k = 0; k < l; k++) {
            let X = x + ((u - x) * k) / l;
            if (X >= a && X <= b) o.push([X, z + ((v - z) * k) / l]);
          }
        }
        return o;
      };
    const shift = (p, d) =>
      p.map(([x, z], i) => {
        let [a, b] = p[Math.max(0, i - 1)],
          [c, e] = p[Math.min(p.length - 1, i + 1)],
          l = hypot(c - a, e - b) || 1;
        return [x - ((e - b) / l) * d, z + ((c - a) / l) * d];
      });
    // Gleismitten der Appenzeller Bahnen von West nach Ost (OSM 100053220, 996351915, 225000504)
    const south = [
        [-337.6, -109],
        [-324.9, -116.4],
        [-290.8, -135.1],
        [-268, -145.5],
        [-246.5, -153.8],
        [-230.1, -157.5],
        [-207.8, -160],
        [-178.6, -162.5],
        [-161.7, -163.4],
        [-152.5, -164.8],
        [-145.1, -167],
        [-136.4, -171.6],
        [-131.1, -175],
        [-120.9, -182.5],
        [-93.9, -199.8],
        [-88.1, -202.6],
        [-81.2, -206.1],
        [-75.3, -208],
        [-65.9, -209.5],
        [-55.5, -210.2],
        [-4.6, -212.9],
        [14.2, -213.5],
        [18.8, -213.3],
        [25.3, -212.7],
        [38.4, -208.8],
        [57.3, -203.5],
        [67.8, -199.6],
        [72.6, -197.4],
        [78.1, -194],
        [82.5, -190.5],
        [86.5, -186.5],
        [121.7, -145.8],
        [137.6, -127.1],
        [155.6, -104.5],
        [168.9, -84.4],
        [178.2, -67.4],
        [184.3, -53.2],
        [190.6, -33.5],
        [198.2, -3.1],
        [202.7, 9.9],
      ],
      north = [
        [-339.3, -111.3],
        [-326.3, -118.9],
        [-292.2, -137.8],
        [-269.2, -148.2],
        [-247.4, -156.7],
        [-230.5, -160.3],
        [-207.4, -162.8],
        [-176.7, -165.3],
        [-158, -166.7],
        [-149.1, -168.8],
        [-142.6, -171.6],
        [-132, -177.9],
        [-122.5, -185],
        [-95.5, -202.3],
        [-82.7, -208.8],
        [-74.8, -211.4],
        [-66.3, -213],
        [-55.7, -213.8],
        [-36.4, -215.1],
        [7.9, -216.9],
        [20, -217.1],
        [31.1, -215.9],
        [37.8, -213.7],
        [48.1, -209.6],
        [58.2, -206.4],
        [74.1, -200.9],
        [81.1, -197.9],
        [86.7, -194],
        [91.7, -188.8],
        [96.4, -182.7],
        [115.7, -157.2],
        [150.4, -116.2],
        [167.7, -95.4],
        [180.5, -78],
        [188.8, -62.5],
        [195.4, -47.1],
        [204.1, -21.8],
        [209, -6.7],
      ];
    const onGround = (m, o) => {
      m.userData = { ground: true };
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = o;
      return m;
    };
    const track = onGround(
      mat(
        tex(256, 64, (g, f) => {
          f(0, 0, 256, 64, '#63625e');
          grain(g, 26);
          for (let X of [44, 202]) {
            f(X - 7, 0, 24, 64, '#4b4a47');
            f(X, 0, 10, 64, '#b9bcbd');
            f(X + 2, 0, 4, 64, '#dfe2e2');
            f(X + 10, 0, 5, 64, '#1f1f1f');
          }
        }),
      ),
      -6,
    );
    const slabs = onGround(
        mat(
          tex(512, 512, (g, f) => {
            f(0, 0, 512, 512, '#8f8c86');
            for (let y = 0; y < 8; y++)
              for (let x = -1; x < 5; x++) {
                let r = dice(y * 9 + x + 50),
                  l = 164 + r() * 20;
                f(
                  x * 128 + (y % 2) * 64 + 1,
                  y * 64 + 1,
                  126,
                  62,
                  `rgb(${l | 0},${(l - 4) | 0},${(l - 11) | 0})`,
                );
              }
            grain(g, 20);
          }),
        ),
        -5,
      ),
      yellow = onGround(mat(null, 0xd6a92c), -7);
    function ribbon(m, p, w, y, k) {
      let a = shift(p, -w / 2),
        b = shift(p, w / 2),
        s = 0;
      for (let i = 1; i < p.length; i++) {
        let e = s + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / k,
          A = [a[i - 1][0], y, a[i - 1][1]],
          B = [b[i - 1][0], y, b[i - 1][1]],
          C = [b[i][0], y, b[i][1]],
          D = [a[i][0], y, a[i][1]];
        tri(m, A, B, C, [0, s, 1, s, 1, e]);
        tri(m, A, C, D, [0, s, 1, e, 0, e]);
        s = e;
      }
    }
    function kerb(p, h = 0.26, c = 0xb5b1a8) {
      for (let i = 1; i < p.length; i++) {
        let [x, z] = p[i - 1],
          [u, v] = p[i],
          X = (x + u) / 2,
          Z = (z + v) / 2;
        put('part', X, G(X, Z) + 0.05, Z, atan2(z - v, u - x), hypot(u - x, v - z) + 0.04, h, 0.32, c);
      }
    }
    ribbon(track, south, 1.62, 0.02, 1.6);
    ribbon(track, north, 1.62, 0.02, 1.6);
    // Fahrbahn zwischen den Perrons
    {
      let sample = (p, n) => {
        let L = [0];
        for (let i = 1; i < p.length; i++)
          L.push(L[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
        return Array.from({ length: n + 1 }, (_, k) => {
          let t = (L.at(-1) * k) / n,
            i = 1;
          while (i < L.length - 1 && L[i] < t) i++;
          let q = (t - L[i - 1]) / (L[i] - L[i - 1]);
          return [0, 1].map((j) => p[i - 1][j] + (p[i][j] - p[i - 1][j]) * q);
        });
      };
      let a = sample(shift(clip(south, -210, 80), 1.7), 70),
        b = sample(shift(clip(north, -210, 80), -1.7), 70);
      for (let i = 1; i < a.length; i++)
        quad(
          street,
          [a[i - 1][0], 0, a[i - 1][1]],
          [a[i][0], 0, a[i][1]],
          [b[i][0], 0, b[i][1]],
          [b[i - 1][0], 0, b[i - 1][1]],
          1,
          2,
        );
    }
    // Perron am Bohl, Mittelperron, Trottoirkanten
    {
      let edge = shift(between(south, -54, 9), 1.5);
      for (let i = 1; i < edge.length; i++) {
        let [x, z] = edge[i - 1],
          [u, v] = edge[i];
        quad(slabs, [x, 0.012, -200.4], [u, 0.012, -200.4], [u, 0.012, v], [x, 0.012, z], (u - x) / 4, 2.4);
      }
      kerb(edge);
      kerb([
        [-54, -200.4],
        [-54.2, edge[0][1]],
      ]);
      kerb(
        between(
          [
            [-54, -200.3],
            [9, -200.3],
          ],
          -60,
          20,
        ),
        0.14,
      );
      let a = shift(between(north, -52, 10), -1.5),
        b = shift(between(north, -52, 10), -2.7);
      for (let i = 1; i < a.length; i++)
        quad(
          slabs,
          [a[i - 1][0], 0.012, a[i - 1][1]],
          [a[i][0], 0.012, a[i][1]],
          [b[i][0], 0.012, b[i][1]],
          [b[i - 1][0], 0.012, b[i - 1][1]],
          0.4,
          0.3,
        );
      kerb(a);
      kerb(b);
      kerb([a[0], b[0]]);
      kerb([a.at(-1), b.at(-1)]);
      kerb(
        between(
          [
            [-76, -217.3],
            [-67, -218.9],
            [-49, -219.9],
            [-23, -221.9],
            [4, -222.9],
            [12, -222.9],
          ],
          -80,
          20,
        ),
      );
      kerb(shift(between(north, -138, -90), -2.6));
      kerb(shift(between(south, -132, -88), 2.6));
    }
    // Gelbe Fussgängerstreifen
    for (let [x, z, u, v, n] of [
      [-77.5, -215.6, -75.2, -204.8, 9],
      [-145, -175.6, -139.6, -164.6, 10],
      [14.4, -219.6, 14.4, -210.6, 8],
    ])
      for (let i = 0; i < n; i++) {
        let X = x + ((u - x) * (i + 0.5)) / n,
          Z = z + ((v - z) * (i + 0.5)) / n,
          a = atan2(-(u - x), v - z),
          dx = cos(a) * 1.9,
          dz = sin(a) * 1.9,
          ex = ((u - x) / n) * 0.24,
          ez = ((v - z) / n) * 0.24;
        quad(
          yellow,
          [X - dx - ex, 0.03, Z - dz - ez],
          [X - dx + ex, 0.03, Z - dz + ez],
          [X + dx + ex, 0.03, Z + dz + ez],
          [X + dx - ex, 0.03, Z + dz - ez],
          1,
          1,
        );
      }
    // Fahrdrähte über beiden Gleisen mit Querseilen
    {
      let wire = (a, b, r = 0.015) => rod('draht', a, b, r, 0x26292b);
      for (let p of [south, north]) {
        let q = clip(p, -215, 125);
        for (let o of [0, 0.62])
          for (let i = 1, s = shift(q, o); i < s.length; i++)
            wire([s[i - 1][0], G(...s[i - 1]) + 5.75, s[i - 1][1]], [s[i][0], G(...s[i]) + 5.75, s[i][1]]);
      }
      for (let [x, z, u, v] of [
        [-60, -191, -58, -226.5],
        [-35, -190.5, -35, -225.8],
        [-8, -192, -8, -225.6],
        [12, -192.6, 20.9, -224.6],
        [38, -205.8, 42, -233],
        [-148, -180.2, -142, -160],
        [-122, -196.6, -113, -181.5],
        [-99, -211.6, -91, -193.5],
      ])
        wire([x, G(x, z) + 8.2, z], [u, G(u, v) + 8.2, v], 0.013);
      for (let [x, z] of [
        [-142, -160],
        [-113, -181.5],
        [-91, -193.5],
      ]) {
        lump('draht', cyl, x, G(x, z) + 4.2, z, 0.2, 8.6, 0.2, 0x59605f);
        collisions.push([x, z, 0.16]);
      }
    }

    // ---- Geschwungenes Dach der Haltestelle Bohl: Bogen, Rippen, Glas, Windschutz mit Bank ----
    {
      const N = 34,
        W = 0xf1f3ee,
        glass = glasT,
        weiss = placed(null, W);
      let sn = (t) => sin(PI * t),
        X = (t) => -37.3 + 32.2 * t,
        zs = (t) => -204 - 1.5 * t + 2.95 * sn(t),
        zn = (t) => -208.8 - 1.4 * t,
        y = (t) => G(X(t), -206),
        beam = (t) => [X(t), y(t) + 2.35 + 0.6 * sn(t), zs(t)],
        arch = (t) => [X(t), y(t) + 2.35 + 3.1 * sn(t), zs(t) + 0.25 * sn(t)],
        free = (t) => [X(t) - 1.1 * (1 - t) + 0.9 * t, y(t) + 2.75 + 1.75 * sn(t), zn(t)];
      let tube = (fn, r) =>
        mesh(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => V(...fn(i / 16)))),
            40,
            r,
            7,
          ),
          mat(null, W),
        );
      tube(beam, 0.14);
      tube(arch, 0.19);
      tube(free, 0.06);
      for (let i = 0; i <= N; i++) {
        let t = i / N;
        rod('bohl', beam(t), free(t), 0.05, W);
        if (i > 1 && i < N - 1 && i % 2 == 0) {
          let [x, y, z] = beam(t),
            [u, v, w] = arch(t),
            n = (t - 0.5) * 0.5;
          for (let e of [-0.06, 0.06])
            quad(
              weiss,
              [x - 0.1, y, z + e],
              [x + 0.1, y, z + e],
              [u + n + 0.27, v, w + e],
              [u + n - 0.27, v, w + e],
              1,
              1,
            );
          for (let e of [-1, 1])
            quad(
              weiss,
              [x + e * 0.1, y, z - 0.06],
              [x + e * 0.1, y, z + 0.06],
              [u + n + e * 0.27, v, w + 0.06],
              [u + n + e * 0.27, v, w - 0.06],
              1,
              1,
            );
        }
        if (i < N) {
          let q = (i + 1) / N;
          quad(glass, beam(t), beam(q), free(q), free(t), 1, 1);
        }
      }
      for (let t of [0, 1]) {
        let [a, b, c] = beam(t);
        rod('bohl', [a, y(t) - 0.1, c], [a, b + 0.1, c], 0.16, W, cyl);
        lump('bohl', cyl, a, y(t) + 0.06, c, 0.8, 0.14, 0.8, 0xb9bbb6);
        collisions.push([a, c, 0.32]);
      }
      // Windschutz, in der Mitte offen
      for (let i = 1; i < N; i++) {
        let t = i / N,
          q = (i + 1) / N,
          [a, b, c] = beam(t),
          open = i > 15 && i < 19;
        if (i < 16 || i > 18) {
          rod('bohl', [a, y(t), c - 0.35], [a, y(t) + 1.2, c + 0.12], 0.06, W);
          rod('bohl', [a, y(t) + 1.2, c + 0.12], [a, b, c], 0.06, W);
          collisions.push([a, c - 0.1, 0.34]);
        }
        if (!open && i < N - 1 && i != 15) {
          let [d, e, f] = beam(q);
          quad(
            glass,
            [a, y(t) + 0.3, c - 0.2],
            [d, y(q) + 0.3, f - 0.2],
            [d, y(q) + 1.25, f + 0.1],
            [a, y(t) + 1.25, c + 0.1],
            1,
            1,
          );
          quad(glass, [a, y(t) + 1.25, c + 0.1], [d, y(q) + 1.25, f + 0.1], [d, e, f], [a, b, c], 1, 1);
          lump(
            'bohl',
            cube,
            (a + d) / 2,
            y(t) + 0.46,
            (c + f) / 2 - 0.62,
            hypot(d - a, f - c) + 0.02,
            0.07,
            0.42,
            0xe8e9e3,
            atan2(c - f, d - a),
          );
          lump(
            'bohl',
            cube,
            (a + d) / 2,
            y(t) + 0.2,
            (c + f) / 2 - 0.6,
            0.08,
            0.44,
            0.3,
            W,
            atan2(c - f, d - a),
          );
        }
      }
    }
    // Anzeigen, Automaten, Abfalleimer
    const board = placed(
      tex(512, 384, (g, f) => {
        f(0, 0, 512, 384, '#141b2b');
        f(0, 318, 512, 66, '#b0213c');
        g.fillStyle = '#fff';
        g.font = 'bold 44px Arial';
        g.fillText('Marktplatz Bohl', 20, 366);
        g.font = '30px Arial';
        [
          ['1', 'Stephanshorn', "2'"],
          ['2', 'Guggeilen', "4'"],
          ['3', 'Heiligkreuz', "5'"],
          ['4', 'Wolfganghof', "7'"],
          ['5', 'Rotmonten', "8'"],
          ['21', 'Trogen', "9'"],
          ['21', 'Appenzell', "12'"],
        ].forEach(([a, b, c], i) => {
          g.fillStyle = '#ffd36a';
          g.fillText(a, 20, 42 + i * 41);
          g.fillText(b, 90, 42 + i * 41);
          g.fillText(c, 440, 42 + i * 41);
        });
      }),
    );
    function stopSign(x, z, a) {
      let y = G(x, z);
      lump('bohl', cyl, x, y + 2, z, 0.16, 4, 0.16, 0x4b5156);
      lump('bohl', cube, x + 0.75 * cos(a), y + 3.25, z - 0.75 * sin(a), 1.6, 1.24, 0.14, 0x22283a, a);
      for (let e of [1, -1]) {
        let p = (m, h) => [
          x + (0.75 + m * e) * cos(a) + 0.085 * e * sin(a),
          y + 3.25 + h,
          z - (0.75 + m * e) * sin(a) + 0.085 * e * cos(a),
        ];
        quad(board, p(-0.77, -0.58), p(0.77, -0.58), p(0.77, 0.58), p(-0.77, 0.58), 1, 1);
      }
      collisions.push([x, z, 0.18]);
    }
    stopSign(4.6, -209.3, PI / 2);
    stopSign(-43.5, -208.2, PI / 2);
    stopSign(-19, -208.9, PI / 2);
    stopSign(-45.4, -221.6, -PI / 2);
    stopSign(-2, -223.6, -PI / 2);
    for (let [x, z] of [
      [-40.6, -205.4],
      [-2.6, -206.6],
    ]) {
      let y = G(x, z);
      lump('bohl', cube, x, y + 1, z, 0.9, 1.9, 0.7, 0xb3202c, 0.05);
      lump('bohl', cube, x, y + 1.35, z - 0.37, 0.6, 0.6, 0.04, 0x23303a, 0.05);
      lump('bohl', cube, x + 1.5, y + 1.25, z, 1.25, 2.1, 0.16, 0x3a4044, 1.3);
      lump('bohl', cube, x + 1.5, y + 1.3, z, 1.05, 1.8, 0.2, 0xdfe3da, 1.3);
      collisions.push([x, z, 0.55], [x + 1.5, z, 0.35]);
    }
    for (let [x, z] of [
      [6.6, -208.6],
      [-46, -206.5],
      [-48.5, -221.4],
      [12.8, -224.6],
      [-62.7, -225.4],
      [-83.5, -219],
      [-71, -124.1],
      [-61, -142.5],
    ]) {
      let y = G(x, z);
      lump('bohl', cyl, x, y + 0.5, z, 0.44, 1, 0.44, 0xa9aeb0);
      lump('bohl', cyl, x, y + 1.02, z, 0.48, 0.06, 0.48, 0x6d7375);
      collisions.push([x, z, 0.26]);
    }

    // ---- Vadian-Denkmal, Blick gegen Süden ----
    {
      const X = -65,
        Z = -138.1,
        R = 0.446,
        y = G(X, Z) - 0.05,
        gr = 0x8f7668,
        gl = 0x9a8c7e,
        br = 0x527a68,
        bd = 0x3b5a4d,
        at = (m, h, d) => [X + m * cos(R) + d * sin(R), y + h, Z - m * sin(R) + d * cos(R)],
        L = (g, m, h, d, w, t, e, c, tilt, nod) =>
          lump('vadian', g, ...at(m, h, d), w, t, e, c, R, tilt, nod),
        J = (a, b, r, c = br) => rod('vadian', at(...a), at(...b), r, c, cyl);
      for (let [k, h, w, t, c] of [
        [0.94, 0.3, 4.3, 0.62, gr],
        [1, 0.86, 2.95, 0.5, gr],
        [0.74, 1.36, 2.9, 0.5, gr],
        [1, 1.66, 2.2, 0.12, gl],
        [0.93, 2.6, 2.05, 1.8, gr],
        [1, 3.56, 2.15, 0.14, gl],
        [1, 3.74, 2.5, 0.22, gr],
        [0.78, 4.05, 2.3, 0.42, gl],
        [1, 4.33, 1.75, 0.16, bd],
      ])
        L(stump(k), 0, h, 0, w, t, w, c);
      let f = at(0, 2.95, 1.03);
      {
        let o = mesh(
          new T.PlaneGeometry(1.6, 0.75),
          letters('VADIAN 1484–1551', '#d9b25a', 'bold 58px Georgia'),
          ...f,
        );
        o.rotation.order = 'YXZ';
        o.rotation.y = R;
        o.rotation.x = -0.04;
        o.castShadow = false;
      }
      // Mantel mit Falten, Wams, Ärmel, Barett, Buch
      let pr = [
          [0.5, 0.5],
          [0.64, 0.52],
          [0.6, 1],
          [0.55, 1.5],
          [0.5, 1.85],
          [0.55, 2.2],
          [0.5, 2.45],
          [0.24, 2.6],
          [0.13, 2.7],
        ],
        rows = pr.length,
        n = 40,
        P = [],
        I = [];
      for (let i = 0; i < rows; i++)
        for (let j = 0; j <= n; j++) {
          let a = (j / n) * 2 * PI,
            k = 1 + (i < 5 ? 0.07 : 0.02) * cos(a * 13),
            r = pr[i][0] * k;
          P.push(r * sin(a) * 1.02, pr[i][1], r * cos(a) * 0.76);
        }
      for (let i = 1; i < rows; i++)
        for (let j = 0; j < n; j++) {
          let a = (i - 1) * (n + 1) + j,
            b = i * (n + 1) + j;
          I.push(a, a + 1, b + 1, a, b + 1, b);
        }
      let g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      let o = mesh(g, mat(null, br), X, y + 4.4, Z);
      o.rotation.y = R;
      o.material.roughness = 0.6;
      for (let e of [-1, 1]) {
        J([e * 0.2, 4.4, 0.12], [e * 0.2, 5.05, 0.05], 0.11, bd);
        L(ball, e * 0.2, 4.47, 0.24, 0.22, 0.16, 0.46, bd);
        L(ball, e * 0.5, 6.65, 0, 0.5, 0.6, 0.55, br);
      }
      L(ball, 0, 5.75, -0.2, 1.25, 2.3, 0.6, bd);
      J([-0.58, 6.6, 0.05], [-0.98, 6.3, 0.38], 0.15);
      J([-0.95, 6.32, 0.36], [-1.35, 6.42, 0.72], 0.11);
      L(ball, -1.42, 6.45, 0.78, 0.2, 0.12, 0.26, br);
      J([0.58, 6.6, 0.02], [0.74, 6.02, 0.1], 0.16);
      J([0.74, 6, 0.1], [0.6, 5.72, 0.45], 0.11);
      L(cube, 0.7, 5.66, 0.5, 0.16, 0.46, 0.36, bd, 0.25);
      L(ball, 0, 7.3, 0.04, 0.34, 0.44, 0.36, br);
      L(cone, 0, 7.05, 0.17, 0.26, 0.36, 0.2, bd, PI);
      L(cyl, 0, 7.5, 0.02, 0.86, 0.07, 0.86, bd, 0.05);
      L(ball, 0, 7.55, 0, 0.56, 0.26, 0.56, bd);
      for (let a of [-1.1, 1.1])
        for (let b of [-1.1, 1.1]) {
          let [u, , v] = at(a, 0, b);
          collisions.push([u, v, 1.05]);
        }
      collisions.push([X, Z, 1.7]);
    }

    // ---- Die sieben Stände des täglichen Markts, Bänke, Schirme, Veloständer (nach den Grundformen aus street.js) ----
    marketFurniture = () => {
      marketClean();
      let c = [0x3f8a4a, 0xb64967, 0xd9ad2e, 0xaa3337, 0x375375];
      [
        [-138.6, -158.5],
        [-133.1, -161.4],
        [-122.2, -167.2],
        [-116.7, -170.1],
        [-105.8, -176],
        [-129.9, -155.2],
        [-108, -166.9],
      ].forEach(([x, z], i) => stall(x, z, 0.49, i % 4, c[i % 5]));
      // Sitzbänke: an den Brunnen nach OSM, unter den Bäumen frei gesetzt
      for (let [x, z, a] of [
        [33.3, -154.6, 2.3],
        [33.2, -149.7, 0.5],
        [28, -150.1, -1],
        [28.2, -154.9, -2.6],
        [-51.9, -117.6, 2.2],
        [-54.8, -118.1, -2.7],
        [-56.9, -114.3, -1.2],
        [-53.3, -112.8, 0.2],
        [-69.3, -140.2, 1.2],
        [-65.3, -146.6, 1.3],
        [-75, -136.3, -0.6],
        [-67, -158.8, 1.3],
        [-93.4, -129.2, 0.5],
      ]) {
        let y = G(x, z),
          q = (m, h, d, w, t, e, k) =>
            lump(
              'bank2',
              cube,
              x + m * cos(a) + d * sin(a),
              y + h,
              z - m * sin(a) + d * cos(a),
              w,
              t,
              e,
              k,
              a,
            );
        for (let i = 0; i < 4; i++) q(0, 0.47, -0.18 + i * 0.13, 1.8, 0.05, 0.1, 0x8a6242);
        for (let i = 0; i < 3; i++) q(0, 0.62 + i * 0.13, -0.27 - i * 0.03, 1.8, 0.09, 0.05, 0x8a6242);
        for (let e of [-1, 1]) {
          q(e * 0.7, 0.23, 0, 0.07, 0.46, 0.42, 0x33383a);
          q(e * 0.7, 0.7, -0.25, 0.06, 0.5, 0.05, 0x33383a);
        }
        collisions.push([x, z, 0.5]);
      }
      for (let [x, z] of [
        [-46, -194],
        [-41.5, -194.3],
        [-37, -194.6],
        [-32.5, -194.9],
      ])
        terrasse(x, z, true, 0xf3f1ea, true);
      // Gedeckter Veloständer neben dem Warenhaus
      {
        let a = face(15, -186.4, 18.8, -169.2, G(17, -178), 'velo');
        for (let j = 0; j <= 4; j++) {
          let m = (j / 4 - 0.5) * 16.4;
          a.part(m, 1.25, -0.95, 0.08, 2.5, 0.08, 0x2b2e30);
          a.part(m, 1.25, 0.95, 0.08, 2.5, 0.08, 0x2b2e30);
        }
        a.part(0, 2.55, 0, 17.2, 0.12, 2.3, 0x2b2e30);
        a.part(0, 0.5, 0, 16.4, 0.06, 0.06, 0x8f9496);
        for (let j = 0; j < 8; j++) {
          let [x, , z] = a.pt((j - 3.5) * 1.9, 0, 0);
          cycle(x, z, a.rot + PI / 2 + 0.1 * ((j % 3) - 1));
          collisions.push([x, z, 0.6]);
        }
      }
      flushLumps();
    };
  }
}
