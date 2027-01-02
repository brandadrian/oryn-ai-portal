import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { BuildingKit } from '../../../building-kit/building-kit';
import { createBoxes, type PartBox } from '../../../building-kit/part-shapes';

/** Field of a white picket fence, higher at the ends */
function createFence(): BufferGeometry {
  const pickets = Array.from({ length: 15 }, (_, i): PartBox => {
    const offset = (i + 0.5) / 15 - 0.5;
    const height = 0.8 + 0.5 * offset * offset * 0.9;
    return [offset, height / 2 + 0.06, 0, 0.042, height, 0.025, 0xffffff];
  });
  return createBoxes([
    ...pickets,
    [0, 0.24, -0.03, 1, 0.06, 0.03, 0xe9e9e6],
    [0, 0.66, -0.03, 1, 0.06, 0.03, 0xe9e9e6],
  ]);
}

type Point3 = [number, number, number];

/** Gable of a dormer */
function createDormerGable(): BufferGeometry {
  const left: Point3 = [-0.5, 0, 0];
  const right: Point3 = [0.5, 0, 0];
  const top: Point3 = [0, 1, 0];
  const back = ([x, y]: Point3): Point3 => [x, y, -1];
  const corners = [
    left, right, top,
    left, top, back(top), left, back(top), back(left),
    right, back(right), back(top), right, back(top), top,
  ].flat(); // prettier-ignore
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function addGrabenParts({ parts, materials }: BuildingKit): void {
  parts.zaun = [createFence(), materials.painted];
  parts.giebel = [createDormerGable(), materials.plain];
}
