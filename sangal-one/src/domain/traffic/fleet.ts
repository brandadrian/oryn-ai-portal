// All vehicles near the player: who touches whom, where a vehicle fits and which one is next to the player
import type { Point } from '../../shared/geometry';
import { beyond, rectDistance, rectsMeet, type Placed, type VehicleType } from './vehicle';

/** A vehicle of the fleet. Fields beyond these belong to buses, trains and scooters. */
export interface Vehicle {
  type: VehicleType;
  x: number;
  z: number;
  a: number;
  v: number;
  /** Height of the ground below, set when the vehicle is placed */
  y?: number;
  /** The front part, for the back parts of articulated buses and for scooters */
  front?: Vehicle;
  /** Time when the player left it, 0 while nobody left it */
  left: number;
  ai: unknown;
}

export type Area = readonly [west: number, east: number, north: number, south: number];

/** The first vehicle that the rectangle of `me` at (x, z, a) would touch. */
export function meetsVehicle(
  fleet: readonly Vehicle[],
  me: Vehicle,
  pose: { x: number; z: number; a: number },
  pad = 0,
): Vehicle | null {
  for (const other of fleet)
    if (
      other !== me &&
      other.front !== me &&
      !(Math.abs((other.y ?? NaN) - (me.y ?? NaN)) > 2.5) &&
      rectsMeet({ ...pose, hl: me.type.hl, hw: me.type.hw }, other, pad)
    )
      return other;
  return null;
}

export interface Surroundings {
  area: Area;
  /** Free space around a point in metres, 0 in houses */
  gapAt: (x: number, z: number) => number;
  isSolid: (x: number, z: number) => boolean;
  /** Trees, lamps and stands: [x, z, radius] */
  posts: readonly (readonly [number, number, number])[];
  /** Is the post at the same level as the player's vehicle? Only asked for the vehicle of the player. */
  isPostReachable: (me: Vehicle, x: number, z: number) => boolean;
  fleet: readonly Vehicle[];
}

function touchesPost(me: Vehicle, pose: { x: number; z: number; a: number }, world: Surroundings): boolean {
  const { hl, hw } = me.type;
  const sin = Math.sin(pose.a);
  const cos = Math.cos(pose.a);
  for (const [across, width, step] of world.posts) {
    const dx = across - pose.x;
    const dz = width - pose.z;
    if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || !world.isPostReachable(me, across, width)) continue;
    const point = Math.max(0, Math.abs(dx * sin - dz * cos) - hl);
    const next = Math.max(0, Math.abs(dx * cos + dz * sin) - hw);
    if (point * point + next * next < step * step) return true;
  }
  return false;
}

function touchesHouse(me: Vehicle, pose: { x: number; z: number; a: number }, world: Surroundings): boolean {
  const { hl, hw } = me.type;
  const sin = Math.sin(pose.a);
  const cos = Math.cos(pose.a);
  const len = hl - 0.25;
  const count = Math.ceil(len / 0.9);
  for (let i = -count; i <= count; i++)
    for (let j = -1; j <= 1; j += 2) {
      const point = (i / count) * len;
      const next = j * hw * (Math.abs(i) === count ? 0.86 : 1);
      if (world.isSolid(pose.x + sin * point + cos * next, pose.z - cos * point + sin * next)) return true;
    }
  return false;
}

/** Does the vehicle fit there? Points around it against houses, circles against trees, lamps and stands. */
export function isPoseFree(
  me: Vehicle,
  pose: { x: number; z: number; a: number },
  world: Surroundings,
): boolean {
  const over = beyond(me.type, pose, world.area);
  if (over && over > beyond(me.type, me, world.area)) return false;
  if (world.gapAt(pose.x, pose.z) < me.type.hl + me.type.hw + 1) {
    if (touchesHouse(me, pose, world)) return false;
    if (touchesPost(me, pose, world)) return false;
  }
  return !meetsVehicle(world.fleet, me, pose);
}

/** The vehicle next to the player that can be entered, or its front part. */
export function nearestVehicle(
  fleet: readonly Vehicle[],
  player: Point,
  canReach: (vehicle: Vehicle) => boolean,
): Vehicle | null {
  let best: Vehicle | null = null;
  let min = 3.6;
  for (const vehicle of fleet) {
    const dist = rectDistance(vehicle, player.x, player.z);
    if (dist < min && canReach(vehicle)) {
      min = dist;
      best = vehicle;
    }
  }
  return best?.front ?? best;
}

/** Steps out on the first free spot beside the vehicle: [forwards, to the right]. */
export function findStepOut(
  pose: { x: number; z: number; a: number },
  spots: readonly (readonly [number, number])[],
  isFree: (x: number, z: number) => boolean,
): Point | null {
  const sin = Math.sin(pose.a);
  const cos = Math.cos(pose.a);
  for (const [point, next] of spots) {
    const x = pose.x + sin * point + cos * next;
    const z = pose.z - cos * point + sin * next;
    if (isFree(x, z)) return { x, z };
  }
  return null;
}

/** Room between the side of a vehicle and a person who stepped aside */
const ASIDE_M = 0.28;

/** Where somebody in the way of a vehicle steps aside to, on the nearer side. */
export function besideVehicle({ x, z, a: angle, type }: Placed, person: Point): Point {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const across = (person.x - x) * cos + (person.z - z) * sin;
  const move = (across < 0 ? -1 : 1) * (type.hw + ASIDE_M) - across;
  return { x: person.x + cos * move, z: person.z + sin * move };
}
