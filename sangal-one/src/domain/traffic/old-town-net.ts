// Street net of the old town from the OpenStreetMap ways: lanes on the right, soft curves across crossings
import type { RoadTrafficContent } from '../../content/schemas/road-traffic';
import { besideLine, laneBeside, type GapAt } from './lanes';
import { trimLaneEnds, type Lane } from './lane-ends';
import { markFits, type FitType } from './fitting';
import {
  bezier,
  coordinateAt,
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

const nodeId = (point: Coordinate) => `${point[0].toFixed(1)},${point[1].toFixed(1)}`;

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
    for (const next of [...points, null]) {
      if (next && inEdge(next)) {
        part.push(next);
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
  for (const width of ways)
    width.p.forEach((next, i) => {
      const key = nodeId(next);
      uses.set(key, (uses.get(key) ?? 0) + (i === 0 || i === width.p.length - 1 ? 1 : 2));
    });
  const bits: Piece[] = [];
  for (const widthW of ways) {
    let from = 0;
    for (let i = 1; i < widthW.p.length; i++)
      if (i === widthW.p.length - 1 || (uses.get(nodeId(widthW.p[i] ?? [0, 0])) ?? 0) > 2) {
        bits.push({ ...widthW, p: widthW.p.slice(from, i + 1) });
        from = i;
      }
  }
  return bits;
}

/** Joins pieces at points with exactly two neighbours */
function joinPieces(bits: Piece[], uses: Map<string, number>): void {
  const joinOnce = () => {
    for (const otherB of bits) {
      const key = nodeId(otherB.p.at(-1) ?? [0, 0]);
      if (uses.get(key) !== 2) continue;
      const obj = bits.find(
        (other) =>
          other !== otherB &&
          other.one === otherB.one &&
          (nodeId(other.p[0] ?? [0, 0]) === key || (!other.one && nodeId(other.p.at(-1) ?? [0, 0]) === key)),
      );
      if (!obj) continue;
      const next = nodeId(obj.p[0] ?? [0, 0]) === key ? obj.p : [...obj.p].reverse();
      otherB.p = [...otherB.p, ...next.slice(1)];
      uses.set(key, 9);
      bits.splice(bits.indexOf(obj), 1);
      return true;
    }
    return false;
  };
  while (joinOnce());
}

/** Very short pieces belong to the crossing: their ends become one node */
function crossingRoots(bits: readonly Piece[]): (key: string) => string {
  const root: Record<string, string> = {};
  const find = (key: string) => {
    let keyK = key;
    while (root[keyK] && root[keyK] !== keyK) keyK = root[keyK] ?? keyK;
    return keyK;
  };
  for (const other of bits)
    if (lengthOf(other.p) < 13) {
      const keyU = find(nodeId(other.p[0] ?? [0, 0]));
      const keyW = find(nodeId(other.p.at(-1) ?? [0, 0]));
      if (keyU !== keyW) root[keyU] = keyW;
    }
  return find;
}

/** Both lanes of a street; in a narrow place the middle line moves a little to one side */
function lanesOf(other: Piece, gapAt: GapAt): [Coordinate[] | null, Coordinate[] | null] {
  const mid = smoothPath(resample(other.p), 4);
  const want = other.h === 'residential' || other.h === 'living_street' ? 1.6 : 1.9;
  if (other.one) return [laneBeside(mid, 0, -3.2, 3.2, gapAt), null];
  let forth = laneBeside(mid, want, 1.4, 4.6, gapAt);
  let back = laneBeside([...mid].reverse(), want, 1.4, 4.6, gapAt);
  for (const entry of [0.8, -0.8, 1.6, -1.6, 2.4, -2.4])
    if (!forth || !back) {
      const moved = mid.map((_q, i) => besideLine(mid, i, entry));
      forth = laneBeside(moved, want, 1.4, 4.6, gapAt);
      back = laneBeside([...moved].reverse(), want, 1.4, 4.6, gapAt);
    }
  if (!forth || !back)
    return [laneBeside(mid, 0, -3.2, 3.2, gapAt) ?? laneBeside(mid, 0, -8, 8, gapAt), null];
  return [forth, back];
}

function createLanes(
  bits: readonly Piece[],
  find: (key: string) => string,
  rules: Rules,
  gapAt: GapAt,
): Lane[] {
  const lanes: Lane[] = [];
  const limits: Record<string, number | undefined> = rules.limits;
  bits.forEach((piece, chain) => {
    if (lengthOf(piece.p) < 13) return;
    const [forth, back] = lanesOf(piece, gapAt);
    const limit = limits[piece.h] ?? rules.limits.other;
    for (const [points, street] of [
      [forth, piece.p],
      [back, [...piece.p].reverse()],
    ] as const)
      if (points)
        lanes.push({
          p: points,
          chain,
          from: find(nodeId(coordinateAt(street, 0))),
          to: find(nodeId(coordinateAt(street, street.length - 1))),
          lim: limit,
          cut: [0, 0],
        });
  });
  return lanes;
}

/** A soft curve from the end of lane l to the start of lane o, if it is not too sharp and has room */
function curveAcross(from: Lane, to: Lane, spot: Spot, gapAt: GapAt): Segment | null {
  const end = coordinateAt(from.p, from.p.length - 1);
  const start = coordinateAt(to.p, 0);
  const entry = heading(coordinateAt(from.p, Math.max(0, from.p.length - 3)), end);
  const shareF = heading(start, coordinateAt(to.p, Math.min(2, to.p.length - 1)));
  const bend = Math.abs(Math.atan2(Math.sin(shareF - entry), Math.cos(shareF - entry)));
  if (bend > 2.5 || Math.hypot(start[0] - end[0], start[1] - end[1]) < 1.5) return null;
  for (const share of [0.4, 0.55, 0.3]) {
    const point = resample(bezier(end, entry, start, shareF, share));
    const turn = sharpestTurn(point);
    if (turn > 0.3 || point.some((next) => gapAt(...next) < 1.15)) continue;
    const segS = createSegment(point, {
      lane: false,
      turn,
      lim: turn < 0.03 ? 9 : Math.max(3.2, Math.min(9, Math.sqrt(2.4 / turn))),
      spot,
      prev: from.seg,
      next: to.seg,
      foes: new Set(),
    });
    segS.to = to.seg ? [to.seg] : [];
    return segS;
  }
  return null;
}

/** Largest change of direction per metre */
function sharpestTurn(point: readonly Coordinate[]): number {
  let turn = 0;
  for (let i = 2; i < point.length; i++) {
    const [ax, az] = point[i - 2] ?? [0, 0];
    const [bx, bz] = point[i - 1] ?? [0, 0];
    const [cx, cz] = point[i] ?? [0, 0];
    const group = Math.atan2(bx - ax, -(bz - az));
    const radius = Math.atan2(cx - bx, -(cz - bz));
    turn = Math.max(
      turn,
      Math.abs(Math.atan2(Math.sin(radius - group), Math.cos(radius - group))) / Math.hypot(cx - bx, cz - bz),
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
    for (const [len, width] of ends)
      if (width)
        for (const [obj, across] of ends)
          if (!across && obj.chain !== len.chain) {
            const segS = curveAcross(len, obj, spot, gapAt);
            if (!segS) continue;
            spot.list.push(segS);
            segs.push(segS);
            len.seg?.to.push(segS);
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
  for (const len of lanes) {
    (cross[len.from] ??= []).push([len, 0]);
    (cross[len.to] ??= []).push([len, 1]);
  }
  for (const ends of Object.values(cross)) trimLaneEnds(ends);
  const [west, east, north, south] = rules.edge;
  const isAtEdge = (point: Coordinate) =>
    point[0] < west + 18 || point[0] > east - 18 || point[1] < north + 18 || point[1] > south - 18;
  for (const lenL of lanes) {
    lenL.p = lenL.p.slice(lenL.cut[0], lenL.p.length - lenL.cut[1]);
    lenL.seg = createSegment(lenL.p, { lane: true, lim: lenL.lim, exit: isAtEdge(lenL.p.at(-1) ?? [0, 0]) });
    segs.push(lenL.seg);
  }
  addCurves(cross, segs, crossings, gapAt);
  markFits(segs, types, gapAt);
}
