// What a driver sees on the path ahead: rails, walls, vehicles, the player and passers-by
import { onLine, sideways } from './path';
import { rectDistance } from './vehicle';
import type { TrafficVehicle, TrafficWorld } from './traffic-world';

/** What stopped the look ahead */
export type Obstacle = 'rail' | 'wall' | 'player' | TrafficVehicle | { group: unknown } | null;

export interface Ahead {
  /** Free metres in front of the vehicle */
  free: number;
  hit: Obstacle;
}

interface Scan {
  vehicle: TrafficVehicle;
  world: TrafficWorld;
  near: number;
}

/** Is the other vehicle within reach of a point? The ridden car counts a bit ahead of itself */
function touches(scan: Scan, car: TrafficVehicle, x: number, z: number): boolean {
  const { world, near } = scan;
  const ahead = car === world.player.ride && car.v > 1 ? car.v * 0.6 : 0;
  const reach = scan.vehicle.type.hw + near + (car.ai && Math.abs(car.v) > 0.3 ? 0.22 : 0.3);
  return (
    rectDistance(car, x, z) < reach ||
    (!!ahead && rectDistance(car, x - Math.sin(car.a) * ahead, z + Math.cos(car.a) * ahead) < reach)
  );
}

function vehicleAt(scan: Scan, x: number, z: number, dist: number): TrafficVehicle | null {
  const { vehicle, world } = scan;
  for (const car of world.fleet) {
    if (car === vehicle || (car.x - x) ** 2 + (car.z - z) ** 2 > 120 || !touches(scan, car, x, z)) continue;
    // In a queue nobody waits for the other: who is already behind my axle does not count
    const isBehind =
      (car.x - vehicle.x) * Math.sin(vehicle.a) - (car.z - vehicle.z) * Math.cos(vehicle.a) < 0;
    if (dist < vehicle.type.hl && isBehind) continue;
    return car;
  }
  return null;
}

function obstacleAt(scan: Scan, x: number, z: number, dist: number, isPassing: boolean): Obstacle {
  const { vehicle: ve, world, near } = scan;
  const hw = ve.type.hw;
  if (world.railAhead(ve, x, z)) return 'rail';
  if (isPassing && world.gapAt(x, z) < hw + 0.1) return 'wall';
  const other = vehicleAt(scan, x, z, dist);
  if (other) return other;
  if (!world.player.drive && Math.hypot(world.player.x - x, world.player.z - z) < hw + near + 0.6)
    return 'player';
  for (const point of world.nearPeople())
    if (
      Math.abs(point.group.position.x - x) < 2.2 &&
      Math.hypot(point.group.position.x - x, point.group.position.z - z) < hw + 0.5
    )
      return point;
  return null;
}

/** Free metres ahead, up to `reach`. With `goal` it looks along a new offset, as for passing. */
export function lookAhead(vehicle: TrafficVehicle, reach: number, world: TrafficWorld, goal?: number): Ahead {
  const ai = vehicle.ai;
  if (!ai) return { free: reach, hit: null };
  const { hl } = vehicle.type;
  let from = ai.from;
  let to = ai.to;
  let at = ai.at;
  if (goal !== undefined) {
    from = sideways(ai.s, from, to, at);
    to = goal;
    at = ai.s + hl - 0.3;
  }
  const scan = { vehicle, world, near: goal === undefined ? 0 : 0.2 };
  for (let dist = hl * 0.55; dist < hl + reach; dist += 1) {
    const point = onLine(ai, ai.s + dist, from, to, at);
    const hit = obstacleAt(scan, point.x, point.z, dist, !!(from || to));
    if (hit) return { free: Math.max(0, dist - hl), hit };
  }
  return { free: reach, hit: null };
}
