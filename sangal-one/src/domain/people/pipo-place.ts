import { distanceBetween, type Point } from '../../shared/geometry';
import type { GapGrid } from '../traffic/gap-field';

/** Where his folding stool stands: to his side and a little behind him. */
export function stoolPlace(place: Point, facing: number): Point {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  return { x: place.x + 0.82 * cos - 0.1 * sin, z: place.z - 0.82 * sin - 0.1 * cos };
}

const CELLS_AROUND = 12;

/** Writes new obstacles into the grid of free distances of the old town, so that vehicles keep away from them. */
export function addObstacles(
  grid: GapGrid,
  around: Point,
  obstacles: readonly (Point & { radius: number })[],
): void {
  const distances = grid.d;
  if (!distances) return;
  const column = Math.round((around.x - grid.x) / grid.s);
  const row = Math.round((around.z - grid.z) / grid.s);
  for (let j = row - CELLS_AROUND; j <= row + CELLS_AROUND; j++)
    for (let i = column - CELLS_AROUND; i <= column + CELLS_AROUND; i++) {
      const x = grid.x + (i + 0.5) * grid.s;
      const z = grid.z + (j + 0.5) * grid.s;
      const free = obstacles.map((item) => Math.hypot(x - item.x, z - item.z) - item.radius);
      const index = j * grid.w + i;
      distances[index] = Math.min(distances[index] ?? 0, Math.max(0, Math.min(...free)));
    }
}

const EYE_HEIGHT = 1.5;

/** How steeply somebody who stands at `feet` looks up to something in the sky, in radians. */
export function lookUpAngle(feet: Point & { y: number }, target: Point & { y: number }): number {
  return Math.min(1.1, Math.atan2(target.y - feet.y - EYE_HEIGHT, distanceBetween(feet, target)));
}
