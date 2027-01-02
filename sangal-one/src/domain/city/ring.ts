// Closed outlines as lists of points. For flat lists of numbers see isInOutline in shared/geometry.ts
import type { GroundPoint } from './old-town-area';

export type Ring = readonly GroundPoint[];

/** Calls `visit` with the start and the end of every side, the closing side first. */
function forEachSide(ring: Ring, visit: (from: GroundPoint, to: GroundPoint) => void): void {
  let from = ring.at(-1);
  for (const to of ring) {
    if (from) visit(from, to);
    from = to;
  }
}

/** Area in square metres, negative if the ring runs the other way round. */
export function signedAreaOf(ring: Ring): number {
  let sum = 0;
  forEachSide(ring, (from, to) => (sum += from[0] * to[1] - to[0] * from[1]));
  return sum / 2;
}

export function isInRing(ring: Ring, x: number, z: number): boolean {
  let isInside = false;
  forEachSide(ring, ([fromX, fromZ], [toX, toZ]) => {
    const crossesRow = toZ > z !== fromZ > z;
    if (crossesRow && x < ((fromX - toX) * (z - toZ)) / (fromZ - toZ) + toX) isInside = !isInside;
  });
  return isInside;
}

export function distanceToRing(ring: Ring, x: number, z: number): number {
  let shortest = 1e9;
  forEachSide(ring, ([fromX, fromZ], [toX, toZ]) => {
    const [dx, dz] = [toX - fromX, toZ - fromZ];
    const share = Math.max(0, Math.min(1, ((x - fromX) * dx + (z - fromZ) * dz) / (dx * dx + dz * dz || 1)));
    shortest = Math.min(shortest, Math.hypot(fromX + dx * share - x, fromZ + dz * share - z));
  });
  return shortest;
}

export interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function boundsOf(ring: Ring, margin = 0): Bounds {
  const allX = ring.map(([x]) => x);
  const allZ = ring.map(([, z]) => z);
  return {
    minX: Math.min(...allX) - margin,
    maxX: Math.max(...allX) + margin,
    minZ: Math.min(...allZ) - margin,
    maxZ: Math.max(...allZ) + margin,
  };
}
