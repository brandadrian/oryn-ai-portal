// Street net of the old town from the OpenStreetMap ways: lanes on the right, soft curves across crossings
import type { RoadTrafficContent } from '../../content/schemas/road-traffic';
import { besideLine, laneBeside, type GapAt } from './lanes';
import { trimLaneEnds, type Lane } from './lane-ends';
import { markFits, type FitType } from './fitting';
import {
  bezier,
  createSegment,
  heading,
  lengthOf,
  markFoes,
  resample,
  smoothPath,
  type Coordinate,
  type Segment,
  type Spot,
} from './segment';

type Rules = RoadTrafficContent['oldTown'];
/** [id, points, is building, kind of way] as in old-town.json */
export type Way = readonly [string | number, readonly Coordinate[], unknown, string | null, ...unknown[]];

interface Piece {
  p: Coordinate[];
  h: string;
  one: boolean;
}

const nodeId = (p: Coordinate) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

export function isCarStreet(
  rules: Rules,
  id: string | number,
  points: readonly Coordinate[],
  kind: string,
): boolean {
  const beyond = rules.livingStreetsBeyond;
  return (
    !rules.noTraffic.includes(+id) &&
    (rules.streets.includes(kind) ||
      (kind === 'living_street' && points.every(([x, z]) => z < beyond.z || x < beyond.x)))
  );
}

/** Streets with cars inside the edge, cut where they leave it */
function collectWays(ways: readonly Way[], rules: Rules): Piece[] {
  const [west, east, north, south] = rules.edge;
  const inEdge = ([x, z]: Coordinate) => x > west && x < east && z > north && z < south;
  const out: Piece[] = [];
  for (const [id, points, isBuilding, kind] of ways) {
    if (isBuilding || !kind || !isCarStreet(rules, id, points, kind)) continue;
    let part: Coordinate[] = [];
    for (const q of [...points, null]) {
      if (q && inEdge(q)) {
        part.push(q);
        continue;
      }
      if (part.length > 1) out.push({ p: part, h: kind, one: rules.oneWay.includes(+id) });
      part = [];
    }
  }
  return out;
}

/** Cuts the ways at points that more than two of them share */
function splitAtNodes(ways: readonly Piece[], uses: Map<string, number>): Piece[] {
  for (const w of ways)
    w.p.forEach((q, i) => {
      const k = nodeId(q);
      uses.set(k, (uses.get(k) ?? 0) + (i === 0 || i === w.p.length - 1 ? 1 : 2));
    });
  const bits: Piece[] = [];
  for (const w of ways) {
    let from = 0;
    for (let i = 1; i < w.p.length; i++)
      if (i === w.p.length - 1 || (uses.get(nodeId(w.p[i] ?? [0, 0])) ?? 0) > 2) {
        bits.push({ ...w, p: w.p.slice(from, i + 1) });
        from = i;
      }
  }
  return bits;
}

/** Joins pieces at points with exactly two neighbours */
function joinPieces(bits: Piece[], uses: Map<string, number>): void {
  const joinOnce = () => {
    for (const b of bits) {
      const k = nodeId(b.p.at(-1) ?? [0, 0]);
      if (uses.get(k) !== 2) continue;
      const o = bits.find(
        (other) =>
          other !== b &&
          other.one === b.one &&
          (nodeId(other.p[0] ?? [0, 0]) === k || (!other.one && nodeId(other.p.at(-1) ?? [0, 0]) === k)),
      );
      if (!o) continue;
      const q = nodeId(o.p[0] ?? [0, 0]) === k ? o.p : [...o.p].reverse();
      b.p = [...b.p, ...q.slice(1)];
      uses.set(k, 9);
      bits.splice(bits.indexOf(o), 1);
      return true;
    }
    return false;
  };
  while (joinOnce());
}

/** Very short pieces belong to the crossing: their ends become one node */
function crossingRoots(bits: readonly Piece[]): (k: string) => string {
  const root: Record<string, string> = {};
  const find = (key: string) => {
    let k = key;
    while (root[k] && root[k] !== k) k = root[k] ?? k;
    return k;
  };
  for (const b of bits)
    if (lengthOf(b.p) < 13) {
      const u = find(nodeId(b.p[0] ?? [0, 0]));
      const w = find(nodeId(b.p.at(-1) ?? [0, 0]));
      if (u !== w) root[u] = w;
    }
  return find;
}

/** Both lanes of a street; in a narrow place the middle line moves a little to one side */
function lanesOf(b: Piece, gapAt: GapAt): [Coordinate[] | null, Coordinate[] | null] {
  const mid = smoothPath(resample(b.p), 4);
  const want = b.h === 'residential' || b.h === 'living_street' ? 1.6 : 1.9;
  if (b.one) return [laneBeside(mid, 0, -3.2, 3.2, gapAt), null];
  let forth = laneBeside(mid, want, 1.4, 4.6, gapAt);
  let back = laneBeside([...mid].reverse(), want, 1.4, 4.6, gapAt);
  for (const e of [0.8, -0.8, 1.6, -1.6, 2.4, -2.4])
    if (!forth || !back) {
      const moved = mid.map((_q, i) => besideLine(mid, i, e));
      forth = laneBeside(moved, want, 1.4, 4.6, gapAt);
      back = laneBeside([...moved].reverse(), want, 1.4, 4.6, gapAt);
    }
  if (!forth || !back)
    return [laneBeside(mid, 0, -3.2, 3.2, gapAt) ?? laneBeside(mid, 0, -8, 8, gapAt), null];
  return [forth, back];
}

function createLanes(
  bits: readonly Piece[],
  find: (k: string) => string,
  rules: Rules,
  gapAt: GapAt,
): Lane[] {
  const lanes: Lane[] = [];
  bits.forEach((b, chain) => {
    if (lengthOf(b.p) < 13) return;
    const [forth, back] = lanesOf(b, gapAt);
    const limit = rules.limits[b.h as 'living_street' | 'residential'] ?? rules.limits.other;
    for (const [p, m] of [
      [forth, b.p],
      [back, [...b.p].reverse()],
    ] as const)
      if (p)
        lanes.push({
          p,
          chain,
          from: find(nodeId(m[0] ?? [0, 0])),
          to: find(nodeId(m.at(-1) ?? [0, 0])),
          lim: limit,
          cut: [0, 0],
        });
  });
  return lanes;
}

/** A soft curve from the end of lane l to the start of lane o, if it is not too sharp and has room */
function curveAcross(l: Lane, o: Lane, spot: Spot, gapAt: GapAt): Segment | null {
  const end = l.p.at(-1) ?? [0, 0];
  const start = o.p[0] ?? [0, 0];
  const e = heading(l.p.at(-3) ?? l.p[0] ?? end, end);
  const f = heading(start, o.p[2] ?? o.p.at(-1) ?? start);
  const bend = Math.abs(Math.atan2(Math.sin(f - e), Math.cos(f - e)));
  if (bend > 2.5 || Math.hypot(start[0] - end[0], start[1] - end[1]) < 1.5) return null;
  for (const share of [0.4, 0.55, 0.3]) {
    const p = resample(bezier(end, e, start, f, share));
    const turn = sharpestTurn(p);
    if (turn > 0.3 || p.some((q) => gapAt(...q) < 1.15)) continue;
    const s = createSegment(p, {
      lane: false,
      turn,
      lim: turn < 0.03 ? 9 : Math.max(3.2, Math.min(9, Math.sqrt(2.4 / turn))),
      spot,
      prev: l.seg,
      next: o.seg,
      foes: new Set(),
    });
    s.to = [o.seg as Segment];
    return s;
  }
  return null;
}

/** Largest change of direction per metre */
function sharpestTurn(p: readonly Coordinate[]): number {
  let turn = 0;
  for (let i = 2; i < p.length; i++) {
    const [ax, az] = p[i - 2] ?? [0, 0];
    const [bx, bz] = p[i - 1] ?? [0, 0];
    const [cx, cz] = p[i] ?? [0, 0];
    const g = Math.atan2(bx - ax, -(bz - az));
    const r = Math.atan2(cx - bx, -(cz - bz));
    turn = Math.max(
      turn,
      Math.abs(Math.atan2(Math.sin(r - g), Math.cos(r - g))) / Math.hypot(cx - bx, cz - bz),
    );
  }
  return turn;
}

function addCurves(
  cross: Record<string, [Lane, number][]>,
  segs: Segment[],
  crossings: Spot[],
  gapAt: GapAt,
): void {
  for (const ends of Object.values(cross)) {
    const spot: Spot = { busy: [], list: [] };
    crossings.push(spot);
    for (const [l, w] of ends)
      if (w)
        for (const [o, u] of ends)
          if (!u && o.chain !== l.chain) {
            const s = curveAcross(l, o, spot, gapAt);
            if (!s) continue;
            spot.list.push(s);
            segs.push(s);
            l.seg?.to.push(s);
          }
    markFoes(spot);
  }
}

/** Builds the net into `segs` and `crossings`. */
export function buildOldTownNet(
  ways: readonly Way[],
  rules: Rules,
  gapAt: GapAt,
  types: readonly FitType[],
  { segs, crossings }: { segs: Segment[]; crossings: Spot[] },
): void {
  const uses = new Map<string, number>();
  const bits = splitAtNodes(collectWays(ways, rules), uses);
  joinPieces(bits, uses);
  const lanes = createLanes(bits, crossingRoots(bits), rules, gapAt);
  const cross: Record<string, [Lane, number][]> = {};
  for (const l of lanes) {
    (cross[l.from] ??= []).push([l, 0]);
    (cross[l.to] ??= []).push([l, 1]);
  }
  for (const ends of Object.values(cross)) trimLaneEnds(ends);
  const [west, east, north, south] = rules.edge;
  const isAtEdge = (p: Coordinate) =>
    p[0] < west + 18 || p[0] > east - 18 || p[1] < north + 18 || p[1] > south - 18;
  for (const l of lanes) {
    l.p = l.p.slice(l.cut[0], l.p.length - l.cut[1]);
    l.seg = createSegment(l.p, { lane: true, lim: l.lim, exit: isAtEdge(l.p.at(-1) ?? [0, 0]) });
    segs.push(l.seg);
  }
  addCurves(cross, segs, crossings, gapAt);
  markFits(segs, types, gapAt);
}
