import type { Material } from 'three';
import type { MultergasseContent } from '../../../../content/schemas/multergasse';
import type { CityBatch } from '../../../building-kit/city-batch';
import type { PlaceTools } from '../../../building-kit/place-tools';
import type { SignSheet } from '../../../building-kit/sign-sheet';
import { WallFrame } from '../../../building-kit/wall-frame';
import { lengthOf, ownerOf, type MeasuredCity } from '../measured-city';

export const METAL = 0x2a2c2e;
export const STEEL = 0x9fa4a6;
export const WOOD = 0x8a6a4a;
const MIN_WALL_LENGTH_M = 2;

/** What all parts of the Multergasse share */
export interface MultergasseSite {
  tools: PlaceTools;
  batch: CityBatch;
  street: MultergasseContent;
  sheet: SignSheet;
  /** The letters of the name signs are open to both sides, each side shows its own readable face */
  letterMaterial: Material;
  /** Walls that stand on the ground and face the street, per house, the longest first */
  walls: Map<string, WallFrame[]>;
}

/** The longest wall of a house towards the street */
export function mainWall({ walls }: MultergasseSite, houseId: string): WallFrame {
  const wall = walls.get(houseId)?.[0];
  if (!wall) throw new Error(`The Multergasse has no street wall for house ${houseId}`);
  return wall;
}

function distanceToStreet(street: MultergasseContent, pointX: number, pointZ: number): number {
  let nearest = Infinity;
  street.axis.slice(1).forEach(([endX, endZ], index) => {
    const [startX, startZ] = street.axis[index] ?? [endX, endZ];
    const dx = endX - startX;
    const dz = endZ - startZ;
    const along = Math.max(
      0,
      Math.min(1, ((pointX - startX) * dx + (pointZ - startZ) * dz) / (dx * dx + dz * dz)),
    );
    nearest = Math.min(nearest, Math.hypot(startX + dx * along - pointX, startZ + dz * along - pointZ));
  });
  return nearest;
}

export function findStreetWalls(
  batch: CityBatch,
  street: MultergasseContent,
  city: MeasuredCity,
): Map<string, WallFrame[]> {
  const wallsByHouse = new Map<string, WallFrame[]>();
  for (const house of city.houses) {
    for (const wall of house[6]) {
      const [x1, z1, x2, z2, base, eave, , facesStreet, isRaised] = wall;
      if (!facesStreet || isRaised || lengthOf(wall) < MIN_WALL_LENGTH_M) continue;
      const id = ownerOf(wall, house);
      const reach = street.reachOfHouse[id] ?? street.reachOfStreet;
      if (distanceToStreet(street, (x1 + x2) / 2, (z1 + z2) / 2) > reach) continue;
      const frame = new WallFrame(batch, { from: { x: x1, z: z1 }, to: { x: x2, z: z2 }, base, eave });
      const known = wallsByHouse.get(id);
      if (known) known.push(frame);
      else wallsByHouse.set(id, [frame]);
    }
  }
  for (const walls of wallsByHouse.values()) walls.sort((first, second) => second.length - first.length);
  return wallsByHouse;
}
