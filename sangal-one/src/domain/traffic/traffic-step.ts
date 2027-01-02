// One time step of all vehicles in traffic around the player
import { driveTraffic } from './drive-traffic';
import { enterTraffic } from './path';
import { isCarSeen } from './sight';
import type { TrafficVehicle, TrafficWorld } from './traffic-world';

export interface TrafficState {
  /** Place of the player at the last step, to notice jumps */
  lastSpot: [number, number];
}

/** A parked vehicle that may drive on: not ridden, not the own car and not part of a longer vehicle */
const isParked = (vehicle: TrafficVehicle, world: TrafficWorld) =>
  !vehicle.ai &&
  vehicle !== world.player.ride &&
  vehicle !== world.ownCar() &&
  !!vehicle.left &&
  !vehicle.front;

const isHidden = (vehicle: TrafficVehicle, world: TrafficWorld) =>
  !isCarSeen(world.isSeen, vehicle.x, vehicle.z, vehicle.a, vehicle.type.hl);

/** Left vehicles stay; when several stand far away, the oldest one drives on */
function reuseParked(world: TrafficWorld): void {
  const { player } = world;
  const parked = world.fleet.filter((vehicle) => isParked(vehicle, world));
  let oldest: TrafficVehicle | null = null;
  for (const vehicle of parked) {
    const isFar = Math.hypot(vehicle.x - player.x, vehicle.z - player.z) > 120;
    if (isFar && (!oldest || vehicle.left < oldest.left) && isHidden(vehicle, world)) oldest = vehicle;
  }
  if (parked.length > 4 && oldest) enterTraffic(oldest, false, world);
}

/** One vehicle: waiting ones enter traffic now and then, far ones come back near the player, others drive */
function stepVehicle(vehicle: TrafficVehicle, dt: number, world: TrafficWorld, isJump: boolean): void {
  const { player } = world;
  if (!vehicle.ai) {
    if (isJump || world.random() < dt * 2) enterTraffic(vehicle, isJump, world);
    return;
  }
  const distance = Math.hypot(vehicle.x - player.x, vehicle.z - player.z);
  const isGone = (distance > 170 && isHidden(vehicle, world)) || distance > 300;
  if (isGone && enterTraffic(vehicle, isJump, world)) return;
  driveTraffic(vehicle, dt, world);
}

export function trafficStep(dt: number, world: TrafficWorld, state: TrafficState): void {
  const { player, fleet } = world;
  const ownCar = world.ownCar();
  const isJump = Math.hypot(player.x - state.lastSpot[0], player.z - state.lastSpot[1]) > 45;
  state.lastSpot[0] = player.x;
  state.lastSpot[1] = player.z;
  reuseParked(world);
  for (const vehicle of fleet)
    if (vehicle !== player.ride && vehicle !== ownCar && !vehicle.left)
      stepVehicle(vehicle, dt, world, isJump);
  for (const vehicle of fleet) if (!vehicle.ai && vehicle !== player.ride) vehicle.v = 0;
}
