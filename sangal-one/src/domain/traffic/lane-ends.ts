// Lane ends at a crossing of the old town are shortened until they have enough room to each other
import type { Coordinate, Segment } from './segment';

export interface Lane {
  p: Coordinate[];
  chain: number;
  /** Nodes at both ends */
  from: string;
  to: string;
  lim: number;
  /** Points cut off at the start and at the end */
  cut: [number, number];
  seg?: Segment;
}

/** The remaining points of the lane come closer than 3.4 m to q */
function comesClose(obj: Lane, next: Coordinate): boolean {
  return obj.p
    .slice(obj.cut[0], obj.p.length - obj.cut[1])
    .some((radius) => Math.hypot(radius[0] - next[0], radius[1] - next[1]) < 3.4);
}

function endsToTrim(ends: readonly [Lane, number][], round: number): [Lane, number][] {
  const trim: [Lane, number][] = [];
  for (const end of ends) {
    const [len, width] = end;
    if (len.p.length - len.cut[0] - len.cut[1] < 9) continue;
    const next = (width ? len.p[len.p.length - 1 - len.cut[1]] : len.p[len.cut[0]]) ?? [0, 0];
    if (
      round < (len.p.length < 26 ? 4 : 7) ||
      ends.some(([obj]) => obj.chain !== len.chain && comesClose(obj, next))
    )
      trim.push(end);
  }
  return trim;
}

/** `ends` are the lanes at one crossing with 0 for their start and 1 for their end. */
export function trimLaneEnds(ends: readonly [Lane, number][]): void {
  if (new Set(ends.map((entry) => entry[0].chain)).size < 2) return;
  for (let round = 0; round < 32; round++) {
    const trim = endsToTrim(ends, round);
    if (!trim.length) break;
    for (const [len, width] of trim) len.cut[width as 0 | 1]++;
  }
}
