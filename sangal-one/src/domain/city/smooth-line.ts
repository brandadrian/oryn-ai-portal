// Rounds the corners of a measured line, so that streets bend instead of breaking
import type { Point } from '../../shared/geometry';

/** A corner is rounded over at most this far to each side */
const LARGEST_CUT_M = 7;
/** Points of one rounded corner */
const CORNER_STEPS = 5;

const between = (from: Point, to: Point, share: number): Point => ({
  x: from.x + (to.x - from.x) * share,
  z: from.z + (to.z - from.z) * share,
});

/** Replaces every corner by a curve that starts and ends on the two sides. The ends of the line stay. */
export function roundCorners(line: readonly Point[]): Point[] {
  const first = line[0];
  if (!first || line.length < 3) return [...line];
  const round: Point[] = [first];
  for (let i = 1; i < line.length - 1; i++) {
    const [before, corner, after] = [line[i - 1], line[i], line[i + 1]] as [Point, Point, Point];
    const cut = (other: Point): Point => {
      const length = Math.hypot(other.x - corner.x, other.z - corner.z);
      return between(corner, other, length ? Math.min(LARGEST_CUT_M, length / 2) / length : 0);
    };
    const [start, end] = [cut(before), cut(after)];
    for (let step = 0; step <= CORNER_STEPS; step++) {
      const share = step / CORNER_STEPS;
      round.push(between(between(start, corner, share), between(corner, end, share), share));
    }
  }
  round.push(...line.slice(-1));
  return round.filter((point, i) => {
    const last = round[i - 1];
    return !last || Math.hypot(point.x - last.x, point.z - last.z) > 0.05;
  });
}

/** Adds points so that no piece is longer than `step`, so that a strip can follow the hills. */
export function splitLine(line: readonly Point[], step: number): Point[] {
  return line.flatMap((point, i) => {
    const next = line[i + 1];
    if (!next) return [point];
    const count = Math.max(1, Math.ceil(Math.hypot(next.x - point.x, next.z - point.z) / step));
    return Array.from({ length: count }, (_, part) => between(point, next, part / count));
  });
}

/** Sideways from every point. In a bend it is longer, so that the strip keeps its width. */
export function sidesOf(points: readonly Point[]): Point[] {
  const normal = (from: Point, to: Point): Point => {
    const length = Math.hypot(to.x - from.x, to.z - from.z) || 1;
    return { x: -(to.z - from.z) / length, z: (to.x - from.x) / length };
  };
  return points.map((point, i) => {
    const before = normal(points[i - 1] ?? point, points[i - 1] ? point : (points[i + 1] ?? point));
    const after = points[i + 1] ? normal(point, points[i + 1] ?? point) : before;
    const [x, z] = [before.x + after.x, before.z + after.z];
    const length = Math.hypot(x, z) || 1;
    const stretch = Math.max(0.6, (x * before.x + z * before.z) / length);
    return { x: x / length / stretch, z: z / length / stretch };
  });
}
