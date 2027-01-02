// Things of the people at busy places: the bench to sit on, the glass to hold
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const WOOD = 0x8a5a34;
const IRON = 0x33363b;

/** One piece of the bench, already in its place and colour */
function part(
  [width, height, depth]: [number, number, number],
  [x, y, z]: [number, number, number],
  color: number,
): BufferGeometry {
  const box = new BoxGeometry(width, height, depth).translate(x, y, z);
  const { r, g, b } = new Color(color);
  const corners = box.getAttribute('position').count;
  box.setAttribute(
    'color',
    new Float32BufferAttribute(Array.from({ length: corners }, () => [r, g, b]).flat(), 3),
  );
  return box;
}

const shape = mergeGeometries([
  part([1.7, 0.07, 0.42], [0, 0.44, -0.04], WOOD),
  part([1.7, 0.34, 0.05], [0, 0.72, -0.25], WOOD),
  ...[-0.72, 0.72].map((side) => part([0.07, 0.42, 0.36], [side, 0.21, -0.04], IRON)),
]);
const paint = new MeshStandardMaterial({ vertexColors: true });

/** Stands at the origin with the sitter looking to +z. One mesh, so one bench is one draw call. */
export function createBench(): Mesh {
  const bench = new Mesh(shape, paint);
  bench.receiveShadow = true;
  return bench;
}

const drink = new MeshStandardMaterial({ color: 0xe8b23c, roughness: 0.2, transparent: true, opacity: 0.85 });
const glass = new CylinderGeometry(0.038, 0.03, 0.14, 8);

/** In the right hand of a person who stands at the origin and looks to +z */
export function createGlass(): Mesh {
  const held = new Mesh(glass, drink);
  held.position.set(0.21, 0.94, 0.4);
  // It stays when the figure gets a skeleton
  held.userData.isHeld = true;
  return held;
}
