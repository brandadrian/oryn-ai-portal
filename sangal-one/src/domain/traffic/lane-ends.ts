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
function comesClose(o: Lane, q: Coordinate): boolean {
  return o.p.slice(o.cut[0], o.p.length - o.cut[1]).some((r) => Math.hypot(r[0] - q[0], r[1] - q[1]) < 3.4);
}

function endsToTrim(ends: readonly [Lane, number][], round: number): [Lane, number][] {
  const trim: [Lane, number][] = [];
  for (const end of ends) {
    const [l, w] = end;
    if (l.p.length - l.cut[0] - l.cut[1] < 9) continue;
    const q = (w ? l.p[l.p.length - 1 - l.cut[1]] : l.p[l.cut[0]]) ?? [0, 0];
    if (round < (l.p.length < 26 ? 4 : 7) || ends.some(([o]) => o.chain !== l.chain && comesClose(o, q)))
      trim.push(end);
  }
  return trim;
}

/** `ends` are the lanes at one crossing with 0 for their start and 1 for their end. */
export function trimLaneEnds(ends: readonly [Lane, number][]): void {
  if (new Set(ends.map((e) => e[0].chain)).size < 2) return;
  for (let round = 0; round < 32; round++) {
    const trim = endsToTrim(ends, round);
    if (!trim.length) break;
    for (const [l, w] of trim) l.cut[w as 0 | 1]++;
  }
}
