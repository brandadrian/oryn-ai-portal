// Joins the street net outside to the lanes of the old town, and removes dead ends
import { curveTo } from './district-curves';
import type { DistrictLane } from './district-lanes';
import type { NetNode, NetWorld } from './district-net';
import { FITS } from './vehicle';
import { pointOf, type Coordinate, type Segment } from './segment';

const newSpot = () => ({ busy: [], list: [] });

const RIM_REACH_M = 16;

const isNear = (from: Coordinate, to: Coordinate) =>
  Math.hypot(from[0] - to[0], from[1] - to[1]) < RIM_REACH_M;

interface Joining {
  find: (node: NetNode) => NetNode;
  out: Segment[];
  world: NetWorld;
}

const planFor = (lane: DistrictLane, out: Segment[]) => ({
  spot: newSpot(),
  major: lane.c.major,
  onRoad: null,
  out,
  most: 1,
});

/** From the end of an old-town lane into the first segment of a lane outside */
function joinInto(
  seg: Segment,
  lane: DistrictLane,
  first: Segment,
  { find, out, world }: Joining,
): Segment | null {
  const end = pointOf(seg, seg.n - 1);
  if (!find(lane.from).core || !world.isAtOldTownRim(...end) || !isNear(end, pointOf(first, 0))) return null;
  return curveTo(seg, first, planFor(lane, out), world);
}

/** From the last segment of a lane outside into the start of an old-town lane */
function joinOut(seg: Segment, lane: DistrictLane, last: Segment, { find, out, world }: Joining): void {
  const start = pointOf(seg, 0);
  if (find(lane.to).core && world.isAtOldTownRim(...start) && isNear(start, pointOf(last, last.n - 1)))
    curveTo(last, seg, planFor(lane, out), world);
}

/** Curves from lanes of the old town into lanes outside and back; returns the ones into this net */
export function joinOldTown(
  lanes: readonly DistrictLane[],
  find: (node: NetNode) => NetNode,
  out: Segment[],
  world: NetWorld,
): [Segment, Segment][] {
  const found: [Segment, Segment][] = [];
  const joining = { find, out, world };
  for (const lane of lanes)
    for (const seg of world.coreSegs) {
      const { first, last } = lane;
      if (!seg.lane || !first || !last) continue;
      const curve = joinInto(seg, lane, first, joining);
      if (curve) {
        seg.to.pop();
        found.push([seg, curve]);
      }
      joinOut(seg, lane, last, joining);
    }
  return found;
}

/** Takes away each kind of vehicle from segments that lead nowhere, one round per step */
export function* pruneAll(out: readonly Segment[]): Generator<undefined> {
  for (const bit of [FITS.car, FITS.van, FITS.bus])
    for (let again = true; again;) {
      again = false;
      for (const seg of out)
        if (seg.ok & bit && !seg.exit && !seg.to.some((next) => next.ok & bit)) {
          seg.ok &= ~bit;
          again = true;
        }
      yield;
    }
}
