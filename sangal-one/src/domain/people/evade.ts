import { makeReacting, type Bystander, type ReactingBystander, type VehicleBody } from './bystander';
import type { Random } from '../../shared/random';

/** What the rules ask the surroundings. */
export interface EvadeWorld {
  vehicles: readonly VehicleBody[];
  /** Free room at a place, in metres. Below 0.3 nobody can stand there. */
  clearanceAt: (x: number, z: number) => number;
  /** Distance from a point to the outline of a vehicle, negative inside. */
  distanceToVehicle: (vehicle: VehicleBody, x: number, z: number) => number;
  random: Random;
  /** A scared person may shout something. */
  speak: (person: Bystander) => void;
}

interface Spot {
  x: number;
  z: number;
}

const HOP_GRAVITY = 11;
const NEAR_SQUARED = 1100;
const SCARE_SECONDS = 1;
const SHOUT_CHANCE = 0.16;
const WAIT_BEFORE_TURNING = 5;

function fall(person: ReactingBystander, seconds: number): void {
  person.scare = Math.max(0, person.scare - seconds);
  if (!person.hop && !person.vy) return;
  person.hop += person.vy * seconds;
  person.vy -= HOP_GRAVITY * seconds;
  if (person.hop <= 0) person.hop = person.vy = 0;
}

interface Verdict {
  held: boolean;
  wait: boolean;
}

/** Where a spot is in relation to a vehicle: `ahead` along its way, `across` to the side, both in metres. */
interface Approach {
  ahead: number;
  across: number;
  speed: number;
  moving: boolean;
}

function approachOf(vehicle: VehicleBody, spot: Spot): Approach {
  const dx = spot.x - vehicle.x;
  const dz = spot.z - vehicle.z;
  const sin = Math.sin(vehicle.a);
  const cos = Math.cos(vehicle.a);
  const reversing = vehicle.v < 0;
  const ahead = dx * sin - dz * cos;
  return {
    ahead: reversing ? -ahead : ahead,
    across: dx * cos + dz * sin,
    speed: reversing ? -vehicle.v : vehicle.v,
    moving: Math.abs(vehicle.v) > 0.5,
  };
}

/** How fast to get out of the way: quickly when the vehicle is near and fast. */
function evadeRate(approach: Approach, missing: number, hl: number): number {
  const { moving, ahead, speed } = approach;
  const wanted = moving ? missing / Math.max(0.15, ((ahead - hl) / speed) * 0.6) : 1.6;
  return Math.min(6.5, Math.max(1.5, wanted));
}

/** Moves `spot` out of the way of one vehicle if it is too close and tells whether the person is held up. */
function giveWay(
  person: ReactingBystander,
  spot: Spot,
  vehicle: VehicleBody,
  moment: { walking: Spot; seconds: number },
  world: EvadeWorld,
): Verdict | null {
  const dx = spot.x - vehicle.x;
  const dz = spot.z - vehicle.z;
  if (dx * dx + dz * dz > NEAR_SQUARED) return null;
  const { hl, hw } = vehicle.type;
  const sin = Math.sin(vehicle.a);
  const cos = Math.cos(vehicle.a);
  const approach = approachOf(vehicle, spot);
  const { ahead, across, speed, moving } = approach;
  const reach = moving ? 1.2 + speed * 1.5 : 1.5;
  if (ahead < -hl - 0.4 || ahead > hl + reach) return null;
  const need = hw + (moving ? 0.8 : 0.42) + (person.scare > 0 ? 0.8 : 0);
  const width = Math.abs(across);
  const side = across < 0 ? -1 : 1;
  const { walking, seconds } = moment;
  const verdict = {
    held: width < need + 0.45,
    wait: width >= hw && width < need + 0.5 && -(walking.x * cos + walking.z * sin) * side > 0.3,
  };
  if (width >= need) return verdict;
  moveAside(person, spot, vehicle, { approach, need, side, seconds }, world);
  return verdict;
}

interface Aside {
  approach: Approach;
  need: number;
  side: number;
  seconds: number;
}

/** Steps to the free side, if need be across the front of the vehicle, and may get a fright. */
function moveAside(
  person: ReactingBystander,
  spot: Spot,
  vehicle: VehicleBody,
  aside: Aside,
  world: EvadeWorld,
): void {
  const { approach, need, seconds } = aside;
  const width = Math.abs(approach.across);
  const sin = Math.sin(vehicle.a);
  const cos = Math.cos(vehicle.a);
  let { side } = aside;
  let missing = need - width;
  const { clearanceAt } = world;
  if (
    clearanceAt(spot.x + cos * side * missing, spot.z + sin * side * missing) < 0.3 &&
    clearanceAt(spot.x - cos * side * (need + width), spot.z - sin * side * (need + width)) > 0.3
  ) {
    side = -side;
    missing = need + width;
  }
  const rate = evadeRate(approach, missing, vehicle.type.hl);
  const step = Math.min(missing, rate * seconds);
  spot.x += cos * side * step;
  spot.z += sin * side * step;
  if (rate > 3.6 && !person.hop && person.scare <= 0 && approach.moving) {
    person.vy = 2.6;
    person.scare = SCARE_SECONDS;
    person.face = Math.atan2(vehicle.x - spot.x, vehicle.z - spot.z);
    if (world.random() < SHOUT_CHANCE) world.speak(person);
  }
}

function isInsideVehicle(spot: Spot, world: EvadeWorld): boolean {
  return world.vehicles.some(
    (vehicle) =>
      Math.abs(vehicle.x - spot.x) < 7 &&
      Math.abs(vehicle.z - spot.z) < 7 &&
      world.distanceToVehicle(vehicle, spot.x, spot.z) < -0.02,
  );
}

/** Without a vehicle in the way the detour shrinks again, slowly. */
function returnToPath(person: ReactingBystander, px: number, pz: number, seconds: number, world: EvadeWorld) {
  const length = Math.hypot(person.ox, person.oz);
  if (!length) return;
  let shrink = Math.max(0, 1 - (seconds * 1.3) / length);
  const x = px + person.ox * shrink;
  const z = pz + person.oz * shrink;
  if (length < 0.02) shrink = 0;
  const blocked = world.vehicles.some(
    (vehicle) =>
      Math.abs(vehicle.x - x) < 8 &&
      Math.abs(vehicle.z - z) < 8 &&
      world.distanceToVehicle(vehicle, x, z) < 0.4,
  );
  if (blocked) return;
  person.ox *= shrink;
  person.oz *= shrink;
}

/**
 * Makes room for vehicles: `person` gets a detour (ox, oz) from its usual place (px, pz).
 * `walking` is the direction of walking. Waiting for a long time turns the person around.
 */
export function evade(person: Bystander, at: Spot, walking: Spot, seconds: number, world: EvadeWorld): void {
  makeReacting(person);
  fall(person, seconds);
  const spot = { x: at.x + person.ox, z: at.z + person.oz };
  let held = false;
  let wait = false;
  for (const vehicle of world.vehicles) {
    const verdict = giveWay(person, spot, vehicle, { walking, seconds }, world);
    held ||= verdict?.held ?? false;
    wait ||= verdict?.wait ?? false;
  }
  person.ox = spot.x - at.x;
  person.oz = spot.z - at.z;
  person.inside = isInsideVehicle(spot, world);
  if (wait) {
    person.still += seconds;
    person.lag += seconds * 1000;
    if (person.still > WAIT_BEFORE_TURNING) {
      person.still = 0;
      person.turn = true;
    }
  } else person.still = Math.max(0, person.still - seconds);
  person.waits = wait;
  if (!held) returnToPath(person, at.x, at.z, seconds, world);
}
