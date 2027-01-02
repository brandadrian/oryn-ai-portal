// Puts a vehicle on the ground: height between the axles, pitch along and roll across the slope
import type * as THREE from 'three';

export interface PoseInput {
  x: number;
  z: number;
  a: number;
  type: { wb: number; hw: number };
}

/** Vehicles farther than this from the camera are hidden */
export const VEHICLE_SIGHT_M = 320;

/**
 * Places the group of a vehicle. `lean` is the extra roll of the player's own vehicle in a slide.
 * Returns false and hides the group when the vehicle is too far from the camera.
 */
export function placeOnGround(
  group: THREE.Object3D,
  vehicle: PoseInput,
  ground: (x: number, z: number) => number,
  { isShown, lean }: { isShown: boolean; lean: number },
): boolean {
  group.visible = isShown;
  if (!isShown) return false;
  const sin = Math.sin(vehicle.a);
  const cos = Math.cos(vehicle.a);
  const len = vehicle.type.wb / 2;
  const width = vehicle.type.hw * 0.85;
  const front = ground(vehicle.x + sin * len, vehicle.z - cos * len);
  const back = ground(vehicle.x - sin * len, vehicle.z + cos * len);
  const roll =
    Math.atan2(
      ground(vehicle.x + cos * width, vehicle.z + sin * width) -
        ground(vehicle.x - cos * width, vehicle.z - sin * width),
      width * 2,
    ) + lean;
  group.position.set(vehicle.x, (front + back) / 2, vehicle.z);
  group.rotation.set(Math.atan2(front - back, len * 2), -vehicle.a, roll, 'YXZ');
  return true;
}
