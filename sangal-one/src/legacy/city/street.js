// SANGAL ONE · Brunnen, Bänke, Marktstände, Velos; am Ende alles auf das Gelände stellen und bündeln
import * as T from 'three';
import { game } from '../core/state.js';
import {
  PI,
  S,
  abbeyPaving,
  atan2,
  box,
  cos,
  cube,
  grass,
  hypot,
  mat,
  mesh,
  pick,
  quad,
  rand,
  shade,
  sin,
  street,
  tex,
  tri,
} from '../core/renderer.js';
import { collisions, plantTrees } from './trees.js';
import { awning, leafGeo, patch, produce, slat } from '../core/parts.js';
import { buildFacades, shopGlass } from './facades.js';
import { cityFurniture } from './measured.js';
import { marketFurniture } from './old-town/market.js';
import { drape } from './terrain.js';

export let banner, oct, umbrella;
export const metal = 0x2a3232;
export function fountain(x, z, s) {
  for (let [d, y, h, c] of [
    [6, 0.18, 0.36, 0x978c78],
    [5.85, 0.49, 0.54, 0xaea394],
    [6, 0.8, 0.17, 0xbdb3a4],
    [5.57, 0.9, 0.03, 0x536e67],
    [1.4, 1.25, 0.68, 0xb0a799],
    [1.55, 1.63, 0.18, 0x918574],
    [0.67, 2.67, 2, 0xbfb49e],
    [0.94, 3.67, 0.18, 0x948876],
    [0.71, 3.91, 0.32, 0xbda993],
    [0.45, 4.33, 0.6, 0x968466],
  ])
    box(x, y * s, z, d * s, h * s, d * s, c, 0.32, oct);
  for (let j = 0; j < 4; j++) {
    let a = (PI * j) / 2;
    box(x + cos(a) * 0.63 * s, 1.91 * s, z - sin(a) * 0.63 * s, 1 * s, 0.08 * s, 0.08 * s, metal, a);
    box(x + cos(a) * 1.08 * s, 1.36 * s, z - sin(a) * 1.08 * s, 0.03, 1.09 * s, 0.03, 0xa1cad0);
  }
}
export function planter(x, z, h = 0.98) {
  box(x, h * 0.34, z, 0.73, h * 0.68, 0.73, 0x7c6350, 0.4, slat);
  box(x, h * 0.66, z, 0.77, 0.08, 0.77, 0x58483e, 0.4, slat);
  for (let j = 0; j < 10; j++)
    box(
      x + rand() * 0.5 - 0.25,
      h * 0.79 + rand() * 0.3,
      z + rand() * 0.5 - 0.25,
      0.41,
      0.5,
      0.41,
      pick([0x497331, 0x35531d, 0x64892c]),
      0,
      leafGeo,
    );
  for (let j = 0; j < 14; j++)
    box(
      x + rand() * 0.76 - 0.38,
      h * 0.88 + rand() * 0.32,
      z + rand() * 0.76 - 0.38,
      0.12,
      0.11,
      0.12,
      pick([0xcb3751, 0xf1e2bc, 0xe3527b]),
      0,
      leafGeo,
    );
  collisions.push([x, z, 0.32]);
}
export const chairMetal = 0x2b3436;
export function terrasse(x, z, shade = true, c = 0xfff7df, black = false) {
  let tint = black ? chairMetal : 0xb58862;
  collisions.push([x, z, 0.53]);
  box(x, 0.4, z, 0.065, 0.8, 0.065, chairMetal, 0, slat);
  box(x, 0.05, z, 0.47, 0.05, 0.47, chairMetal, 0, slat);
  box(x, 0.78, z, 0.91, 0.075, 0.91, black ? chairMetal : 0xe9e1cb, 0, slat);
  if (shade) {
    box(x, 1.45, z, 0.052, 2.86, 0.052, 0xbfa075, 0, slat);
    box(x, 2.52, z, 3.42, 0.64, 3.42, c, 0.28, umbrella);
    box(x, 2.19, z, 3.42, 0.14, 3.42, c, 0.28, slat);
    box(x, 2.89, z, 0.1, 0.11, 0.1, chairMetal, 0, slat);
  }
  for (let i = 0; i < 3; i++) {
    let a = (i * 2 * PI) / 3 + 0.32;
    function chair(p, d, y, w, h, b, c) {
      box(x + p * cos(a) + d * sin(a), y, z - p * sin(a) + d * cos(a), w, h, b, c, a);
    }
    chair(0, 0.8, 0.46, 0.45, 0.06, 0.43, tint);
    for (let s of [-1, 1]) {
      chair(0.19 * s, 0.98, 0.46, 0.026, 0.92, 0.026, chairMetal);
      chair(0.19 * s, 0.63, 0.225, 0.026, 0.45, 0.026, chairMetal);
    }
    for (let k = 0; k < 3; k++) chair(0, 0.98, 0.67 + k * 0.093, 0.43, 0.071, 0.035, tint);
    box(x + 0.32 * sin(a), 0.86, z + 0.32 * cos(a), 0.089, 0.102, 0.089, 0xf7ece2, 0, slat);
  }
}
export const streetProps = [];
export function stall(x, z, a, k, col) {
  function p(q, y, f) {
    return [x + (q - 0.5) * 4.1 * cos(a) + f * sin(a), y, z - (q - 0.5) * 4.1 * sin(a) + f * cos(a)];
  }
  function part(q, y, f, w, h, d, c) {
    let [X, _, Z] = p(q, y, f);
    box(X, y, Z, w, h, d, c, a);
  }
  for (let j of [-1, 1]) {
    let end = j == 1 ? 1 : 0;
    tri(awning(col), p(end, 2.4, -1.45), p(end, 3, 0), p(end, 2.4, 1.45));
    part(end, 2.31, 0, 0.055, 0.19, 2.9, 0xf9eedb);
    part(end, 0.6, 0, 0.09, 1.1, 2.14, 0xa37b52);
    patch(produce, (q, y) => p(end + j * 0.013, y, (q - 0.5) * 2.1), k, 1, 4, 0, 1, 0.61, 1.12);
    for (let i = 0; i < 4; i++) part(end, 0.12 + i * 0.124, 0, 0.124, 0.105, 2.12, 0xbf915e);
  }
  for (let f of [-0.95, 0.95]) for (let q of [0.04, 0.96]) part(q, 1.28, f, 0.055, 2.56, 0.055, 0xc7b590);
  for (let i of [-1, 1]) {
    part(0.5, 0.54, 0.72 * i, 4.05, 0.94, 0.68, 0x97623a);
    part(0.5, 0.62, 1.07 * i, 4, 0.63, 0.025, col);
    for (let m of [0.1, 0.37, 0.61, 0.9]) {
      part(m, 1.3, 0.9 * i, 0.04, 0.53, 0.04, 0x58442d);
      part(m, 1.46, 0.9 * i, 0.42, 0.27, 0.042, 0x282a26);
      for (let j = 0; j < 3; j++)
        part(m, 1.52 - j * 0.06, 0.927 * i, 0.21 - j * 0.04, 0.009, 0.009, 0xf5f3eb);
    }
    for (let l = 0; l < 6; l++) part(l / 6 + 0.08, 0.78, 1.092 * i, 0.605, 0.03, 0.015, 0xffedce);
    patch(
      produce,
      (q, y) => p(i > 0 ? q : 1 - q, 0.87 + y * 0.48, (1.14 - y * 0.73) * i),
      k,
      1,
      4,
      0,
      1,
      0,
      1,
    );
    for (let j = 0; j < 8; j++) {
      let m = awning(j % 2 ? col : 0xfff3dc);
      quad(
        m,
        p(j / 8, 2.4, 1.45 * i),
        p((j + 1) / 8, 2.4, 1.45 * i),
        p((j + 1) / 8, 3, 0),
        p(j / 8, 3, 0),
        1,
        1,
      );
      part((j + 0.5) / 8, 2.305, 1.45 * i, 0.515, 0.19, 0.026, j % 2 ? col : 0xfff3dc);
    }
    for (let j = 0; j < 5; j++) {
      let [X, _, Z] = p(0.1 + 0.2 * j, 1.02, 0.76 * i);
      collisions.push([X, Z, 0.52]);
    }
  }
}
export function cycle(X, Z, a) {
  let t = new T.TorusGeometry(0.342, 0.026, 6, 22),
    rim = new T.TorusGeometry(0.318, 0.011, 4, 20);
  function part(x, y, z, w, h, d, c, geo = cube) {
    box(X + x * cos(a) + z * sin(a), y, Z + z * cos(a) - x * sin(a), w, h, d, c, a, geo);
  }
  function rod(x, y, x2, y2, d, c) {
    let o = new T.Object3D();
    o.position.set(X + (x + x2) * 0.5 * cos(a), (y + y2) / 2, Z - (x + x2) * 0.5 * sin(a));
    o.rotation.order = 'YXZ';
    o.rotation.y = a;
    o.rotation.z = atan2(y2 - y, x2 - x);
    o.scale.set(hypot(x2 - x, y2 - y), d, d);
    o.updateMatrix();
    game.batches.get(cube).push([o.matrix, c]);
  }
  for (let i of [-0.57, 0.57]) {
    part(i, 0.36, 0, 1, 1, 1, 0x1b2225, t);
    part(i, 0.36, 0, 1, 1, 1, 0xa5b1b5, rim);
    for (let j = 0; j < 7; j++)
      rod(
        i - 0.31 * cos((j * PI) / 7),
        0.36 - 0.31 * sin((j * PI) / 7),
        i + 0.31 * cos((j * PI) / 7),
        0.36 + 0.31 * sin((j * PI) / 7),
        0.004,
        0x6e7277,
      );
  }
  for (let [x, y, u, v] of [
    [-0.57, 0.36, -0.18, 0.8],
    [-0.57, 0.36, 0, 0.32],
    [0, 0.32, -0.18, 0.92],
    [-0.15, 0.77, 0.42, 0.8],
    [0, 0.32, 0.42, 0.8],
    [0.57, 0.36, 0.35, 1.01],
  ])
    rod(x, y, u, v, 0.043, 0x293f4e);
  part(-0.2, 0.955, 0, 0.28, 0.055, 0.16, 0x593c2a);
  part(0.36, 1.02, 0, 0.04, 0.043, 0.58, 0x262829);
}
export function setup() {
  banner = mat(
    tex(768, 128, (g, f) => {
      f(0, 0, 768, 128, '#293f62');
      g.fillStyle = '#f8eee2';
      g.font = '56px Georgia';
      g.textAlign = 'center';
      g.fillText('Spisergasse.ch', 384, 88);
    }),
  );
  quad(banner, [60, 5.9, -38.7], [58, 5.9, -30.7], [58, 7.1, -30.7], [60, 7.1, -38.7], 1, 1);
  box(59, 7.15, -34.7, 16, 0.04, 0.04, 0x242421, 1.32);
  oct = new T.CylinderGeometry(0.5, 0.5, 1, 8);
  fountain(46.81, 75.71, 1);
  fountain(-14.42, 94, 0.54);
  for (let [x, z] of [
    [83, 128.62],
    [91.9, 125.6],
    [88.74, 126.48],
    [95.18, 124.55],
    [98.38, 123.45],
    [101.5, 122.61],
    [34.66, 70.97],
    [30.95, 72.03],
  ]) {
    for (let j = 0; j < 5; j++) {
      box(x + 0.04 * j, 0.49, z + 0.12 * j, 2, 0.045, 0.098, 0x73543b, 0.32);
      box(x + 0.18, 0.63 + j * 0.093, z + 0.54, 2, 0.075, 0.055, 0x79573c, 0.32);
    }
    for (let j of [-0.74, 0.74]) box(x + j, 0.24, z + 0.22 - 0.33 * j, 0.09, 0.48, 0.44, metal, 0.32);
  }
  plantTrees();
  umbrella = new T.CylinderGeometry(0.07, 0.5, 1, 10);
  for (let [x, z] of [
    [-28.4, -40.9],
    [-25.5, -41.5],
    [-22.6, -42.1],
    [-46.7, -109.1],
    [-47.4, -112.6],
    [-47.9, -116.1],
  ])
    terrasse(x, z, false, 0xffffff, true);
  for (let [x, z] of [
    [-76, 119],
    [-74, 122.5],
    [-72.2, 126],
    [-75, 133],
    [-69.6, 129.6],
    [-52, 102],
    [-56.1, 100],
    [-185, -151],
    [-190, -151],
    [-195, -151],
    [-92, -145],
    [-87, -148],
    [-83, -150.7],
  ])
    terrasse(x, z, true, x < -150 ? 0x984237 : 0xfff4d8);
  for (let [x, z] of [
    [-18.9, -42.7],
    [-30.3, -40],
    [-37.8, -34.8],
    [-49.7, -29],
    [-48.7, -117.6],
    [-67, 128],
    [-71, 118],
    [-77, 127],
    [-59, 100],
    [-50, 101],
    [-69, -10],
    [-101, 21],
    [-108, 27],
    [-117, 34],
    [-8, 42],
    [-175, -151],
    [-91, -150],
    [-120, -162],
    [-103, -173],
    [-29, -29],
    [10, -199],
    [5, -194],
    [75, 132],
    [101, 125],
    [-64, -175],
    [-40, -190],
  ])
    planter(x, z);
  for (let i = 0; i < 8; i++) {
    let a = (i * PI) / 4 + 0.08,
      x = -81 + 6.94 * sin(a),
      z = -182 + 6.94 * cos(a);
    function p(t, h, d) {
      return [x + (t - 0.5) * 5.65 * cos(a) + d * sin(a), h, z - (t - 0.5) * 5.65 * sin(a) + d * cos(a)];
    }
    quad(shopGlass, p(0, 0.13, 0.19), p(1, 0.13, 0.19), p(1, 2.76, 0.19), p(0, 2.76, 0.19), 1.6, 1);
    box(x, 2.94, z, 5.67, 0.48, 0.18, 0x365157, a);
    let [xx, h, zz] = p(0.01, 1.55, 0.26);
    box(xx, h, zz, 0.15, 3.1, 0.15, 0x444a49, a);
  }
  box(-81, 3.28, -182, 16.6, 0.19, 16.6, 0x344042, 0.08, new T.CylinderGeometry(0.5, 0.5, 1, 8));
  box(-81, 3.68, -182, 11.4, 0.59, 11.4, 0x626969, 0.08, new T.CylinderGeometry(0.41, 0.5, 1, 8));
  cycle(-40, -34, 0.99);
  cycle(-43, -32, 0.98);
  cycle(-73, 119, -1.05);
  cycle(-33, -197, 0.03);
  cycle(-46, -97, -1.27);
  cityFurniture();
  marketFurniture();
  buildFacades();
  // Alles auf das Gelände stellen und zu Instanzen zusammenfassen
  for (let [geo, list] of game.batches) {
    let o = new T.InstancedMesh(geo, mat(null), list.length);
    list.forEach(([m, c], i) => {
      m.elements[13] += game.ground(m.elements[12], m.elements[14]);
      o.setMatrixAt(i, m);
      o.setColorAt(i, new T.Color(c));
    });
    o.castShadow = o.receiveShadow = true;
    S.add(o);
  }
  for (let [m, [v, t]] of game.groups) {
    if (!m.userData.placed)
      [v, t] = drape(
        v,
        t,
        m === street || m === grass || m === shade || m === abbeyPaving || !!m.userData.ground,
      );
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
    g.computeVertexNormals();
    let o = mesh(g, m);
    if (m === grass || m === street || m === shade || m === abbeyPaving || m.userData.ground)
      o.castShadow = false;
  }
}
