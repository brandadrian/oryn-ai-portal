// The camera behind the player, on foot and in vehicles
import { turnBetween, type Point } from '../../shared/geometry';
import type { VehicleType } from '../traffic/vehicle';

/** What the camera needs to know about a vehicle */
export type FollowedVehicle = Pick<VehicleType, 'cam' | 'hgt' | 'hl' | 'standing'>;

const ON_FOOT_M = 3.8;
/** The camera searches for obstacles in steps of this length */
const STEP_M = 0.15;
/** Half width of the camera. Pictures and canopies stand out from the walls, so there is more space behind it */
const SIDE_M = 0.22;
const BEHIND_M = 0.65;
const WALL_BEHIND_PLAYER_M = 0.8;
/** While driving slower than this the player looks around freely */
const LOOKS_AHEAD_FROM = 1;
const LONGEST_LAG = 0.7;
const COMES_BACK = 5;

export interface CameraObstacles {
  isSolid: (x: number, z: number) => boolean;
  /** Trees and vehicles */
  isOccupied: (x: number, z: number) => boolean;
}

/** How far the camera can go back from the player without an obstacle in between. */
export function freeDistance(
  { x, z }: Point,
  yaw: number,
  wanted: number,
  { isSolid, isOccupied }: CameraObstacles,
): number {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  if (isSolid(x - sin * WALL_BEHIND_PLAYER_M, z + cos * WALL_BEHIND_PLAYER_M)) return 0;
  const isShut = (atX: number, atZ: number): boolean =>
    isSolid(atX - sin * BEHIND_M, atZ + cos * BEHIND_M) ||
    isSolid(atX - SIDE_M, atZ - SIDE_M) ||
    isSolid(atX + SIDE_M, atZ - SIDE_M) ||
    isSolid(atX - SIDE_M, atZ + SIDE_M) ||
    isSolid(atX + SIDE_M, atZ + SIDE_M) ||
    isOccupied(atX, atZ);
  let distance = 0;
  while (distance < wanted && !isShut(x - sin * (distance + STEP_M), z + cos * (distance + STEP_M)))
    distance += STEP_M;
  return Math.min(distance, wanted);
}

/** In a fast vehicle the camera goes further back. */
export const wantedDistance = (vehicle: FollowedVehicle | null, speed: number): number =>
  vehicle ? vehicle.cam + Math.min(1.6, Math.abs(speed) * 0.08) : ON_FOOT_M;

/** Comes closer at once in front of an obstacle and goes back slowly afterwards. */
export const nextDistance = (current: number, free: number, dt: number): number =>
  free < current ? free : current + (free - current) * Math.min(1, dt * COMES_BACK);

/** While driving the view goes back to the front by itself. */
export function lookAhead(
  player: { v: number; carLook: number; pitch: number },
  vehicle: FollowedVehicle,
  dt: number,
): void {
  if (Math.abs(player.v) <= LOOKS_AHEAD_FROM) return;
  const share = Math.exp(-dt * 2.5);
  player.carLook *= share;
  const rest = vehicle.standing ? -0.2 : -0.24;
  player.pitch = rest + (player.pitch - rest) * share;
}

/** In a vehicle the camera follows a curve a little later. Returns the new lag. */
export function lagBehind(lag: number, from: number, to: number, dt: number): number {
  const turned = lag + turnBetween(from, to);
  return Math.max(-LONGEST_LAG, Math.min(LONGEST_LAG, turned * Math.exp(-dt * 3.2)));
}

export interface CameraPose extends Point {
  /** Above the feet of the player */
  height: number;
  pitch: number;
}

export interface FollowedPlayer extends Point {
  pitch: number;
  /** Height of a jump */
  hop: number;
  vehicle: FollowedVehicle | null;
}

function heightBehindVehicle({ standing, hl, hgt }: FollowedVehicle, distance: number): number {
  // Standing on a scooter: look over the shoulder, as on foot
  if (standing) return 2.05 + distance * 0.2 + Math.max(0, 1 - distance / 4) * 0.3;
  // Close to the vehicle the camera looks over its roof
  const height = 2.15 + distance * 0.23;
  return Math.max(height, Math.min(hgt + 0.9, height + Math.max(0, hl + 1.3 - distance)));
}

/** Where the camera stands `distance` metres behind the player. */
export function cameraBehind(player: FollowedPlayer, yaw: number, distance: number): CameraPose {
  const { x, z, pitch, hop, vehicle } = player;
  const back = Math.sin(yaw) * distance;
  const side = Math.cos(yaw) * distance;
  if (vehicle) return { x: x - back, z: z + side, height: heightBehindVehicle(vehicle, distance), pitch };
  // With the back to a wall the camera looks over the player from above
  const down = Math.min(pitch, -0.1);
  const tightness = 1 - distance / ON_FOOT_M;
  return {
    x: x - back * Math.cos(down),
    z: z + side * Math.cos(down),
    height: 1.72 + hop * 0.5 + distance * (0.07 - Math.sin(down)) + 1.3 * tightness,
    pitch: pitch - 0.6 * tightness,
  };
}

/** From here on leaves between the camera and the player are left out. */
export const clearDistance = (vehicle: FollowedVehicle | null, distance: number): number =>
  distance + (vehicle ? vehicle.hl + 0.4 : 0.5);

/** Nobody sees the inside of the figure, and in a car the figure is not drawn at all. */
export function isHeroVisible(vehicle: FollowedVehicle | null, distance: number): boolean {
  if (!vehicle) return distance > 0.3;
  return Boolean(vehicle.standing) && distance > 0.9;
}
