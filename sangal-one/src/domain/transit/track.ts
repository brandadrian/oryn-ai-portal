import type { Point } from '../../shared/geometry';

/** What lies under the track: the street, an own roadbed, a bridge or a tunnel */
export const TRACK_KIND = { street: 0, roadbed: 1, bridge: 2, tunnel: 3 } as const;

/** From this point on the track is of this kind */
export type KindSpan = readonly [from: number, kind: number];
/** East, height and south in metres */
export type TrackSpot = [x: number, y: number, z: number];
/** Direction of travel with length 1 as east and south share */
export type TrackDirection = [dx: number, dz: number];

/** One track with a point every metre in the direction of travel */
export interface Track {
  count: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  kind: Uint8Array;
}

/** Smoothing runs per axis in the order x, z, y: the first two axes are smoothed twice */
const SMOOTH_AXES = [0, 0, 1, 1, 2] as const;
/** The track is smoothed over five points */
const SMOOTH_SPAN = 2;

/** Points in centimetres and the length of the track up to each of them in metres */
function accumulate(data: readonly number[]): { points: TrackSpot[]; lengths: number[] } {
  const points: TrackSpot[] = [[data[0] ?? 0, data[1] ?? 0, data[2] ?? 0]];
  const lengths = [0];
  for (let i = 3; i < data.length; i += 3) {
    const last = points.at(-1) ?? [0, 0, 0];
    const stepX = data[i] ?? 0;
    const stepZ = data[i + 1] ?? 0;
    points.push([last[0] + stepX, last[1] + stepZ, last[2] + (data[i + 2] ?? 0)]);
    lengths.push((lengths.at(-1) ?? 0) + Math.hypot(stepX, stepZ) / 100);
  }
  return { points, lengths };
}

function smooth(values: Float32Array): void {
  const copy = values.slice();
  const last = values.length - SMOOTH_SPAN;
  for (let i = SMOOTH_SPAN; i < last; i++) {
    let sum = 0;
    for (let step = -SMOOTH_SPAN; step <= SMOOTH_SPAN; step++) sum += copy[i + step] ?? 0;
    values[i] = sum / (2 * SMOOTH_SPAN + 1);
  }
}

/** The segment of the polyline that holds a distance, moving on from the segment found before */
function segmentAt(lengths: readonly number[], count: number, at: number, from: number): number {
  let segment = from;
  while (segment < count - 2 && (lengths[segment + 1] ?? 0) < at) segment++;
  return segment;
}

/** The kind that holds at a segment, moving on from the span found before */
function spanAt(kinds: readonly KindSpan[], segment: number, from: number): number {
  let span = from;
  while (span < kinds.length - 1 && (kinds[span + 1]?.[0] ?? 0) <= segment) span++;
  return span;
}

/** Puts the point at a distance onto the three axes, between the two points of its segment */
function writePoint(
  axes: readonly Float32Array[],
  points: readonly TrackSpot[],
  lengths: readonly number[],
  place: { at: number; segment: number },
): void {
  const { at, segment } = place;
  const start = lengths[segment] ?? 0;
  const share = (at - start) / ((lengths[segment + 1] ?? 0) - start || 1);
  const from = points[segment] ?? [0, 0, 0];
  const to = points[segment + 1] ?? [0, 0, 0];
  axes.forEach((axis, index) => {
    axis[at] = ((from[index] ?? 0) + ((to[index] ?? 0) - (from[index] ?? 0)) * share) / 100;
  });
}

/** Track from the packed numbers: first point x, z, height in centimetres, then steps; one point per metre. */
export function unpackTrack(data: readonly number[], kinds: readonly KindSpan[]): Track {
  const { points, lengths } = accumulate(data);
  const count = Math.floor(lengths.at(-1) ?? 0) + 1;
  const axes = [0, 1, 2].map(() => new Float32Array(count));
  const kind = new Uint8Array(count);
  let segment = 0;
  let span = 0;
  for (let at = 0; at < count; at++) {
    segment = segmentAt(lengths, points.length, at, segment);
    span = spanAt(kinds, segment, span);
    writePoint(axes, points, lengths, { at, segment });
    kind[at] = kinds[span]?.[1] ?? 0;
  }
  for (const index of SMOOTH_AXES) smooth(axes[index] ?? new Float32Array(0));
  const [x = new Float32Array(0), z = new Float32Array(0), y = new Float32Array(0)] = axes;
  return { count, x, y, z, kind };
}

/** Place at a distance along the track, in between the points */
export function trackSpot(track: Track, distance: number): TrackSpot {
  const at = Math.max(0, Math.min(track.count - 1.001, distance));
  const index = Math.floor(at);
  const share = at - index;
  const lerp = (values: Float32Array): number => {
    const from = values[index] ?? 0;
    return from + ((values[index + 1] ?? 0) - from) * share;
  };
  return [lerp(track.x), lerp(track.y), lerp(track.z)];
}

/** Direction of travel at a point */
export function trackAlong(track: Track, index: number): TrackDirection {
  const before = Math.max(0, index - 1);
  const after = Math.min(track.count - 1, index + 1);
  const dx = (track.x[after] ?? 0) - (track.x[before] ?? 0);
  const dz = (track.z[after] ?? 0) - (track.z[before] ?? 0);
  const length = Math.hypot(dx, dz) || 1;
  return [dx / length, dz / length];
}

/** A place beside a point, to the right in the direction of travel for a positive offset */
export function trackBeside(track: Track, index: number, offset: number, height = 0): TrackSpot {
  const [dx, dz] = trackAlong(track, index);
  return [
    (track.x[index] ?? 0) - dz * offset,
    (track.y[index] ?? 0) + height,
    (track.z[index] ?? 0) + dx * offset,
  ];
}

/** The point of the track closest to a place, searched between two points */
export function nearestIndex(track: Track, place: Point, first = 0, last = track.count - 1): number {
  let best = first;
  let least = 1e9;
  for (let i = first; i <= last; i++) {
    const gap = ((track.x[i] ?? 0) - place.x) ** 2 + ((track.z[i] ?? 0) - place.z) ** 2;
    if (gap < least) {
      least = gap;
      best = i;
    }
  }
  return best;
}

/** Reach of a join to a track that already stands, in points to each side */
const JOIN_REACH = 25;
/** Tracks closer than this (metres) are moved onto the existing one */
const JOIN_LIMIT = 0.6;

/** Moves the track softly onto the end of a track that is drawn already, so that they meet without a step. */
export function joinTrack(track: Track, end: Point): void {
  const index = nearestIndex(track, end);
  const [dx, dz] = trackAlong(track, index);
  const offset = (end.z - (track.z[index] ?? 0)) * dx - (end.x - (track.x[index] ?? 0)) * dz;
  if (Math.abs(offset) >= JOIN_LIMIT) return;
  for (let step = -JOIN_REACH; step <= JOIN_REACH; step++) {
    const j = index + step;
    if (j < 0 || j >= track.count) continue;
    const shift =
      offset * (1 - Math.abs(step) / (JOIN_REACH + 1)) ** 2 * (1 + (2 * Math.abs(step)) / (JOIN_REACH + 1));
    track.x[j] = (track.x[j] ?? 0) - dz * shift;
    track.z[j] = (track.z[j] ?? 0) + dx * shift;
  }
}

/** Where the old town is, its own ground counts */
export function fitToGround(
  track: Track,
  isInTown: (x: number, z: number) => boolean,
  groundAt: (x: number, z: number) => number,
): void {
  for (let i = 0; i < track.count; i++) {
    const x = track.x[i] ?? 0;
    const z = track.z[i] ?? 0;
    if (isInTown(x, z)) track.y[i] = groundAt(x, z);
  }
}
