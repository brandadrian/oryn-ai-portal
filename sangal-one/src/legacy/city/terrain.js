// SANGAL ONE · Gelände: Höhe an jeder Stelle und Auflegen von Flächen
import * as T from 'three';
import { game } from '../core/state.js';
import { measured } from '../core/loaded-data.js';
import { S, abbeyPaving, floor, grass, hypot, mesh, square, stone, street } from '../core/renderer.js';

export function footprint(X, Z) {
  let {
      area: [x0, , z0],
      foot,
    } = measured,
    i = Math.floor((X - x0) * 4),
    j = Math.floor((Z - z0) * 4);
  return i >= 0 && j >= 0 && i < foot.w && j < foot.h && foot.grid[j * foot.w + i] === 1;
}
// Dreiecke auf das Gelände legen, grosse Flächen dafür unterteilen
export function drape(v, t, split) {
  let V = [],
    U = [];
  let add = (a, b, c, p, q, r, n) => {
    let l = [
        hypot(a[0] - b[0], a[2] - b[2]),
        hypot(b[0] - c[0], b[2] - c[2]),
        hypot(c[0] - a[0], c[2] - a[2]),
      ],
      m = Math.max(...l);
    if (split && m > 3 && n < 14) {
      let mid = (s, e) => s.map((w, i) => (w + e[i]) / 2);
      if (m == l[0]) {
        let d = mid(a, b),
          s = mid(p, q);
        add(a, d, c, p, s, r, n + 1);
        add(d, b, c, s, q, r, n + 1);
      } else if (m == l[1]) {
        let d = mid(b, c),
          s = mid(q, r);
        add(a, b, d, p, q, s, n + 1);
        add(a, d, c, p, s, r, n + 1);
      } else {
        let d = mid(c, a),
          s = mid(r, p);
        add(a, b, d, p, q, s, n + 1);
        add(d, b, c, s, q, r, n + 1);
      }
      return;
    }
    for (let w of [a, b, c]) V.push(w[0], w[1] + game.ground(w[0], w[2]) + (split ? 0.05 : 0), w[2]);
    U.push(...p, ...q, ...r);
  };
  for (let i = 0, k = 0; i < v.length; i += 9, k += 6)
    add(
      v.slice(i, i + 3),
      v.slice(i + 3, i + 6),
      v.slice(i + 6, i + 9),
      t.slice(k, k + 2),
      t.slice(k + 2, k + 4),
      t.slice(k + 4, k + 6),
      0,
    );
  return [V, U];
}
export function setup() {
  game.ground = function ground(X, Z) {
    if ((X < -345 || X > 225 || Z < -415 || Z > 254) && measured.districtsReady) {
      let h = game.districtGround(X, Z);
      if (h !== null) return h;
    }
    let {
        area: [x0, , z0],
        step,
        nx,
        nz,
        terrain: h,
      } = measured,
      i = Math.min(Math.max((X - x0) / step, 0), nx - 1.001),
      j = Math.min(Math.max((Z - z0) / step, 0), nz - 1.001),
      a = Math.floor(i),
      b = Math.floor(j),
      u = i - a,
      v = j - b,
      k = b * nx + a;
    return u + v <= 1
      ? h[k] + (h[k + 1] - h[k]) * u + (h[k + nx] - h[k]) * v
      : h[k + nx + 1] + (h[k + nx] - h[k + nx + 1]) * (1 - u) + (h[k + 1] - h[k + nx + 1]) * (1 - v);
  };
  {
    let {
        area: [x0, , z0],
        step,
        nx,
        nz,
        terrain: h,
      } = measured,
      g = new T.BufferGeometry(),
      p = new Float32Array(nx * nz * 3),
      uv = new Float32Array(nx * nz * 2),
      tiles = {};
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        let k = j * nx + i,
          X = x0 + i * step,
          Z = z0 + j * step;
        p.set([X, h[k], Z], k * 3);
        uv.set([X / 1600, -Z / 1600], k * 2);
        if (i < nx - 1 && j < nz - 1)
          (tiles[(i >> 5) + ',' + (j >> 5)] ||= []).push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
      }
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(Object.values(tiles).flat());
    g.computeVertexNormals();
    // In Kacheln, damit nur gezeichnet wird, was im Bild ist
    for (let ix of Object.values(tiles)) {
      let t = new T.BufferGeometry();
      for (let k of ['position', 'normal', 'uv']) t.setAttribute(k, g.attributes[k]);
      t.setIndex(ix);
      let b = new T.Box3(),
        v = new T.Vector3();
      for (let i of ix) b.expandByPoint(v.fromBufferAttribute(g.attributes.position, i));
      t.boundingSphere = b.getBoundingSphere(new T.Sphere());
      let o = mesh(t, stone);
      o.castShadow = false;
    }
    floor.position.y = -12;
    S.remove(square);
    for (let m of [street, grass, abbeyPaving]) {
      m.polygonOffset = true;
      m.polygonOffsetFactor = m.polygonOffsetUnits = m == abbeyPaving ? -1 : -3;
    }
  }
}
