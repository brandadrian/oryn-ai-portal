// The suitcase beside somebody who waits for a train
import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const box = (size: [number, number, number], at: [number, number, number]): BoxGeometry =>
  new BoxGeometry(...size).translate(...at);

/** Shell with two ribs, four wheels and the handle pulled out */
const shape = mergeGeometries([
  box([0.24, 0.54, 0.4], [0, 0.34, 0]),
  ...[-0.11, 0.11].map((ahead) => box([0.256, 0.5, 0.03], [0, 0.34, ahead])),
  ...[-0.09, 0.09].flatMap((aside) =>
    [-0.15, 0.15].map((ahead) => box([0.03, 0.07, 0.05], [aside, 0.035, ahead])),
  ),
  ...[-0.1, 0.1].map((ahead) => box([0.014, 0.36, 0.014], [0, 0.79, ahead])),
  box([0.024, 0.024, 0.22], [0, 0.97, 0]),
]);
const paints = [0x2c3a4f, 0x8c2f34, 0x4b5a50, 0x2b2c2f].map((color) => new MeshStandardMaterial({ color }));

/** To the right of a person who stands at the origin and looks to +z */
export function createSuitcase(number: number): Mesh {
  const suitcase = new Mesh(shape, paints[number % paints.length]);
  suitcase.position.set(0.44, 0, 0.02);
  // It stays when the figure gets a skeleton
  suitcase.userData.isHeld = true;
  return suitcase;
}
