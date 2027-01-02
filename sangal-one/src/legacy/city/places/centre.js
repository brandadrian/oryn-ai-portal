// SANGAL ONE · Edge of the inner city. Drawn by world/places/centre/, content in content/2027/centre.json
import { content } from '../../core/loaded-data.js';
import { QUARTER_HOUSES, landmark } from '../district-build.js';
import { placeTools } from '../place-tools.js';
import { createCentre } from '../../../world/places/centre/centre';
import { formerDistrictHouse } from './district-houses.js';

export function setup() {
  const centre = content.centre;
  for (const [id, house] of Object.entries(centre.houses)) QUARTER_HOUSES[id] = formerDistrictHouse(house);
  for (const [tile, draw] of createCentre(centre))
    landmark(tile, (t, group, batch) => draw(placeTools(), t, group, batch));
}
