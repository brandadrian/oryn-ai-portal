import type { OldTownHousesContent } from '../../../../content/schemas/old-town-houses';
import { ownerOf, type MeasuredCity } from '../measured-city';
import type { OldTownSite, WallOfHouse } from '../old-town-site';

/** The old town with all measured walls and the houses of the western lanes */
export interface WestSite extends OldTownSite {
  walls: WallOfHouse[];
  westLanes: OldTownHousesContent['houses'];
}

export const listWalls = (city: MeasuredCity): WallOfHouse[] =>
  city.houses.flatMap((house) => house[6].map((wall): WallOfHouse => [wall, house]));

export const ownerOfWall = ([wall, house]: WallOfHouse): string => ownerOf(wall, house);

export const distanceTo = ([wall]: WallOfHouse, x: number, z: number) =>
  Math.hypot((wall[0] + wall[2]) / 2 - x, (wall[1] + wall[3]) / 2 - z);

/** The wall of a house whose middle is nearest to a place, street or not */
export function findWall({ walls }: WestSite, id: string, x: number, z: number): WallOfHouse | undefined {
  let best: WallOfHouse | undefined;
  let nearest = Infinity;
  for (const candidate of walls) {
    if (ownerOfWall(candidate) !== id) continue;
    const distance = distanceTo(candidate, x, z);
    if (distance < nearest) {
      nearest = distance;
      best = candidate;
    }
  }
  return best;
}

export function findWallOrFail(site: WestSite, id: string, x: number, z: number): WallOfHouse {
  const found = findWall(site, id, x, z);
  if (!found) throw new Error(`House ${id} has no wall near ${x}, ${z}`);
  return found;
}
