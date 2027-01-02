import type { Point, Position } from '../../../shared/geometry';

export interface LineMargin {
  /** Distance before and behind the line */
  away: number;
  /** Distance past its ends */
  past: number;
}

/** True if a surveyed corner stands on the line of a front that is drawn by hand */
export function isOnLine(
  [x, , z]: Readonly<Position>,
  [from, to]: readonly [Point, Point],
  { away, past }: LineMargin,
): boolean {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const length = Math.hypot(dx, dz);
  const along = ((x - from.x) * dx + (z - from.z) * dz) / length;
  const distance = Math.abs((x - from.x) * dz - (z - from.z) * dx) / length;
  return distance < away && along > -past && along < length + past;
}
