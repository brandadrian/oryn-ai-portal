import type { Point } from '../../../shared/geometry';
import { FlatSurface, type Span } from './wall-surface';

/** One side of a building with many corners */
export interface OutlineSide {
  surface: FlatSurface;
  length: number;
  /** Ends of a face that stands `out` metres before the side, so that it meets the face of the next side */
  reach: (out: number) => Span;
}

/** Turn of the outline at a corner, above 0 where the building sticks out */
function turnAt(before: Point | undefined, corner: Point, after: Point | undefined): number {
  if (!before || !after) return 0;
  const [inX, inZ] = [corner.x - before.x, corner.z - before.z];
  const [outX, outZ] = [after.x - corner.x, after.z - corner.z];
  return -Math.atan2(inX * outZ - inZ * outX, inX * outX + inZ * outZ);
}

/** Sides of an open line of corners, from left to right as seen from the street. */
export function sidesOf(points: readonly Point[], foot: number): OutlineSide[] {
  const shares = points.map((point, i) => Math.tan(turnAt(points[i - 1], point, points[i + 1]) / 2));
  return points.slice(1).map((to, i) => {
    const surface = new FlatSurface(points[i] ?? to, to, foot);
    const length = surface.ends[1];
    const reach = (out: number): Span => [-out * (shares[i] ?? 0), length + out * (shares[i + 1] ?? 0)];
    return { surface, length, reach };
  });
}
