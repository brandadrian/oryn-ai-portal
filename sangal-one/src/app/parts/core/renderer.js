// SANGAL ONE · Scene, camera, light and the surfaces of the city. Former names for world/rendering/ and world/city/
import { parts } from '../parts';
import { BoxGeometry, RepeatWrapping, Scene } from 'three';
import { CITY_SEED, createRandom } from '../../../shared/random';
import { CityBatch } from '../../../world/building-kit/city-batch';
import { addSky, createCitySurfaces } from '../../../world/city/city-surfaces';
import { addGrain, paintTexture } from '../../../world/rendering/canvas-texture';
import { createSurface } from '../../../world/rendering/materials';
import { addMesh } from '../../../world/rendering/meshes';
import { loadPicture } from '../../../world/rendering/picture-loader';
import {
  addLights,
  createCamera,
  createRenderer,
  fitCamera,
  resizeRenderer,
} from '../../../world/rendering/view';
import { game } from './state';

export let S, C, R, sky, sun, cube;
export let stone, grass, street, roof, abbeyPaving;
export const { PI, sin, cos, hypot, atan2 } = Math;
export const rand = createRandom(CITY_SEED);
export const pick = (items) => items[Math.floor(rand() * items.length)];
// keepCanvas: for pictures that are painted again later
export const tex = (width, height, paint, keepCanvas = false) =>
  paintTexture(width, height, paint, { keepCanvas });
export const grain = (context, strength) => addGrain(context, strength, rand);
export const mat = (map, color) => createSurface(map, color);
export const mesh = (body, material, x = 0, y = 0, z = 0, parent = S) =>
  addMesh(parent, body, material, [x, y, z]);
export function picture(name) {
  const texture = loadPicture(parts.assets.images[name], {
    maxWidth: parts.levels.DETAIL.picture,
    onLoad: () => (R.shadowMap.needsUpdate = true),
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = parts.levels.DETAIL.sharp;
  return texture;
}
// Former names for world/building-kit/city-batch.ts
export const tri = (m, a, b, c, uvs) => game.batch.triangle(m, [a, b, c], uvs);
export const quad = (m, a, b, c, d, w, h) => game.batch.quad(m, [a, b, c, d], w, h);
export const fill = (p, y, m) => game.batch.area(m, p, y);
export const box = (x, y, z, w, h, d, color, a = 0, geo = cube) =>
  game.batch.box([x, y, z], [w, h, d], color, a, geo);

export function setup() {
  S = new Scene();
  C = createCamera();
  R = createRenderer(parts.levels.DETAIL);
  R.domElement.id = 'game';
  document.body.append(R.domElement);
  window.onresize = () => {
    fitCamera(C);
    resizeRenderer(R, parts.levels.DETAIL.pixels);
  };
  window.onresize();
  sky = addSky(S, picture);
  sun = addLights(S, parts.levels.DETAIL);
  ({ paving: stone, grass, street, roof, abbeyPaving } = createCitySurfaces(rand, picture));
  cube = new BoxGeometry();
  game.batch = new CityBatch(cube);
}
