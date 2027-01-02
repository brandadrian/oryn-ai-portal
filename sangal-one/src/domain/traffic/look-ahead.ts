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

function vehicleAt(scan: Scan, x: number, z: number, d: number): TrafficVehicle | null {
  const { vehicle: ve, world, near } = scan;
  const { hl, hw } = ve.type;
  for (const e of world.fleet) {
    if (e === ve) continue;
    const far = e === world.player.ride && e.v > 1 ? e.v * 0.6 : 0;
    const ex = e.x - x;
    const ez = e.z - z;
    if (ex * ex + ez * ez > 120) continue;
    const side = hw + near + (e.ai && Math.abs(e.v) > 0.3 ? 0.22 : 0.3);
    if (
      rectDistance(e, x, z) < side ||
      (far && rectDistance(e, x - Math.sin(e.a) * far, z + Math.cos(e.a) * far) < side)
    ) {
      // In a queue nobody waits for the other: who is already behind my axle does not count
      if (d < hl && (e.x - ve.x) * Math.sin(ve.a) - (e.z - ve.z) * Math.cos(ve.a) < 0) continue;
      return e;
    }
  }
  return null;
}

function obstacleAt(scan: Scan, x: number, z: number, d: number, isPassing: boolean): Obstacle {
  const { vehicle: ve, world, near } = scan;
  const hw = ve.type.hw;
  if (world.railAhead(ve, x, z)) return 'rail';
  if (isPassing && world.gapAt(x, z) < hw + 0.1) return 'wall';
  const other = vehicleAt(scan, x, z, d);
  if (other) return other;
  if (!world.player.drive && Math.hypot(world.player.x - x, world.player.z - z) < hw + near + 0.6)
    return 'player';
  for (const p of world.nearPeople())
    if (
      Math.abs(p.group.position.x - x) < 2.2 &&
      Math.hypot(p.group.position.x - x, p.group.position.z - z) < hw + 0.5
    )
      return p;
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
  for (let d = hl * 0.55; d < hl + reach; d += 1) {
    const p = onLine(ai, ai.s + d, from, to, at);
    const hit = obstacleAt(scan, p.x, p.z, d, !!(from || to));
    if (hit) return { free: Math.max(0, d - hl), hit };
  }
  return { free: reach, hit: null };
}
