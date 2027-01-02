// SANGAL ONE · Auto, Passanten und Crowd-Batching
// Thin adapter: the figure is built in src/world/people, the walking groups in src/app/people
import { parts } from '../parts.js';
import * as T from 'three';
import { spawnGroups, spawnPasser } from '../../app/people/passers';
import { addBlobShadow } from '../../world/people/passer';
import { createPasserShapes } from '../../world/people/passer-shapes';
import { CrowdBatch } from '../../world/people/crowd-batch';
import { content } from '../core/loaded-data.js';

export let car, bodyGeo, blob, portraitMat, faces, shirtGeo, trousers, sleeves, hero;
export function carPart(x, y, z, w, h, d, c, geom = parts.renderer.cube) {
  let o = parts.renderer.mesh(geom, parts.renderer.mat(null, c), x, y, z, car);
  o.scale.set(w, h, d);
  return o;
}
export const people = [];
let shapes, crowd;
export function shadow(parent, w, d) {
  addBlobShadow(shapes, parent, w, d);
}
export const crowdMeshes = new Map();
export function batchCrowd() {
  crowd.batch(people, hero);
}
export function person(X, Z, U, V) {
  return spawnPasser(shapes, parts.renderer.S, people, { x: X, z: Z, u: U, v: V }, parts.renderer.rand);
}
export function setup() {
  car = new T.Group();
  parts.renderer.S.add(car);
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
      ).rotation.z = Math.PI / 2;
      carPart(i * 0.82, 1.2, 0.19 + j * 1.16, 0.08, 0.6, 0.1, 0x18453f);
      carPart(i * 0.65, 0.78, j * 2.15, 0.48, 0.14, 0.05, j == 1 ? 0xef2415 : 0xffffcc);
    }
    carPart(i * 0.99, 1.08, -0.73, 0.25, 0.13, 0.18, 0x142327);
  }
  carPart(0, 0.53, 2.15, 0.52, 0.15, 0.04, 0xffffff);
  const shadowMap = parts.renderer.tex(64, 64, (g, f) => {
    let k = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    k.addColorStop(0, '#140e0bc5');
    k.addColorStop(1, '#120b0900');
    f(0, 0, 64, 64, k);
  });
  shapes = createPasserShapes(shadowMap, parts.renderer.picture('faces'));
  ({ body: bodyGeo, blob, portrait: portraitMat, faces, shirt: shirtGeo, trousers, sleeves } = shapes);
  crowd = new CrowdBatch(parts.renderer.S, [blob, portraitMat], crowdMeshes);
  shadow(car, 3.8, 7);
  const { passerGroups, slowPasser } = content.people;
  spawnGroups(shapes, parts.renderer.S, people, passerGroups, parts.renderer.rand);
  person(slowPasser.fromX, slowPasser.fromZ, slowPasser.toX, slowPasser.toZ);
  Object.assign(people.at(-1), { offset: 0, speed: 0.32 });
  // Spielfigur: gleich gebaut, läuft aber nicht als Passant mit
  person(0, 0, 0, 1);
  hero = people.pop();
  hero.group.scale.setScalar(1);
}
