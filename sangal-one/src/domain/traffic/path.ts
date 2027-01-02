// Entering the traffic, planning the path ahead and taking turns at crossings
import type { Point } from '../../shared/geometry';
import { isCarSeen } from './sight';
import { rectDistance } from './vehicle';
import { pointOnPath, type Segment } from './segment';
import { AHEAD, type Ai, type TrafficVehicle, type TrafficWorld } from './traffic-world';

export function releaseTraffic(vehicle: TrafficVehicle): void {
  if (!vehicle.ai) return;
  for (const s of vehicle.ai.hold) s.spot?.busy.splice(s.spot.busy.indexOf(vehicle), 1);
  vehicle.ai = null;
}

/** Adds segments until the path reaches AHEAD metres; straight on a little more often than turning. */
export function extendPath(
  vehicle: TrafficVehicle,
  world: Pick<TrafficWorld, 'random' | 'followLine'>,
): void {
  const ai = vehicle.ai;
  if (!ai) return;
  const p = ai.path;
  let l = -ai.s;
  for (const s of p) l += s.len;
  while (l < AHEAD) {
    const last = p.at(-1);
    const options = last?.to.filter((o) => o.ok & vehicle.type.bit) ?? [];
    if (!options.length) break;
    let next = options[Math.floor(world.random() * options.length)] as Segment;
    if (next.lim < 7 && world.random() < 0.4)
      next = options[Math.floor(world.random() * options.length)] as Segment;
    if (vehicle.line && options.length > 1) next = world.followLine(vehicle, options);
    p.push(next);
    l += next.len;
  }
}

/** May the vehicle drive into the curve s? Not while a foe holds the crossing, and only with room behind it */
export function mayCross(vehicle: TrafficVehicle, s: Segment, fleet: readonly TrafficVehicle[]): boolean {
  for (const o of (s.spot?.busy ?? []) as TrafficVehicle[])
    if (o !== vehicle && o.ai?.hold.some((h) => s.foes?.has(h))) return false;
  const next = s.next;
  if (!next) return true;
  for (let d = 1; d < vehicle.type.len + 3; d += 3) {
    const p = pointOnPath([next], Math.min(d, next.len));
    for (const o of fleet)
      if (o !== vehicle && Math.abs(o.v) < 0.6 && rectDistance(o, p.x, p.z) < 1.2) return false;
  }
  return true;
}

/** Offset to the left while passing: from `from` to `to`, at an angle from `at` on */
export function sideways(pos: number, from: number, to: number, at: number): number {
  const k = Math.max(0, pos - at) * 0.6;
  return to > from ? Math.min(to, from + k) : Math.max(to, from - k);
}

/** Point on the path including the offset */
export function onLine(ai: Ai, pos: number, from = ai.from, to = ai.to, at = ai.at): Point {
  const here = pointOnPath(ai.path, pos);
  const o = sideways(pos, from, to, at);
  if (!o) return here;
  let ahead = pointOnPath(ai.path, pos + 0.6);
  let dx = ahead.x - here.x;
  let dz = ahead.z - here.z;
  if (!dx && !dz) {
    ahead = pointOnPath(ai.path, pos - 0.6);
    dx = here.x - ahead.x;
    dz = here.z - ahead.z;
  }
  const l = Math.hypot(dx, dz) || 1;
  return { x: here.x + (dz / l) * o, z: here.z - (dx / l) * o };
}

/** Middle and direction of a vehicle whose axles are on the path at pos ± wb/2 */
export function poseOnLine(ai: Ai, front: number, back: number): { x: number; z: number; a: number } {
  const f = onLine(ai, front);
  const b = onLine(ai, back);
  return { x: (f.x + b.x) / 2, z: (f.z + b.z) / 2, a: Math.atan2(f.x - b.x, -(f.z - b.z)) };
}

function newAi(path: Segment[], s: number, cruise: number): Ai {
  return { path, s, stuck: 0, wait: 0, hold: [], from: 0, to: 0, at: 0, honk: 0, back: 0, rub: 0, cruise };
}

/** A lane and a place on it in the ring around the player, or null */
function findPlace(vehicle: TrafficVehicle, world: TrafficWorld, open: boolean, n: number) {
  const t = vehicle.type;
  const s = world.segs[Math.floor(world.random() * world.segs.length)];
  if (!s?.lane || !(s.ok & t.bit) || s.len < t.hl * 2 + 6) return null;
  const d = t.hl + 2 + world.random() * (s.len - t.hl * 2 - 4);
  const middle = pointOnPath([s], d);
  const l = Math.hypot(middle.x - world.player.x, middle.z - world.player.z);
  if (l < world.ring[0] || l > world.ring[1]) return null;
  const f = pointOnPath([s], d + t.wb / 2);
  const b = pointOnPath([s], d - t.wb / 2);
  const a = Math.atan2(f.x - b.x, -(f.z - b.z));
  const x = (f.x + b.x) / 2;
  const z = (f.z + b.z) / 2;
  if (
    world.fleet.some((o) => o !== vehicle && Math.hypot(o.x - x, o.z - z) < 9 + t.hl + o.type.hl) ||
    (!open && isCarSeen(world.isSeen, x, z, a, t.hl))
  )
    return null;
  // Buses only on a street that their line takes
  if (t.bit === 4 && !world.boardLine(vehicle, x, z, a, n > 18)) return null;
  return { s, d, x, z, a };
}

/**
 * Puts the vehicle at a free place near the player, out of sight; at the start and after a jump also in sight.
 * Without streets around, for example in the woods, nothing happens.
 */
export function enterTraffic(vehicle: TrafficVehicle, open: boolean, world: TrafficWorld): boolean {
  if (vehicle === world.player.ride || !world.segs.length) return false;
  for (let n = 0; n < 24; n++) {
    const place = findPlace(vehicle, world, open, n);
    if (!place) continue;
    if (vehicle.ai) releaseTraffic(vehicle);
    vehicle.ai = newAi([place.s], place.d, 0.85 + world.random() * 0.3);
    vehicle.v = Math.min(4, place.s.lim);
    vehicle.x = place.x;
    vehicle.z = place.z;
    vehicle.a = place.a;
    vehicle.left = 0;
    extendPath(vehicle, world);
    return true;
  }
  return false;
}
