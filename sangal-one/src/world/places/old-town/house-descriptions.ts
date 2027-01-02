import type { StreetHousesContent } from '../../../content/schemas/houses';
import type { OldTownHousesContent } from '../../../content/schemas/old-town-houses';
import type { HouseDescription } from './old-town-site';

/** Houses of several files by their number. A later file wins, as it did when the former scripts ran one after another */
export function collectHouses(
  ...files: readonly (StreetHousesContent | OldTownHousesContent | undefined)[]
): Map<string, HouseDescription> {
  const houses = new Map<string, HouseDescription>();
  for (const file of files)
    for (const [id, house] of Object.entries<HouseDescription>(file?.houses ?? {})) houses.set(id, house);
  return houses;
}
