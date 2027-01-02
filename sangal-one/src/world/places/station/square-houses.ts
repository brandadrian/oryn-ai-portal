import { drawGridHouse } from './grid-house';
import { drawPierHouse } from './pier-house';
import type { DrawStationPart } from './station-look';

/** Houses at the station square: commercial houses with piers, then the hotels Metropol and Walhalla */
export const drawSquareHouses: DrawStationPart = (site, look) => {
  for (const house of look.place.pierHouses) drawPierHouse(site, look, house);
  for (const house of look.place.gridHouses) drawGridHouse(site, look, house);
};
