import type { Object3D } from 'three';
import type { HouseContent } from '../../../content/schemas/houses';
import type { OldTownHouseContent } from '../../../content/schemas/old-town-houses';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { WallFrame } from '../../building-kit/wall-frame';
import { lengthOf, ownerOf, type MeasuredCity, type MeasuredHouse, type MeasuredWall } from './measured-city';

export type HouseDescription = OldTownHouseContent | HouseContent;

/** What the places of the old town get from the city */
export interface OldTownSite {
  tools: PlaceTools;
  batch: CityBatch;
  city: MeasuredCity;
  /** Parent of the few bodies that are not part of the batch */
  scene: Object3D;
  /** Houses that are described by hand, by their number. What is missing is invented by the facade kit */
  houses: ReadonlyMap<string, HouseDescription>;
}

export type WallOfHouse = [wall: MeasuredWall, house: MeasuredHouse];

/** The street wall of a house whose middle is nearest to a place */
export function findStreetWall({ city }: OldTownSite, id: string, x: number, z: number): WallOfHouse {
  let best: WallOfHouse | undefined;
  let nearest = 1e9;
  for (const house of city.houses)
    for (const wall of house[6])
      if (ownerOf(wall, house) === id && wall[7]) {
        const distance = Math.hypot((wall[0] + wall[2]) / 2 - x, (wall[1] + wall[3]) / 2 - z);
        if (distance < nearest) {
          nearest = distance;
          best = [wall, house];
        }
      }
  if (!best) throw new Error(`House ${id} has no street wall near ${x}, ${z}`);
  return best;
}

/** Frame on a measured wall, a little before it if the wall belongs to a whole house */
export function frameOn(batch: CityBatch, wall: MeasuredWall, lift = 0): WallFrame {
  const [fromX, fromZ, toX, toZ, base, eave] = wall;
  return new WallFrame(batch, { from: { x: fromX, z: fromZ }, to: { x: toX, z: toZ }, base, eave }, lift);
}

export { lengthOf };
