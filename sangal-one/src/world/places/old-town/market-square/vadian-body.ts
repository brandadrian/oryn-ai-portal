import { BufferGeometry, Float32BufferAttribute } from 'three';

/** Radius and height of the rings of the coat, from the hem to the collar */
const PROFILE = [
  [0.5, 0.5],
  [0.64, 0.52],
  [0.6, 1],
  [0.55, 1.5],
  [0.5, 1.85],
  [0.55, 2.2],
  [0.5, 2.45],
  [0.24, 2.6],
  [0.13, 2.7],
] as const;
const AROUND = 40;

/** Coat with folds */
export function createCoat(): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  PROFILE.forEach(([radius, height], i) => {
    for (let j = 0; j <= AROUND; j++) {
      const angle = (j / AROUND) * 2 * Math.PI;
      const fold = 1 + (i < 5 ? 0.07 : 0.02) * Math.cos(angle * 13);
      const reach = radius * fold;
      positions.push(reach * Math.sin(angle) * 1.02, height, reach * Math.cos(angle) * 0.76);
    }
  });
  for (let i = 1; i < PROFILE.length; i++)
    for (let j = 0; j < AROUND; j++) {
      const below = (i - 1) * (AROUND + 1) + j;
      const here = i * (AROUND + 1) + j;
      indices.push(below, below + 1, here + 1, below, here + 1, here);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
