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
  const n = points.length;
  let length = 0;
  for (let i = 1; i < n; i++) {
    const [x, z] = points[i] ?? [0, 0];
    const [px, pz] = points[i - 1] ?? [0, 0];
    length += Math.hypot(x - px, z - pz);
  }
  return {
    x: Float32Array.from(points, (p) => p[0]),
    z: Float32Array.from(points, (p) => p[1]),
    n,
    len: length,
    to: [],
    ok: 0,
    ...fields,
  };
}

export const lengthOf = (points: readonly Coordinate[]): number =>
  points.reduce((sum, q, i) => {
    const p = points[i - 1];
    return p ? sum + Math.hypot(q[0] - p[0], q[1] - p[1]) : 0;
  }, 0);

/** Points at even distances of about `step` metres */
export function resample(points: readonly Coordinate[], step = 1): Coordinate[] {
  let length = 0;
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i] ?? [0, 0];
    const [px, pz] = points[i - 1] ?? [0, 0];
    at.push((length += Math.hypot(x - px, z - pz)));
  }
  const n = Math.max(2, Math.round(length / step) + 1);
  const out: Coordinate[] = [];
  for (let i = 0, k = 1; i < n; i++) {
    const s = (length * i) / (n - 1);
    while (k < points.length - 1 && (at[k] ?? 0) < s) k++;
    const from = at[k - 1] ?? 0;
    const f = (s - from) / ((at[k] ?? 0) - from || 1);
    const [ax, az] = points[k - 1] ?? [0, 0];
    const [bx, bz] = points[k] ?? [0, 0];
    out.push([ax + (bx - ax) * f, az + (bz - az) * f]);
  }
  return out;
}

/** Average over r points on each side */
export function smoothPath(points: readonly Coordinate[], r: number): Coordinate[] {
  return points.map((_q, i) => {
    const k = Math.min(r, i, points.length - 1 - i);
    let x = 0;
    let z = 0;
    for (let j = -k; j <= k; j++) {
      const [px, pz] = points[i + j] ?? [0, 0];
      x += px;
      z += pz;
    }
    return [x / (2 * k + 1), z / (2 * k + 1)];
  });
}

/** Point at distance d along the segments of a path, starting at segment `from`. */
export function pointOnPath(path: readonly Segment[], distance: number, from = 0): Point {
  let d = distance;
  let i = from;
  while (i < path.length - 1 && d > (path[i]?.len ?? 0)) {
    d -= path[i]?.len ?? 0;
    i++;
  }
  const s = path[i];
  if (!s) return { x: 0, z: 0 };
  let f = (d / s.len) * (s.n - 1);
  const k = Math.max(0, Math.min(s.n - 2, Math.floor(f)));
  f -= k;
  const x0 = s.x[k] ?? 0;
  const z0 = s.z[k] ?? 0;
  return { x: x0 + ((s.x[k + 1] ?? 0) - x0) * f, z: z0 + ((s.z[k + 1] ?? 0) - z0) * f };
}

/** Direction of travel from p to q: 0 north (-z), a quarter turn east. */
export const heading = (p: Coordinate, q: Coordinate): number => Math.atan2(q[0] - p[0], -(q[1] - p[1]));

export const turned = (e: number, f: number): number =>
  Math.abs(Math.atan2(Math.sin(f - e), Math.cos(f - e)));

/** A soft curve from P, heading e, to Q, heading f; `share` sets how far the handles reach. */
export function bezier(from: Coordinate, e: number, to: Coordinate, f: number, share: number): Coordinate[] {
  const k = Math.hypot(to[0] - from[0], to[1] - from[1]) * share;
  const c: Coordinate[] = [
    from,
    [from[0] + Math.sin(e) * k, from[1] - Math.cos(e) * k],
    [to[0] - Math.sin(f) * k, to[1] + Math.cos(f) * k],
    to,
  ];
  const points: Coordinate[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const s = 1 - t;
    const weights = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    const value = (j: 0 | 1) => weights.reduce((m, w, n) => m + w * (c[n]?.[j] ?? 0), 0);
    points.push([value(0), value(1)]);
  }
  return points;
}

/** Curves across one crossing that come too close to each other are foes: only one at a time. */
export function markFoes(spot: Spot): void {
  for (const s of spot.list)
    for (const o of spot.list)
      if (s !== o && s.prev !== o.prev && !s.foes?.has(o) && comeClose(s, o)) {
        s.foes?.add(o);
        o.foes?.add(s);
      }
}

function comeClose(s: Segment, o: Segment): boolean {
  for (let i = 0; i < s.n; i++)
    for (let j = 0; j < o.n; j++)
      if (Math.hypot((s.x[i] ?? 0) - (o.x[j] ?? 0), (s.z[i] ?? 0) - (o.z[j] ?? 0)) < 3.1) return true;
  return false;
}
