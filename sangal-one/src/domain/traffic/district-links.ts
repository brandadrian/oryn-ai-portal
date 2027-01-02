// Joins the street net outside to the lanes of the old town, and removes dead ends
import { curveTo } from './district-curves';
import type { DistrictLane } from './district-lanes';
import type { NetNode, NetWorld } from './district-net';
import { FITS } from './vehicle';
import type { Segment } from './segment';

const newSpot = () => ({ busy: [], list: [] });

/** Curves from lanes of the old town into lanes outside and back; returns the ones into this net */
export function joinOldTown(
  lanes: readonly DistrictLane[],
  find: (n: NetNode) => NetNode,
  out: Segment[],
  world: NetWorld,
): [Segment, Segment][] {
  const found: [Segment, Segment][] = [];
  for (const l of lanes)
    for (const s of world.coreSegs) {
      if (!s.lane || !l.first || !l.last) continue;
      const m = s.n - 1;
      const first = l.first;
      if (
        find(l.from).core &&
        world.isAtOldTownRim(s.x[m] ?? 0, s.z[m] ?? 0) &&
        Math.hypot((s.x[m] ?? 0) - (first.x[0] ?? 0), (s.z[m] ?? 0) - (first.z[0] ?? 0)) < 16
      ) {
        const c = curveTo(s, first, { spot: newSpot(), major: l.c.major, onRoad: null, out, most: 1 }, world);
        if (c) {
          s.to.pop();
          found.push([s, c]);
        }
      }
      const last = l.last;
      const n = last.n - 1;
      if (
        find(l.to).core &&
        world.isAtOldTownRim(s.x[0] ?? 0, s.z[0] ?? 0) &&
        Math.hypot((s.x[0] ?? 0) - (last.x[n] ?? 0), (s.z[0] ?? 0) - (last.z[n] ?? 0)) < 16
      )
        curveTo(last, s, { spot: newSpot(), major: l.c.major, onRoad: null, out, most: 1 }, world);
    }
  return found;
}

/** Takes away each kind of vehicle from segments that lead nowhere, one round per step */
export function* pruneAll(out: readonly Segment[]): Generator<undefined> {
  for (const bit of [FITS.car, FITS.van, FITS.bus])
    for (let again = true; again;) {
      again = false;
      for (const s of out)
        if (s.ok & bit && !s.exit && !s.to.some((o) => o.ok & bit)) {
          s.ok &= ~bit;
          again = true;
        }
      yield;
    }
}
