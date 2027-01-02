// SANGAL ONE · Red square (Stadtlounge) in the Bleicheli. Drawn by world/places/lounge/, content in content/2027/lounge.json
import { content, measured } from '../../core/loaded-data.js';
import { QUARTER_HOUSES, landmark, nearCrown, stemGeo, stemMat } from '../district-build.js';
import { inCore } from '../districts.js';
import { placeTools } from '../place-tools.js';
import { umbrella } from '../street.js';
import { drape, footprint } from '../terrain.js';
import { leafMat } from '../trees.js';
import { Lounge } from '../../../world/places/lounge/lounge';
import { formerDistrictHouse } from './district-houses.js';

// Read when the tile is drawn: other scripts fill these in their own setup()
const surroundings = () => ({
  city: measured,
  drape: (...args) => drape(...args),
  isInCore: (...args) => inCore(...args),
  isInOldTownHouse: (...args) => footprint(...args),
  crown: nearCrown,
  leaves: leafMat,
  stem: stemGeo,
  bark: stemMat,
  umbrella,
});

export function setup() {
  const place = content.lounge;
  for (const houseId of place.hiddenHouses) QUARTER_HOUSES[houseId] = { hide: true };
  for (const [id, house] of Object.entries(place.houses)) QUARTER_HOUSES[id] = formerDistrictHouse(house);
  const lounge = new Lounge(place, placeTools());
  landmark(place.tile, (tile, group, batch) =>
    lounge.draw(placeTools(), surroundings(), [tile, group, batch]),
  );
  lounge.paintBoards();
}
