// SANGAL ONE · Football ground in Winkeln. Drawn by world/places/stadium/, content in content/2027/stadium.json
// The helpers place… below are still used by places.js, churches.js and university.js
import * as T from 'three';
import { PI, atan2, cos, hypot, mesh, sin } from '../../core/renderer.js';
import { content } from '../../core/loaded-data.js';
import { dice, put } from '../facades.js';
import { QUARTER_HOUSES, boxMat, landmark } from '../district-build.js';
import { districts } from '../districts.js';
import { bodyGeo, shirtGeo, trousers } from '../../people/people.js';
import { placeTools } from '../place-tools.js';
import { HOUSE, STADIUM_TILES, Stadium, WESTCENTER } from '../../../world/places/stadium/stadium';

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
  QUARTER_HOUSES[HOUSE] = { hide: true };
  QUARTER_HOUSES[WESTCENTER] = { wall: 0x8ea6b6, roof: 0x6c767c };
  const stadium = new Stadium(
    {
      grid: () => districts,
      squad: () => ({ body: bodyGeo, shirt: shirtGeo, trousers, material: boxMat }),
      randomFor: (id) => dice(id),
    },
    content.stadium,
  );
  for (const key of STADIUM_TILES)
    landmark(key, (tile, group, batch) => stadium.draw(placeTools(), batch, tile, group));
}
