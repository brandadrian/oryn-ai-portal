// Vehicle types and the rectangle a vehicle covers on the ground
import type { VehicleTypeContent } from '../../content/schemas/road-vehicles';

/** Which lanes a vehicle fits through, as bits: cars 1, vans 2, buses 4, scooters 0. */
export const FITS = { car: 1, van: 2, bus: 4 } as const;

export interface VehicleType extends Omit<VehicleTypeContent, 'bit'> {
  bit: number;
  /** `bus` for all buses, otherwise the kind */
  key: string;
  kind: string;
  /** Half length of the front part and half width */
  hl: number;
  hw: number;
  /** Length behind the middle of the front part */
  rear: number;
  maxReverse?: number;
  standing?: boolean;
}

/** Where a vehicle is and which way it looks: `a` 0 looks north (-z), a quarter turn east. */
export interface Placed {
  x: number;
  z: number;
  a: number;
  type: Pick<VehicleType, 'hl' | 'hw'>;
}

export function completeType(kind: string, content: VehicleTypeContent): VehicleType {
  const front = content.front ?? content.len;
  return {
    ...content,
    key: content.bit === FITS.bus ? 'bus' : kind,
    kind,
    hl: front / 2,
    hw: content.wid / 2,
    rear: content.len - front / 2,
  };
}

/** All vehicle types of a year, with the sizes that the driving needs. */
export function createVehicleTypes(types: Record<string, VehicleTypeContent>): Record<string, VehicleType> {
  return Object.fromEntries(Object.entries(types).map(([kind, type]) => [kind, completeType(kind, type)]));
}

/** Distance from a point to the rectangle of a vehicle, negative inside. */
export function rectDistance(vehicle: Placed, x: number, z: number): number {
  const dx = x - vehicle.x;
  const dz = z - vehicle.z;
  const sin = Math.sin(vehicle.a);
  const cos = Math.cos(vehicle.a);
  const along = Math.abs(dx * sin - dz * cos) - vehicle.type.hl;
  const across = Math.abs(dx * cos + dz * sin) - vehicle.type.hw;
  return along > 0 && across > 0 ? Math.hypot(along, across) : Math.max(along, across);
}

/** Do two rectangles overlap? Separating axes; `pad` makes the first one larger. */
export function rectsMeet(
  first: { x: number; z: number; a: number; hl: number; hw: number },
  other: Placed,
  pad = 0,
): boolean {
  const dx = other.x - first.x;
  const dz = other.z - first.z;
  const { hl: otherHl, hw: otherHw } = other.type;
  const hl = first.hl + pad;
  const hw = first.hw + pad;
  if (dx * dx + dz * dz > (hl + hw + otherHl + otherHw) ** 2) return false;
  const sin = Math.sin(first.a);
  const cos = Math.cos(first.a);
  const otherSin = Math.sin(other.a);
  const otherCos = Math.cos(other.a);
  const point = Math.abs(sin * otherSin + cos * otherCos);
  const next = Math.abs(sin * otherCos - cos * otherSin);
  return (
    Math.abs(dx * sin - dz * cos) < hl + otherHl * point + otherHw * next &&
    Math.abs(dx * cos + dz * sin) < hw + otherHl * next + otherHw * point &&
    Math.abs(dx * otherSin - dz * otherCos) < otherHl + hl * point + hw * next &&
    Math.abs(dx * otherCos + dz * otherSin) < otherHw + hl * next + hw * point
  );
}

/** How far the vehicle reaches beyond the playing area, which ends 150 m inside `area`. */
export function beyond(
  type: Pick<VehicleType, 'hl' | 'hw'>,
  place: { x: number; z: number; a: number },
  area: readonly [west: number, east: number, north: number, south: number],
): number {
  const sin = Math.abs(Math.sin(place.a));
  const cos = Math.abs(Math.cos(place.a));
  const width = sin * type.hl + cos * type.hw;
  const height = cos * type.hl + sin * type.hw;
  const [west, east, north, south] = area;
  return Math.max(
    0,
    west + 150 - place.x + width,
    place.x + width - east + 150,
    north + 150 - place.z + height,
    place.z + height - south + 150,
  );
}
