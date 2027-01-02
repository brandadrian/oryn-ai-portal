import type { Position } from '../../shared/geometry';

/** Steps of the measured shapes in one metre */
const STEPS = 50;
const NUMBERS_PER_TRIANGLE = 9;
const SMALLEST = 1e-4;

export type Triangle = readonly [Position, Position, Position];
/** Direction a surface looks at, with length 1 */
export type Normal = readonly [x: number, y: number, z: number];

/** Calls `visit` for every triangle that has an area. `offset` is added to east and south. */
export function forEachTriangle(
  shapes: ArrayLike<number>,
  [first, count]: readonly [first: number, count: number],
  visit: (triangle: Triangle, normal: Normal) => void,
  offset = { x: 0, z: 0 },
): void {
  for (let index = first; index < first + count; index++) {
    const cornerAt = (corner: number): Position => {
      const start = index * NUMBERS_PER_TRIANGLE + corner * 3;
      const [x = 0, y = 0, z = 0] = [shapes[start], shapes[start + 1], shapes[start + 2]];
      return [offset.x + x / STEPS, y / STEPS, offset.z + z / STEPS];
    };
    const triangle: Triangle = [cornerAt(0), cornerAt(1), cornerAt(2)];
    const normal = normalOf(triangle);
    if (normal) visit(triangle, normal);
  }
}

function normalOf([first, second, third]: Triangle): Normal | null {
  const [ax, ay, az] = [second[0] - first[0], second[1] - first[1], second[2] - first[2]];
  const [bx, by, bz] = [third[0] - first[0], third[1] - first[1], third[2] - first[2]];
  const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const length = Math.hypot(x, y, z);
  return length > SMALLEST ? [x / length, y / length, z / length] : null;
}

/** How steep a surface is: 0 is level, 1 is upright. */
export const steepnessOf = ([x, , z]: Normal): number => Math.hypot(x, z);

/** Picture on a roof: across along the eaves, up along the slope. `size` is the width of the picture in metres. */
export function roofPicture(
  [x, y, z]: Readonly<Position>,
  normal: Normal,
  size: number,
): [across: number, up: number] {
  const slope = steepnessOf(normal);
  const [alongX, alongZ] = slope > 0.02 ? [-normal[2] / slope, normal[0] / slope] : [1, 0];
  const up = slope < 0.2 ? x * alongZ - z * alongX : y / Math.max(slope, 0.3);
  return [(x * alongX + z * alongZ) / size, up / size];
}

/** Place along a wall in metres, the same for neighbouring walls in one line. */
export const alongWall = ([x, , z]: Readonly<Position>, normal: Normal): number =>
  (x * normal[2] - z * normal[0]) / (steepnessOf(normal) || 1);
