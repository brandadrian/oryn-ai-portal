// Outside the old town: how sharp a line bends, which vehicles fit and soft curves across crossings
import type { Line } from './district-ground';
import { FITS, type VehicleType } from './vehicle';
import {
  bezier,
  createSegment,
  heading,
  pointOf,
  markFoes,
  resample,
  turned,
  type Coordinate,
  type Segment,
  type Spot,
} from './segment';

export interface NetTools {
  gapAt: (x: number, z: number) => number;
  /** Distance from (x, z) to the line [x1, z1, x2, z2] */
  lineGap: (line: Line, x: number, z: number) => number;
  /** Small car, van and bus, in this order */
  types: readonly Pick<VehicleType, 'bit' | 'hw' | 'wb'>[];
}

/** Change of direction per metre at every point, over two points on each side */
export function bendOf(point: readonly Coordinate[]): Float32Array {
  const out = new Float32Array(point.length);
  for (let i = 0; i < point.length; i++) {
    const angle = Math.max(0, i - 2);
    const other = Math.min(point.length - 1, i + 2);
    if (i - angle < 1 || other - i < 1) continue;
    const pa = point[angle] ?? [0, 0];
    const pb = point[other] ?? [0, 0];
    const here = point[i] ?? [0, 0];
    out[i] =
      turned(heading(pa, here), heading(here, pb)) / (Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) / 2 || 1);
  }
  return out;
}

/** Which vehicles fit through? Long vehicles swing out in bends, buses only on major roads and soft bends */
export function fitting(point: readonly Coordinate[], major: boolean, tools: NetTools, deck = false): number {
  const gap = point.map((next) => (deck ? 3 : tools.gapAt(next[0], next[1])));
  const bend = bendOf(point);
  let ok = 0;
  for (const along of tools.types) {
    const isBus = along.bit === FITS.bus;
    const fits = (group: number, i: number) => {
      const other = bend[i] ?? 0;
      return (
        group > along.hw + 0.06 + Math.min(0.5, (other * along.wb * along.wb) / 8) && (!isBus || other < 0.2)
      );
    };
    if ((!isBus || major) && gap.every(fits)) ok |= along.bit;
  }
  return ok;
}

export const foesOf = markFoes;

export interface CurvePlan {
  spot: Spot;
  major: boolean;
  /** Must every point lie on a road? null when it does not matter */
  onRoad: ((next: Coordinate) => boolean) | null;
  out: Segment[];
  /** Largest turn between the two ends */
  most?: number;
}

const speedIn = (turn: number) => Math.max(3, Math.min(9, Math.sqrt(2.2 / Math.max(turn, 0.01))));

/** A soft curve from the end of lane l to the start of lane o, or null */
export function curveTo(seg: Segment, segO: Segment, plan: CurvePlan, tools: NetTools): Segment | null {
  const last = seg.n - 1;
  const from = pointOf(seg, last);
  const before = pointOf(seg, Math.max(0, last - 2));
  const to = pointOf(segO, 0);
  const after = pointOf(segO, Math.min(2, segO.n - 1));
  const entry = heading(before, from);
  const shareF = heading(to, after);
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (turned(entry, shareF) > (plan.most ?? 2.5) || dist < 1.2 || turned(entry, heading(from, to)) > 1.5)
    return null;
  for (const share of [0.4, 0.55, 0.3]) {
    const point = resample(bezier(from, entry, to, shareF, share));
    const turn = Math.max(...bendOf(point));
    if (turn > 0.3 || (plan.onRoad && !point.every(plan.onRoad))) continue;
    const ok = fitting(point, plan.major, tools);
    if (!(ok & seg.ok & segO.ok)) continue;
    const segS = createSegment(point, {
      lane: false,
      turn,
      lim: speedIn(turn),
      spot: plan.spot,
      prev: seg,
      next: segO,
      foes: new Set(),
    });
    segS.ok = ok;
    segS.to = [segO];
    plan.spot.list.push(segS);
    seg.to.push(segS);
    plan.out.push(segS);
    return segS;
  }
  return null;
}
