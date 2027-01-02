// SANGAL ONE · Auto, Passanten und Crowd-Batching
import * as T from 'three';
import { PI, S, cube, hypot, mat, mesh, pick, picture, rand, tex } from '../core/renderer.js';

export let car, bodyGeo, blob, portraitMat, faces, shirtGeo, trousers, sleeves, hero;
export function carPart(x, y, z, w, h, d, c, geom = cube) {
  let o = mesh(geom, mat(null, c), x, y, z, car);
  o.scale.set(w, h, d);
  return o;
}
export const people = [];
export function shadow(parent, w, d) {
  let o = mesh(new T.PlaneGeometry(w, d), blob, 0, 0.052, 0, parent);
  o.rotation.x = -PI / 2;
  o.castShadow = false;
}
export const crowdMeshes = new Map();
export function batchCrowd() {
  for (let m of crowdMeshes.values()) m.count = 0;
  for (let person of [...people, hero]) {
    let g = person.group;
    if (!g.visible) continue;
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.isMesh || o.userData.own || o.material === blob || o.material === portraitMat) return;
      if (!crowdMeshes.has(o.geometry)) {
        let m = new T.InstancedMesh(o.geometry, mat(null), (people.length + 1) * 27);
        m.count = 0;
        m.frustumCulled = false;
        m.castShadow = false;
        m.receiveShadow = true;
        S.add(m);
        crowdMeshes.set(o.geometry, m);
      }
      let m = crowdMeshes.get(o.geometry);
      o.visible = false;
      m.setMatrixAt(m.count, o.matrixWorld);
      m.setColorAt(m.count++, o.material.color);
    });
  }
  for (let m of crowdMeshes.values())
    if (m.count) {
      m.instanceColor.needsUpdate = true;
      m.instanceMatrix.needsUpdate = true;
    }
}
export function person(X, Z, U, V) {
  let group = new T.Group();
  S.add(group);
  let limbs = [];
  let coat = pick([0x1b4569, 0x6698ad, 0xe8a440, 0x458466, 0xcf5133, 0xe1c998, 0xf5f1e5, 0x29292a]),
    pants = pick([0x293a51, 0x363333, 0x242227, 0x526a7c]),
    skin = pick([0xbf8260, 0xe7b38a, 0x9c6446]);
  function piece(x, y, z, w, h, d, c, p = group) {
    let o = mesh(bodyGeo, mat(null, c), x, y, z, p);
    o.scale.set(w, h, d);
    o.castShadow = false;
    return o;
  }
  let style = people.length % 4;
  let shirt = piece(0, 0, 0, style % 2 ? 1.06 : 1.1, 1, 0.84, coat);
  shirt.geometry = shirtGeo;
  let shorts = people.length % 3 === 0;
  let backpack = people.length % 5 == 2;
  piece(0, 0.887, 0, 0.32, 0.226, 0.235, pants);
  skin = [0xb37c61, 0xdca68d, 0xbf8463, 0x995c3f][style];
  let hair = [0x31271e, 0x664731, 0x62544d, 0x211914][style];
  piece(0, 1.59, 0.017, 0.202, 0.286, 0.221, skin);
  let head = mesh(faces[style], portraitMat, 0, 1.589, 0.022, group);
  head.scale.set(0.207, 0.288, 0.229);
  head.castShadow = false;
  head.userData.detail = true;
  piece(0, 1.698, -0.005, 0.224, 0.128, 0.245, hair);
  piece(0, 1.632, -0.052, 0.221, 0.197, 0.173, hair);
  if (style % 2) piece(0, 1.566, -0.106, 0.226, 0.32, 0.153, hair);
  if (style === 1) piece(0, 1.62, -0.186, 0.119, 0.175, 0.142, hair);
  for (let i of [-1, 1]) piece(i * 0.1, 1.572, 0.012, 0.035, 0.067, 0.04, skin);
  piece(0, 1.45, 0, 0.147, 0.21, 0.16, skin);
  if (backpack) {
    piece(0, 1.147, -0.213, 0.351, 0.504, 0.235, 0x383434);
    piece(0, 1.083, -0.292, 0.301, 0.279, 0.131, 0x5e554f);
    for (let s of [-1, 1]) piece(s * 0.144, 1.242, 0.09, 0.06, 0.422, 0.06, 0x3a3334);
  }
  if (people.length % 6 == 0) piece(0, 1.681, 0.129, 0.225, 0.022, 0.176, 0x242b3b);
  if (people.length % 3 == 1) {
    for (let s of [-1, 1]) piece(0.05 * s, 1.613, 0.126, 0.093, 0.058, 0.023, 0x1f2328);
    piece(0, 1.62, 0.134, 0.047, 0.012, 0.012, 0x29292a);
  }
  for (let s of [-1, 1]) {
    let hip = new T.Group(),
      arm = new T.Group(),
      knee = new T.Group();
    group.add(arm, hip);
    hip.add(knee);
    hip.position.set(s * 0.103, 0.9, 0);
    arm.position.set(s * 0.212, 1.376, 0);
    knee.position.y = -0.42;
    piece(0, -0.195, 0, 0.2, 0.46, 0.222, pants, hip).geometry = trousers;
    piece(0, -0.19, 0, 0.15, 0.438, 0.157, shorts ? skin : pants, knee).geometry = trousers;
    piece(0, -0.42, 0, 0.154, 0.156, 0.155, shorts ? skin : pants, hip);
    piece(0, -0.39, 0.055, 0.142, 0.134, 0.28, people.length % 3 == 1 ? 0xf7efe3 : 0x302d27, knee);
    piece(0, -0.44, 0.055, 0.145, 0.043, 0.295, 0xb6b5b2, knee);
    piece(0, -0.108, 0, 0.117, 0.268, 0.175, coat, arm).geometry = sleeves;
    piece(0, -0.026, 0, 0.124, 0.138, 0.16, coat, arm);
    piece(0, -0.392, 0, 0.105, 0.36, 0.117, skin, arm).geometry = trousers;
    piece(0, -0.598, 0.025, 0.09, 0.163, 0.119, skin, arm);
    limbs.push({ hip, knee, arm, s });
  }
  shadow(group, 1.27, 1.12);
  group.scale.setScalar(0.92 + rand() * 0.15);
  people.push({
    group,
    limbs,
    X,
    Z,
    U,
    V,
    offset: rand(),
    speed: 0.85 + rand() * 0.52,
    L: hypot(X - U, Z - V),
  });
}
export function setup() {
  car = new T.Group();
  S.add(car);
  carPart(0, 0.63, 0, 1.84, 0.65, 4.28, 0x18453f);
  carPart(0, 1.14, 0.19, 1.63, 0.59, 2.4, 0x142432);
  carPart(0, 1.46, 0.19, 1.69, 0.1, 2.4, 0x21584e);
  for (let i of [-1, 1]) {
    for (let j of [-1, 1]) {
      carPart(
        i * 0.89,
        0.37,
        j * 1.38,
        0.73,
        0.25,
        0.73,
        0x151515,
        new T.CylinderGeometry(0.5, 0.5, 1, 28),
      ).rotation.z = PI / 2;
      carPart(i * 0.82, 1.2, 0.19 + j * 1.16, 0.08, 0.6, 0.1, 0x18453f);
      carPart(i * 0.65, 0.78, j * 2.15, 0.48, 0.14, 0.05, j == 1 ? 0xef2415 : 0xffffcc);
    }
    carPart(i * 0.99, 1.08, -0.73, 0.25, 0.13, 0.18, 0x142327);
  }
  carPart(0, 0.53, 2.15, 0.52, 0.15, 0.04, 0xffffff);
  bodyGeo = new T.SphereGeometry(0.5, 9, 7);
  blob = new T.MeshBasicMaterial({
    map: tex(64, 64, (g, f) => {
      let k = g.createRadialGradient(32, 32, 1, 32, 32, 32);
      k.addColorStop(0, '#140e0bc5');
      k.addColorStop(1, '#120b0900');
      f(0, 0, 64, 64, k);
    }),
    transparent: true,
    depthWrite: false,
  });
  shadow(car, 3.8, 7);
  portraitMat = mat(picture('faces'));
  faces = Array.from({ length: 4 }, (_, i) => {
    let geo = new T.SphereGeometry(0.5, 20, 16, 0.13, PI - 0.26, 0.51, 2.24);
    let { uv, position } = geo.attributes;
    for (let j = 0; j < uv.count; j++) {
      let u = 0.5 + position.getX(j) * 0.94,
        v = 0.5 + (position.getY(j) + 0.02) * 1.05;
      uv.setXY(j, ((i % 2) + u) * 0.5, (1 - Math.floor(i / 2) + Math.max(0.016, Math.min(0.974, v))) * 0.5);
    }
    return geo;
  });
  shirtGeo = new T.LatheGeometry(
    [
      [0, 0.839],
      [0.199, 0.84],
      [0.202, 0.88],
      [0.184, 0.997],
      [0.18, 1.12],
      [0.208, 1.28],
      [0.213, 1.345],
      [0.223, 1.38],
      [0.21, 1.4],
      [0.121, 1.433],
      [0.073, 1.445],
      [0, 1.443],
    ].map((v) => new T.Vector2(...v)),
    18,
  );
  trousers = new T.CylinderGeometry(0.46, 0.37, 1, 12);
  sleeves = new T.CylinderGeometry(0.47, 0.5, 1, 12);
  for (let [X, Z, U, V, n] of [
    [23, -42, 55, -33, 5],
    [-145, -155, -95, -181, 8],
    [-125, -167, -102, -182, 4],
    [-164, -159, -53, -213, 8],
    [-64, -194, -6, -198, 5],
    [78, 94, 41, 106, 4],
    [40, 106, -42, 129, 6],
    [8, 78, -7, 44, 3],
    [-9, 39, -20, 4, 3],
    [-22, 1, -34, -38, 5],
    [-36, -40, -88, 3, 6],
    [-91, 5, -162, 63, 7],
    [-33, -40, 22, -42, 5],
    [24, -42, 72, -28, 4],
    [-37, -46, -51, -126, 9],
    [-64, -181, -133, -140, 6],
    [-60, -201, 9, -204, 9],
    [-66, -230, -60, -262, 4],
    [-205, -165, -168, -164, 4],
  ]) {
    for (let i = 0; i < n; i++) {
      let dx = rand() * 3.8 - 1.9,
        dz = rand() * 3.8 - 1.9;
      person(X + dx, Z + dz, U + dx, V + dz);
    }
  }
  person(78, 92, 70, 94);
  Object.assign(people.at(-1), { offset: 0, speed: 0.32 });
  // Spielfigur: gleich gebaut, läuft aber nicht als Passant mit
  person(0, 0, 0, 1);
  hero = people.pop();
  hero.group.scale.setScalar(1);
}
