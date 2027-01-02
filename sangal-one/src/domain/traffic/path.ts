// Entering the traffic, planning the path ahead and taking turns at crossings
import type { Point } from '../../shared/geometry';
import { isCarSeen } from './sight';
import { rectDistance } from './vehicle';
import { pointOnPath, type Segment } from './segment';
import { AHEAD, type Ai, type TrafficVehicle, type TrafficWorld } from './traffic-world';

export function releaseTraffic(vehicle: TrafficVehicle): void {
  if (!vehicle.ai) return;
  for (const seg of vehicle.ai.hold) seg.spot?.busy.splice(seg.spot.busy.indexOf(vehicle), 1);
  vehicle.ai = null;
}

type PathWorld = Pick<TrafficWorld, 'random' | 'followLine'>;

/** Adds segments until the path reaches AHEAD metres; straight on a little more often than turning. */
export function extendPath(vehicle: TrafficVehicle, world: PathWorld): void {
  const ai = vehicle.ai;
  if (!ai) return;
  const path = ai.path;
  let length = -ai.s;
  for (const seg of path) length += seg.len;
  while (length < AHEAD) {
    const options = path.at(-1)?.to.filter((seg) => seg.ok & vehicle.type.bit) ?? [];
    const next = chooseNext(vehicle, options, world);
    if (!next) break;
    path.push(next);
    length += next.len;
  }
}

function chooseNext(
  vehicle: TrafficVehicle,
  options: Segment[],
  world: PathWorld,
): Segment | null | undefined {
  if (!options.length) return undefined;
  const pick = () => options[Math.floor(world.random() * options.length)];
  let next = pick();
  if (!next) return undefined;
  // Slow curves are taken less often
  if (next.lim < 7 && world.random() < 0.4) next = pick() ?? next;
  return vehicle.line && options.length > 1 ? world.followLine(vehicle, options) : next;
}

/** May the vehicle drive into the curve s? Not while a foe holds the crossing, and only with room behind it */
export function mayCross(vehicle: TrafficVehicle, seg: Segment, fleet: readonly TrafficVehicle[]): boolean {
  const holders = (seg.spot?.busy ?? []) as TrafficVehicle[];
  if (holders.some((car) => car !== vehicle && car.ai?.hold.some((held) => seg.foes?.has(held))))
    return false;
  return !seg.next || isRoomAfter(vehicle, seg.next, fleet);
}

/** No standing vehicle on the first metres after the curve */
function isRoomAfter(vehicle: TrafficVehicle, next: Segment, fleet: readonly TrafficVehicle[]): boolean {
  for (let dist = 1; dist < vehicle.type.len + 3; dist += 3) {
    const point = pointOnPath([next], Math.min(dist, next.len));
    const isStanding = (car: TrafficVehicle) =>
      car !== vehicle && Math.abs(car.v) < 0.6 && rectDistance(car, point.x, point.z) < 1.2;
    if (fleet.some(isStanding)) return false;
  }
  return true;
}

/** Offset to the left while passing: from `from` to `to`, at an angle from `at` on */
export function sideways(pos: number, from: number, to: number, at: number): number {
  const step = Math.max(0, pos - at) * 0.6;
  return to > from ? Math.min(to, from + step) : Math.max(to, from - step);
}

/** Point on the path including the offset */
export function onLine(ai: Ai, pos: number, from = ai.from, to = ai.to, at = ai.at): Point {
  const here = pointOnPath(ai.path, pos);
  const obj = sideways(pos, from, to, at);
  if (!obj) return here;
  let ahead = pointOnPath(ai.path, pos + 0.6);
  let dx = ahead.x - here.x;
  let dz = ahead.z - here.z;
  if (!dx && !dz) {
    ahead = pointOnPath(ai.path, pos - 0.6);
    dx = here.x - ahead.x;
    dz = here.z - ahead.z;
  }
  const len = Math.hypot(dx, dz) || 1;
  return { x: here.x + (dz / len) * obj, z: here.z - (dx / len) * obj };
}

/** Middle and direction of a vehicle whose axles are on the path at pos ± wb/2 */
export function poseOnLine(ai: Ai, front: number, back: number): { x: number; z: number; a: number } {
  const share = onLine(ai, front);
  const other = onLine(ai, back);
  return {
    x: (share.x + other.x) / 2,
    z: (share.z + other.z) / 2,
    a: Math.atan2(share.x - other.x, -(share.z - other.z)),
  };
}

function newAi(path: Segment[], side: number, cruise: number): Ai {
  return {
    path,
    s: side,
    stuck: 0,
    wait: 0,
    hold: [],
    from: 0,
    to: 0,
    at: 0,
    honk: 0,
    back: 0,
    rub: 0,
    cruise,
  };
}

/** A lane and a place on it in the ring around the player, or null */
function findPlace(vehicle: TrafficVehicle, world: TrafficWorld, open: boolean, count: number) {
  const along = vehicle.type;
  const seg = world.segs[Math.floor(world.random() * world.segs.length)];
  if (!seg?.lane || !(seg.ok & along.bit) || seg.len < along.hl * 2 + 6) return null;
  const dist = along.hl + 2 + world.random() * (seg.len - along.hl * 2 - 4);
  const middle = pointOnPath([seg], dist);
  const lenL = Math.hypot(middle.x - world.player.x, middle.z - world.player.z);
  if (lenL < world.ring[0] || lenL > world.ring[1]) return null;
  const share = pointOnPath([seg], dist + along.wb / 2);
  const other = pointOnPath([seg], dist - along.wb / 2);
  const angle = Math.atan2(share.x - other.x, -(share.z - other.z));
  const x = (share.x + other.x) / 2;
  const z = (share.z + other.z) / 2;
  if (
    world.fleet.some(
      (car) => car !== vehicle && Math.hypot(car.x - x, car.z - z) < 9 + along.hl + car.type.hl,
    ) ||
    (!open && isCarSeen(world.isSeen, x, z, angle, along.hl))
  )
    return null;
  // Buses only on a street that their line takes
  if (along.bit === 4 && !world.boardLine(vehicle, x, z, angle, count > 18)) return null;
  return { s: seg, d: dist, x, z, a: angle };
}

/**
 * Puts the vehicle at a free place near the player, out of sight; at the start and after a jump also in sight.
 * Without streets around, for example in the woods, nothing happens.
 */
export function enterTraffic(vehicle: TrafficVehicle, open: boolean, world: TrafficWorld): boolean {
  if (vehicle === world.player.ride || !world.segs.length) return false;
  for (let count = 0; count < 24; count++) {
    const place = findPlace(vehicle, world, open, count);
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

/** What a chosen place must fulfil. The lowest value wins, `keep` is called for the winner */
export interface PlaceWish {
  /** Farthest from the player in metres */
  reach: number;
  score: (x: number, z: number, heading: number) => { value: number; keep: () => void } | null;
  /** Before the path ahead is planned, for example to set the line */
  onPlace: () => void;
}

/** A place in the middle of a lane, hidden and free */
function lanePlace(vehicle: TrafficVehicle, world: TrafficWorld, seg: Segment, reach: number) {
  const along = vehicle.type;
  if (!seg.lane || !(seg.ok & along.bit) || seg.len < along.hl * 2 + 6) return null;
  const dist = seg.len / 2;
  const share = pointOnPath([seg], dist + along.wb / 2);
  const other = pointOnPath([seg], dist - along.wb / 2);
  const x = (share.x + other.x) / 2;
  const z = (share.z + other.z) / 2;
  const away = Math.hypot(x - world.player.x, z - world.player.z);
  if (away < world.ring[0] || away > reach) return null;
  const heading = Math.atan2(share.x - other.x, -(share.z - other.z));
  const isTaken = world.fleet.some(
    (car) => car !== vehicle && Math.hypot(car.x - x, car.z - z) < 9 + along.hl + car.type.hl,
  );
  return isTaken || isCarSeen(world.isSeen, x, z, heading, along.hl)
    ? null
    : { s: seg, d: dist, x, z, a: heading };
}

/** Puts a vehicle on the best lane for a wish; false if there is none */
export function placeOnLane(vehicle: TrafficVehicle, world: TrafficWorld, wish: PlaceWish): boolean {
  let best: { place: NonNullable<ReturnType<typeof lanePlace>>; value: number; keep: () => void } | null =
    null;
  for (const seg of world.segs) {
    const place = lanePlace(vehicle, world, seg, wish.reach);
    const score = place && wish.score(place.x, place.z, place.a);
    if (place && score && (!best || score.value < best.value)) best = { place, ...score };
  }
  if (!best) return false;
  const { place } = best;
  best.keep();
  releaseTraffic(vehicle);
  vehicle.ai = newAi([place.s], place.d, 1);
  vehicle.v = Math.min(4, place.s.lim);
  Object.assign(vehicle, { x: place.x, z: place.z, a: place.a, left: 0 });
  wish.onPlace();
  extendPath(vehicle, world);
  return true;
}
