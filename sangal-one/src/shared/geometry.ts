/** A place on the ground. X points east, z points south, both in metres. */
export interface Point {
  x: number;
  z: number;
}

export const distanceBetween = (from: Point, to: Point): number => Math.hypot(to.x - from.x, to.z - from.z);

/** Direction from one place to another: 0 looks south (+z), a quarter turn looks east (+x). */
export const directionTo = (from: Point, to: Point): number => Math.atan2(to.x - from.x, to.z - from.z);

/** The smaller turn from one direction to another, between -π and π. */
export const turnBetween = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Calls `isFree` every `step` metres between two places, the ends excluded. */
export function isLineFree(
  from: Point,
  to: Point,
  step: number,
  isFree: (x: number, z: number) => boolean,
): boolean {
  const length = distanceBetween(from, to);
  for (let along = step; along < length; along += step) {
    const share = along / length;
    if (!isFree(from.x + (to.x - from.x) * share, from.z + (to.z - from.z) * share)) return false;
  }
  return true;
}
