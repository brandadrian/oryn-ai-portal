// Houses of the old town that are described by hand. The houses themselves: content/2027/spisergasse.json and other files
import type { Material } from 'three';
import type { StreetHousesContent } from '../../../../content/schemas/houses';
import type { OldTownHousesContent } from '../../../../content/schemas/old-town-houses';
import { readHouseLook, type HouseLook } from '../../../../world/building-kit/house-look';
import type { HouseDescription } from '../../../../world/places/old-town/old-town-site';
import { content } from '../../core/loaded-data';

/** Its walls are painted in measured.ts */
export type DescribedHouse = HouseLook & { wall?: Material; base?: Material };

/** By the number of the building */
export const HOUSES: Record<string, DescribedHouse> = {};

/** Adds the houses of a file. They replace those that are already there. */
export function addHouses({ houses }: StreetHousesContent | OldTownHousesContent): void {
  for (const [id, house] of Object.entries<HouseDescription>(houses)) HOUSES[id] = readHouseLook(house);
}

export function setup(): void {
  addHouses(content.spisergasse);
}
