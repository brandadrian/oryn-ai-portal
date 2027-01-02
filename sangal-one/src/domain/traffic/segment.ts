// Pieces of lanes and of curves across crossings, and points along them
import type { Point } from '../../shared/geometry';

/** [x, z] */
export type Coordinate = [number, number];

/** A crossing: who holds which curve, and all curves across it */
export interface Spot {
  busy: unknown[];
  list: Segment[];
}

export interface Segment {
  x: Float32Array;
  z: Float32Array;
  n: number;
  len: number;
  /** Segments that follow */
  to: Segment[];
  /** Vehicles that fit, as bits of FITS */
  ok: number;
  lane: boolean;
  /** Speed limit in metres per second */
  lim: number;
  /** Vehicles may leave the net at its end */
  exit?: boolean;
  turn?: number;
  deck?: boolean;
  /** Curves across a crossing only */
  spot?: Spot;
  prev?: Segment;
  next?: Segment;
  foes?: Set<Segment>;
}

export function createSegment(
  points: readonly Coordinate[],
  fields: Omit<Segment, 'x' | 'z' | 'n' | 'len' | 'to' | 'ok'>,
): Segment {
  const count = points.length;
  let length = 0;
  for (let i = 1; i < count; i++) {
    const [x, z] = points[i] ?? [0, 0];
    const [px, pz] = points[i - 1] ?? [0, 0];
    length += Math.hypot(x - px, z - pz);
  }
  return {
    x: Float32Array.from(points, (point) => point[0]),
    z: Float32Array.from(points, (point) => point[1]),
    n: count,
    len: length,
    to: [],
    ok: 0,
    ...fields,
  };
}

/** Number at a place of a list; 0 beyond its end */
export const valueAt = (list: ArrayLike<number>, index: number): number => list[index] ?? 0;

/** Point of a list; [0, 0] beyond its end */
export const coordinateAt = (points: readonly Coordinate[], index: number): Coordinate =>
  points[index] ?? [0, 0];

/** Point `index` of a segment */
export const pointOf = (seg: Pick<Segment, 'x' | 'z'>, index: number): Coordinate => [
  valueAt(seg.x, index),
  valueAt(seg.z, index),
];

export const lengthOf = (points: readonly Coordinate[]): number =>
  points.reduce((sum, next, i) => {
    const point = points[i - 1];
    return point ? sum + Math.hypot(next[0] - point[0], next[1] - point[1]) : 0;
  }, 0);

/** Points at even distances of about `step` metres */
export function resample(points: readonly Coordinate[], step = 1): Coordinate[] {
  let length = 0;
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = coordinateAt(points, i);
    const [px, pz] = coordinateAt(points, i - 1);
    at.push((length += Math.hypot(x - px, z - pz)));
  }
  const count = Math.max(2, Math.round(length / step) + 1);
  const out: Coordinate[] = [];
  for (let i = 0, stepK = 1; i < count; i++) {
    const side = (length * i) / (count - 1);
    while (stepK < points.length - 1 && valueAt(at, stepK) < side) stepK++;
    const from = valueAt(at, stepK - 1);
    const share = (side - from) / (valueAt(at, stepK) - from || 1);
    const [ax, az] = coordinateAt(points, stepK - 1);
    const [bx, bz] = coordinateAt(points, stepK);
    out.push([ax + (bx - ax) * share, az + (bz - az) * share]);
  }
  return out;
}

/** Average over r points on each side */
export function smoothPath(points: readonly Coordinate[], radius: number): Coordinate[] {
  return points.map((_q, i) => {
    const step = Math.min(radius, i, points.length - 1 - i);
    let x = 0;
    let z = 0;
    for (let j = -step; j <= step; j++) {
      const [px, pz] = points[i + j] ?? [0, 0];
      x += px;
      z += pz;
    }
    return [x / (2 * step + 1), z / (2 * step + 1)];
  });
}

/** Point at distance d along the segments of a path, starting at segment `from`. */
export function pointOnPath(path: readonly Segment[], distance: number, from = 0): Point {
  let dist = distance;
  let i = from;
  const lengthAt = (index: number) => path[index]?.len ?? 0;
  while (i < path.length - 1 && dist > lengthAt(i)) {
    dist -= lengthAt(i);
    i++;
  }
  const seg = path[i];
  if (!seg) return { x: 0, z: 0 };
  let share = (dist / seg.len) * (seg.n - 1);
  const step = Math.max(0, Math.min(seg.n - 2, Math.floor(share)));
  share -= step;
  const [x0, z0] = pointOf(seg, step);
  const [x1, z1] = pointOf(seg, step + 1);
  return { x: x0 + (x1 - x0) * share, z: z0 + (z1 - z0) * share };
}

/** Direction of travel from p to q: 0 north (-z), a quarter turn east. */
export const heading = (point: Coordinate, next: Coordinate): number =>
  Math.atan2(next[0] - point[0], -(next[1] - point[1]));

export const turned = (entry: number, share: number): number =>
  Math.abs(Math.atan2(Math.sin(share - entry), Math.cos(share - entry)));

/** A soft curve from P, heading e, to Q, heading f; `share` sets how far the handles reach. */
export function bezier(
  from: Coordinate,
  entry: number,
  to: Coordinate,
  shareF: number,
  share: number,
): Coordinate[] {
  const step = Math.hypot(to[0] - from[0], to[1] - from[1]) * share;
  const cell: Coordinate[] = [
    from,
    [from[0] + Math.sin(entry) * step, from[1] - Math.cos(entry) * step],
    [to[0] - Math.sin(shareF) * step, to[1] + Math.cos(shareF) * step],
    to,
  ];
  const points: Coordinate[] = [];
  for (let i = 0; i <= 40; i++) {
    const along = i / 40;
    const side = 1 - along;
    const weights = [
      side * side * side,
      3 * side * side * along,
      3 * side * along * along,
      along * along * along,
    ];
    const value = (j: 0 | 1) =>
      weights.reduce((item, width, count) => item + width * (cell[count]?.[j] ?? 0), 0);
    points.push([value(0), value(1)]);
  }
  return points;
}

/** Curves across one crossing that come too close to each other are foes: only one at a time. */
export function markFoes(spot: Spot): void {
  for (const seg of spot.list)
    for (const segO of spot.list)
      if (seg !== segO && seg.prev !== segO.prev && !seg.foes?.has(segO) && comeClose(seg, segO)) {
        seg.foes?.add(segO);
        segO.foes?.add(seg);
      }
}

function comeClose(seg: Segment, segO: Segment): boolean {
  for (let i = 0; i < seg.n; i++)
    for (let j = 0; j < segO.n; j++)
      if (Math.hypot((seg.x[i] ?? 0) - (segO.x[j] ?? 0), (seg.z[i] ?? 0) - (segO.z[j] ?? 0)) < 3.1)
        return true;
  return false;
}
