// Lanes of the streets outside the old town: one per direction, shortened at crossings, cut into segments
import type { Chain, NetNode, NetWorld } from './district-net';
import { bendOf, fitting } from './district-curves';
import { besideLine } from './lanes';
import { createSegment, resample, smoothPath, type Coordinate, type Segment } from './segment';

export interface DistrictLane {
  p: Coordinate[];
  c: Chain;
  cut: [number, number];
  from: NetNode;
  to: NetNode;
  first?: Segment;
  last?: Segment;
}

/** The offsets to try: the middle of a one-way street, otherwise the right half */
function offsetsFor(c: Chain, want: number): number[] {
  return c.one ? [0, 0.5, -0.5, 1, -1] : [want, want - 0.3, want - 0.6];
}

function bestLine(
  c: Chain,
  line: readonly Coordinate[],
  world: NetWorld,
): { g: number; p: Coordinate[] } | null {
  const want = Math.max(1.35, c.w / 2);
  let best: { g: number; p: Coordinate[] } | null = null;
  for (const o of offsetsFor(c, want)) {
    if (!c.one && o < 1) break;
    let p = line.map((_q, i) => besideLine(line, i, o));
    if (!c.round) p = smoothPath(p, 3);
    const g = c.deck ? 3 : Math.min(...p.map((q) => world.gapAt(q[0], q[1])));
    if (!best || g > best.g) best = { g, p };
    if (g > 1.08) break;
  }
  return best;
}

export function lanesOfChain(c: Chain, world: NetWorld): DistrictLane[] {
  const mid = smoothPath(resample(c.p), c.round ? 1 : 3);
  const lanes: DistrictLane[] = [];
  for (const back of c.one ? [false] : [false, true]) {
    const best = bestLine(c, back ? [...mid].reverse() : mid, world);
    if (!best || best.g < 0.9) continue;
    lanes.push({ p: best.p, c, cut: [0, 0], from: back ? c.to : c.from, to: back ? c.from : c.to });
  }
  return lanes;
}

/** Does lane o come closer than 3.4 m to q within 26 points of its end u? */
function comesClose(o: DistrictLane, u: number, q: Coordinate): boolean {
  const m = o.p.length - 1;
  for (let i = o.cut[u as 0 | 1]; i < Math.min(m, o.cut[u as 0 | 1] + 26); i++) {
    const r = o.p[u ? m - i : i] ?? [0, 0];
    if (Math.hypot(r[0] - q[0], r[1] - q[1]) < 3.4) return true;
  }
  return false;
}

function endsToTrim(ends: readonly [DistrictLane, number][], round: number): [DistrictLane, number][] {
  const trim: [DistrictLane, number][] = [];
  for (const end of ends) {
    const [l, w] = end;
    const n = l.p.length;
    if (l.cut[w as 0 | 1] >= n * (l.c.round ? 0.28 : 0.4) - 1) continue;
    const q = (w ? l.p[n - 1 - l.cut[1]] : l.p[l.cut[0]]) ?? [0, 0];
    if (round < (n < 26 ? 4 : 7) || ends.some(([o, u]) => o.c !== l.c && comesClose(o, u, q))) trim.push(end);
  }
  return trim;
}

/** Shortens the lane ends until they have enough room to each other at the crossing */
export function* trimDistrictEnds(
  cross: Map<NetNode, [DistrictLane, number][]>,
  find: (n: NetNode) => NetNode,
): Generator<undefined> {
  for (const ends of cross.values()) {
    const [first, side] = ends[0] ?? [];
    const isSingle = new Set(ends.map((e) => e[0].c)).size < 2;
    if (isSingle && first && !find(side ? first.to : first.from).core) continue;
    for (let round = 0; round < 30; round++) {
      const trim = endsToTrim(ends, round);
      if (!trim.length) break;
      for (const [l, w] of trim) l.cut[w as 0 | 1]++;
    }
    yield;
  }
}

const speedIn = (limit: number, turn: number) =>
  Math.max(3, Math.min(limit, Math.sqrt(2.2 / Math.max(turn, 0.01))));

/** Cuts the lane into segments of about 22 points, each with its own speed for its bends */
export function laneSegments(
  l: DistrictLane,
  find: (n: NetNode) => NetNode,
  out: Segment[],
  world: NetWorld,
): void {
  const p = l.p.slice(l.cut[0], l.p.length - l.cut[1]);
  const bend = bendOf(p);
  const n = p.length - 1;
  const k = Math.max(1, Math.floor(n / 22));
  const ok = fitting(p, l.c.major, world, l.c.deck) & (l.c.busOnly ? 4 : 7);
  const end = find(l.to);
  let last: Segment | null = null;
  for (let i = 0; i < k; i++) {
    const a = Math.round((n * i) / k);
    const b = Math.round((n * (i + 1)) / k);
    const turn = Math.max(...bend.slice(a, b + 1));
    const s = createSegment(p.slice(a, b + 1), {
      lane: true,
      lim: speedIn(l.c.lim, turn),
      turn,
      exit: false,
    });
    s.ok = ok;
    s.deck = l.c.deck;
    if (last) last.to = [s];
    else l.first = s;
    last = s;
    out.push(s);
  }
  if (last) last.exit = end.rim || end.core;
  l.last = last ?? undefined;
  l.p = p;
}
