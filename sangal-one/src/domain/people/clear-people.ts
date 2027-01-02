import type { Bystander, VehicleBody } from './bystander';

/** A person as the vehicles see them: where they stand and whether they are there at all. */
export interface Standing extends Bystander {
  group: { visible: boolean; position: { x: number; z: number } };
}

export interface ClearWorld {
  clearanceAt: (x: number, z: number) => number;
  /** Distance from a point to the outline of a vehicle, negative inside. */
  distanceToVehicle: (vehicle: VehicleBody, x: number, z: number) => number;
  vehicles: readonly VehicleBody[];
}

function sidestep(
  person: Standing,
  vehicle: VehicleBody,
  at: { x: number; z: number; angle: number },
  world: ClearWorld,
): boolean {
  const { hw } = vehicle.type;
  const sin = Math.sin(at.angle);
  const cos = Math.cos(at.angle);
  const pos = person.group.position;
  const across = (pos.x - at.x) * cos + (pos.z - at.z) * sin;
  for (const side of across < 0 ? [-1, 1] : [1, -1]) {
    const move = side * (hw + 0.36) - across;
    const x = pos.x + cos * move;
    const z = pos.z + sin * move;
    const isFree =
      Math.abs(move) < hw + 0.9 &&
      world.clearanceAt(x, z) > 0.25 &&
      !world.vehicles.some((other) => other !== vehicle && world.distanceToVehicle(other, x, z) < 0.3);
    if (!isFree) continue;
    person.ox = (person.ox ?? 0) + x - pos.x;
    person.oz = (person.oz ?? 0) + z - pos.z;
    pos.x = x;
    pos.z = z;
    if (Math.abs(vehicle.v) > 1) {
      person.vy = 2.8;
      person.scare = 1;
      person.face = Math.atan2(at.x - x, at.z - z);
    }
    return true;
  }
  return false;
}

/**
 * Last safeguard: whoever stands where the vehicle wants to go jumps aside. Returns false if somebody
 * cannot, then the vehicle has to wait.
 */
export function clearPeople(
  vehicle: VehicleBody,
  at: { x: number; z: number; angle: number },
  people: readonly Standing[],
  world: ClearWorld,
): boolean {
  const { hl, hw } = vehicle.type;
  const sin = Math.sin(at.angle);
  const cos = Math.cos(at.angle);
  for (const person of people) {
    if (!person.group.visible) continue;
    const dx = person.group.position.x - at.x;
    const dz = person.group.position.z - at.z;
    const ahead = dx * sin - dz * cos;
    const across = dx * cos + dz * sin;
    if (Math.abs(ahead) > hl + 0.3 || Math.abs(across) > hw + 0.3) continue;
    if (sidestep(person, vehicle, at, world)) continue;
    if (Math.abs(ahead) < hl + 0.15 && Math.abs(across) < hw + 0.15) {
      const now = world.distanceToVehicle(vehicle, person.group.position.x, person.group.position.z);
      const there = world.distanceToVehicle(
        { x: at.x, z: at.z, a: at.angle, v: vehicle.v, type: vehicle.type },
        person.group.position.x,
        person.group.position.z,
      );
      if (now > 0 || now < there) continue;
    }
    return false;
  }
  return true;
}
