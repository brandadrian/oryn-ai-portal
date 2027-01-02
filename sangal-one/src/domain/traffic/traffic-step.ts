// One time step of all vehicles in traffic around the player
import { driveTraffic } from './drive-traffic';
import { enterTraffic } from './path';
import { isCarSeen } from './sight';
import type { TrafficVehicle, TrafficWorld } from './traffic-world';

export interface TrafficState {
  /** Place of the player at the last step, to notice jumps */
  lastSpot: [number, number];
}

/** Left vehicles stay; when several stand far away, the oldest one drives on */
function reuseParked(world: TrafficWorld): void {
  const { player, fleet } = world;
  const ownCar = world.ownCar();
  let parked = 0;
  let oldest: TrafficVehicle | null = null;
  for (const ve of fleet)
    if (!ve.ai && ve !== player.ride && ve !== ownCar && ve.left && !ve.front) {
      parked++;
      if (
        Math.hypot(ve.x - player.x, ve.z - player.z) > 120 &&
        (!oldest || ve.left < oldest.left) &&
        !isCarSeen(world.isSeen, ve.x, ve.z, ve.a, ve.type.hl)
      )
        oldest = ve;
    }
  if (parked > 4 && oldest) enterTraffic(oldest, false, world);
}

export function trafficStep(dt: number, world: TrafficWorld, state: TrafficState): void {
  const { player, fleet } = world;
  const ownCar = world.ownCar();
  const isJump = Math.hypot(player.x - state.lastSpot[0], player.z - state.lastSpot[1]) > 45;
  state.lastSpot[0] = player.x;
  state.lastSpot[1] = player.z;
  reuseParked(world);
  for (const ve of fleet) {
    if (ve === player.ride || ve === ownCar || ve.left) continue;
    if (!ve.ai) {
      if (isJump || world.random() < dt * 2) enterTraffic(ve, isJump, world);
      continue;
    }
    const l = Math.hypot(ve.x - player.x, ve.z - player.z);
    const isGone = (l > 170 && !isCarSeen(world.isSeen, ve.x, ve.z, ve.a, ve.type.hl)) || l > 300;
    if (isGone && enterTraffic(ve, isJump, world)) continue;
    driveTraffic(ve, dt, world);
  }
  for (const ve of fleet) if (!ve.ai && ve !== player.ride) ve.v = 0;
}
