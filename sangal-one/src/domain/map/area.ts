/** A rectangle on the ground in metres. North has the smaller z. */
export interface Area {
  west: number;
  east: number;
  north: number;
  south: number;
}

export function isInArea({ west, east, north, south }: Area, { x, z }: { x: number; z: number }): boolean {
  return x >= west && x <= east && z >= north && z <= south;
}
