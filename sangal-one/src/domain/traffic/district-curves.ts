// Outside the old town: how sharp a line bends, which vehicles fit and soft curves across crossings
import { FITS, type VehicleType } from './vehicle';
import {
  bezier,
  createSegment,
  heading,
  markFoes,
  resample,
  turned,
  type Coordinate,
  type Segment,
  type Spot,
} from './segment';

export interface NetTools {
  gapAt: (x: number, z: number) => number;
  lineGap: (a: number, b: number, c: number, d: number, x: number, z: number) => number;
  /** Small car, van and bus, in this order */
  types: readonly Pick<VehicleType, 'bit' | 'hw' | 'wb'>[];
}

/** Change of direction per metre at every point, over two points on each side */
export function bendOf(p: readonly Coordinate[]): Float32Array {
  const out = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) {
    const a = Math.max(0, i - 2);
    const b = Math.min(p.length - 1, i + 2);
    if (i - a < 1 || b - i < 1) continue;
    const pa = p[a] ?? [0, 0];
    const pb = p[b] ?? [0, 0];
    const here = p[i] ?? [0, 0];
    out[i] =
      turned(heading(pa, here), heading(here, pb)) / (Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) / 2 || 1);
  }
  return out;
}

/** Which vehicles fit through? Long vehicles swing out in bends, buses only on major roads and soft bends */
export function fitting(p: readonly Coordinate[], major: boolean, tools: NetTools, deck = false): number {
  const gap = p.map((q) => (deck ? 3 : tools.gapAt(q[0], q[1])));
  const bend = bendOf(p);
  let ok = 0;
  for (const t of tools.types) {
    const isBus = t.bit === FITS.bus;
    const fits = (g: number, i: number) => {
      const b = bend[i] ?? 0;
      return g > t.hw + 0.06 + Math.min(0.5, (b * t.wb * t.wb) / 8) && (!isBus || b < 0.2);
    };
    if ((!isBus || major) && gap.every(fits)) ok |= t.bit;
  }
  return ok;
}

export const foesOf = markFoes;

export interface CurvePlan {
  spot: Spot;
  major: boolean;
  /** Must every point lie on a road? null when it does not matter */
  onRoad: ((q: Coordinate) => boolean) | null;
  out: Segment[];
  /** Largest turn between the two ends */
  most?: number;
}

const speedIn = (turn: number) => Math.max(3, Math.min(9, Math.sqrt(2.2 / Math.max(turn, 0.01))));

/** A soft curve from the end of lane l to the start of lane o, or null */
export function curveTo(l: Segment, o: Segment, plan: CurvePlan, tools: NetTools): Segment | null {
  const n = l.n - 1;
  const from: Coordinate = [l.x[n] ?? 0, l.z[n] ?? 0];
  const before: Coordinate = [l.x[Math.max(0, n - 2)] ?? 0, l.z[Math.max(0, n - 2)] ?? 0];
  const to: Coordinate = [o.x[0] ?? 0, o.z[0] ?? 0];
  const after: Coordinate = [o.x[Math.min(2, o.n - 1)] ?? 0, o.z[Math.min(2, o.n - 1)] ?? 0];
  const e = heading(before, from);
  const f = heading(to, after);
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (turned(e, f) > (plan.most ?? 2.5) || d < 1.2 || turned(e, heading(from, to)) > 1.5) return null;
  for (const share of [0.4, 0.55, 0.3]) {
    const p = resample(bezier(from, e, to, f, share));
    const turn = Math.max(...bendOf(p));
    if (turn > 0.3 || (plan.onRoad && !p.every(plan.onRoad))) continue;
    const ok = fitting(p, plan.major, tools);
    if (!(ok & l.ok & o.ok)) continue;
    const s = createSegment(p, {
      lane: false,
      turn,
      lim: speedIn(turn),
      spot: plan.spot,
      prev: l,
      next: o,
      foes: new Set(),
    });
    s.ok = ok;
    s.to = [o];
    plan.spot.list.push(s);
    l.to.push(s);
    plan.out.push(s);
    return s;
  }
  return null;
}
