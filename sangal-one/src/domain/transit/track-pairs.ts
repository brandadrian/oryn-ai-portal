import { TRACK_KIND, type Track } from './track';

/** How the two tracks of the line lie next to each other */
export interface TrackPair {
  /** Same place on the other track for every point of the first track */
  twin: Int32Array;
  /** 1 where both tracks fall together, so that there is only one track */
  single: [Uint8Array, Uint8Array];
}

/** Sections of single track: from to until for each direction */
export type SingleSection = [first: [from: number, until: number], second: [from: number, until: number]];

/** Two tracks closer than this (metres) count as one */
const SAME_TRACK = 0.8;
/** Single track shorter than this (points) is no section of its own */
const MIN_SECTION = 25;

/** Pairs every point of the first track with the closest point of the second, walking along both. */
export function pairTracks(first: Track, second: Track): TrackPair {
  const twin = new Int32Array(first.count);
  const single: [Uint8Array, Uint8Array] = [new Uint8Array(first.count), new Uint8Array(second.count)];
  let last = second.count - 1;
  const gap = (i: number, other: number): number =>
    ((second.x[other] ?? 0) - (first.x[i] ?? 0)) ** 2 + ((second.z[other] ?? 0) - (first.z[i] ?? 0)) ** 2;
  for (let i = 0; i < first.count; i++) {
    let best = last;
    for (let other = Math.max(0, last - 8); other <= Math.min(second.count - 1, last + 3); other++)
      if (gap(i, other) < gap(i, best)) best = other;
    last = best;
    twin[i] = best;
    if (gap(i, best) < SAME_TRACK) {
      single[0][i] = 1;
      single[1][best] = 1;
    }
  }
  // A single gap in the single track is a hole in the data
  for (let i = 1; i < second.count - 1; i++) if (single[1][i - 1] && single[1][i + 1]) single[1][i] = 1;
  return { twin, single };
}

/** Stretches of single track where trains must not meet, for both directions */
export function singleSections(count: number, pair: TrackPair): SingleSection[] {
  const sections: SingleSection[] = [];
  let from = -1;
  for (let i = 0; i <= count; i++) {
    const isSingle = i < count && pair.single[0][i] === 1;
    if (isSingle && from < 0) from = i;
    if (!isSingle && from >= 0) {
      if (i - from > MIN_SECTION)
        sections.push([
          [from, i - 1],
          [pair.twin[i - 1] ?? 0, pair.twin[from] ?? 0],
        ]);
      from = -1;
    }
  }
  return sections;
}

const CELL = 2;
const CELL_ROW = 8192;
/** Tracks are counted in the grid up to this distance from the middle */
const CELL_REACH = 2.6;
const ORIGIN_X = 7000;
const ORIGIN_Z = 3000;

/** Number of the grid cell (2 m) that holds a place */
export const cellKey = (x: number, z: number): number =>
  Math.floor((x + ORIGIN_X) / CELL) * CELL_ROW + Math.floor((z + ORIGIN_Z) / CELL);

/** For every cell next to a track the closest point of the track; tunnels are left out. */
export function trackCells(track: Track): Map<number, number> {
  const cells = new Map<number, number>();
  const gaps = new Map<number, number>();
  for (let i = 0; i < track.count; i++) {
    if (track.kind[i] === TRACK_KIND.tunnel) continue;
    const x = track.x[i] ?? 0;
    const z = track.z[i] ?? 0;
    for (let column = -2; column < 3; column++)
      for (let row = -2; row < 3; row++) {
        const cx = (Math.floor((x + ORIGIN_X) / CELL) + column) * CELL - (ORIGIN_X - 1);
        const cz = (Math.floor((z + ORIGIN_Z) / CELL) + row) * CELL - (ORIGIN_Z - 1);
        const gap = Math.hypot(cx - x, cz - z);
        const key = cellKey(cx, cz);
        const known = gaps.get(key);
        if (gap < CELL_REACH && !(known !== undefined && known <= gap)) {
          gaps.set(key, gap);
          cells.set(key, i);
        }
      }
  }
  return cells;
}
