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
function offsetsFor(cell: Chain, want: number): number[] {
  return cell.one ? [0, 0.5, -0.5, 1, -1] : [want, want - 0.3, want - 0.6];
}

function bestLine(
  cell: Chain,
  line: readonly Coordinate[],
  world: NetWorld,
): { g: number; p: Coordinate[] } | null {
  const want = Math.max(1.35, cell.w / 2);
  let best: { g: number; p: Coordinate[] } | null = null;
  for (const obj of offsetsFor(cell, want)) {
    if (!cell.one && obj < 1) break;
    let point = line.map((_q, i) => besideLine(line, i, obj));
    if (!cell.round) point = smoothPath(point, 3);
    const group = cell.deck ? 3 : Math.min(...point.map((next) => world.gapAt(next[0], next[1])));
    if (!best || group > best.g) best = { g: group, p: point };
    if (group > 1.08) break;
  }
  return best;
}

export function lanesOfChain(cell: Chain, world: NetWorld): DistrictLane[] {
  const mid = smoothPath(resample(cell.p), cell.round ? 1 : 3);
  const lanes: DistrictLane[] = [];
  for (const back of cell.one ? [false] : [false, true]) {
    const best = bestLine(cell, back ? [...mid].reverse() : mid, world);
    if (!best || best.g < 0.9) continue;
    lanes.push({
      p: best.p,
      c: cell,
      cut: [0, 0],
      from: back ? cell.to : cell.from,
      to: back ? cell.from : cell.to,
    });
  }
  return lanes;
}

/** Does lane o come closer than 3.4 m to q within 26 points of its end u? */
function comesClose(district: DistrictLane, across: number, next: Coordinate): boolean {
  const item = district.p.length - 1;
  for (let i = district.cut[across as 0 | 1]; i < Math.min(item, district.cut[across as 0 | 1] + 26); i++) {
    const radius = district.p[across ? item - i : i] ?? [0, 0];
    if (Math.hypot(radius[0] - next[0], radius[1] - next[1]) < 3.4) return true;
  }
  return false;
}

function endsToTrim(ends: readonly [DistrictLane, number][], round: number): [DistrictLane, number][] {
  const trim: [DistrictLane, number][] = [];
  for (const end of ends) {
    const [district, width] = end;
    const count = district.p.length;
    if (district.cut[width as 0 | 1] >= count * (district.c.round ? 0.28 : 0.4) - 1) continue;
    const next = (width ? district.p[count - 1 - district.cut[1]] : district.p[district.cut[0]]) ?? [0, 0];
    if (
      round < (count < 26 ? 4 : 7) ||
      ends.some(([districtO, across]) => districtO.c !== district.c && comesClose(districtO, across, next))
    )
      trim.push(end);
  }
  return trim;
}

/** Shortens the lane ends until they have enough room to each other at the crossing */
export function* trimDistrictEnds(
  cross: Map<NetNode, [DistrictLane, number][]>,
  find: (count: NetNode) => NetNode,
): Generator<undefined> {
  for (const ends of cross.values()) {
    const [first, side] = ends[0] ?? [];
    const isSingle = new Set(ends.map((district) => district[0].c)).size < 2;
    if (isSingle && first && !find(side ? first.to : first.from).core) continue;
    for (let round = 0; round < 30; round++) {
      const trim = endsToTrim(ends, round);
      if (!trim.length) break;
      for (const [districtL, width] of trim) districtL.cut[width as 0 | 1]++;
    }
    yield;
  }
}

const speedIn = (limit: number, turn: number) =>
  Math.max(3, Math.min(limit, Math.sqrt(2.2 / Math.max(turn, 0.01))));

/** Cuts the lane into segments of about 22 points, each with its own speed for its bends */
export function laneSegments(
  district: DistrictLane,
  find: (count: NetNode) => NetNode,
  out: Segment[],
  world: NetWorld,
): void {
  const point = district.p.slice(district.cut[0], district.p.length - district.cut[1]);
  const bend = bendOf(point);
  const countN = point.length - 1;
  const step = Math.max(1, Math.floor(countN / 22));
  const ok = fitting(point, district.c.major, world, district.c.deck) & (district.c.busOnly ? 4 : 7);
  const end = find(district.to);
  let last: Segment | null = null;
  for (let i = 0; i < step; i++) {
    const angle = Math.round((countN * i) / step);
    const other = Math.round((countN * (i + 1)) / step);
    const turn = Math.max(...bend.slice(angle, other + 1));
    const seg = createSegment(point.slice(angle, other + 1), {
      lane: true,
      lim: speedIn(district.c.lim, turn),
      turn,
      exit: false,
    });
    seg.ok = ok;
    seg.deck = district.c.deck;
    if (last) last.to = [seg];
    else district.first = seg;
    last = seg;
    out.push(seg);
  }
  if (last) last.exit = end.rim || end.core;
  district.last = last ?? undefined;
  district.p = point;
}
