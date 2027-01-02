// Scene, camera, light and the surfaces of the city
import {
  BoxGeometry,
  RepeatWrapping,
  Scene,
  type BufferGeometry,
  type CanvasTexture,
  type DirectionalLight,
  type Material,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  type Object3D,
  type PerspectiveCamera,
  type SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { CITY_SEED, createRandom } from '../../../shared/random';
import { CityBatch } from '../../../world/building-kit/city-batch';
import { addSky, createCitySurfaces } from '../../../world/city/city-surfaces';
import { paintTexture, type Paint } from '../../../world/rendering/canvas-texture';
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
import { parts } from '../parts';
import { content } from './loaded-data';
import { game } from './state';

let scene: Scene;
let camera: PerspectiveCamera;
let renderer: WebGLRenderer;
export { scene as S, camera as C, renderer as R };
export let sky: Mesh<SphereGeometry, MeshBasicMaterial>;
export let sun: DirectionalLight;
export let cube: BoxGeometry;
export let stone: MeshStandardMaterial;
export let grass: MeshStandardMaterial;
export let street: MeshStandardMaterial;
export let roof: MeshStandardMaterial;
export let abbeyPaving: MeshStandardMaterial;

/** One sequence of numbers for everything that is painted in the city. The order of the calls decides its look. */
export const rand = createRandom(CITY_SEED);

/** `keepCanvas` is for pictures that are painted again later. */
export const tex = (width: number, height: number, paint: Paint, keepCanvas = false): CanvasTexture =>
  paintTexture(width, height, paint, { keepCanvas });

export const mat = (map: Texture | null, color?: number): MeshStandardMaterial => createSurface(map, color);

/** Adds a body to the scene or to another body. */
export const mesh = <Shape extends BufferGeometry, Surface extends Material>(
  body: Shape,
  material: Surface,
  ...[x = 0, y = 0, z = 0, parent = scene]: [x?: number, y?: number, z?: number, parent?: Object3D]
): Mesh<Shape, Surface> => addMesh(parent, body, material, [x, y, z]);

/** One of the pictures in assets.ts, repeated in both directions. */
export function picture(name: string): Texture {
  const path = parts.assets.images[name];
  if (path === undefined) throw new Error(`There is no picture ${name}`);
  const { picture: maxWidth, sharp } = parts.levels.DETAIL;
  const texture = loadPicture(path, {
    maxWidth,
    onLoad: () => {
      renderer.shadowMap.needsUpdate = true;
    },
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = sharp;
  return texture;
}

function fitWindow(): void {
  fitCamera(camera);
  resizeRenderer(renderer, parts.levels.DETAIL.pixels);
}

export function setup(): void {
  scene = new Scene();
  camera = createCamera();
  const { active, sets } = content.daylight;
  const set = sets[active];
  if (!set) throw new Error(`There is no light ${active}`);
  const light = parts.levels.DETAIL.hasClearLight ? set.clear : set.plain;
  renderer = createRenderer(parts.levels.DETAIL, light);
  renderer.domElement.id = 'game';
  document.body.append(renderer.domElement);
  // quality.ts replaces this as soon as the city stands
  window.onresize = fitWindow;
  fitWindow();
  sky = addSky(scene, picture);
  // The photo of the sky already has its final colours
  sky.material.toneMapped = false;
  sun = addLights(renderer, scene, parts.levels.DETAIL, light);
  ({ paving: stone, grass, street, roof, abbeyPaving } = createCitySurfaces(rand, picture));
  cube = new BoxGeometry();
  game.batch = new CityBatch(cube);
}
