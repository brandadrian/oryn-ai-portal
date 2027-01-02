// SANGAL ONE · Edge of the inner city. Drawn by world/places/centre/, content in content/2027/centre.json
import { parts } from '../../parts.js';
import { content } from '../../core/loaded-data.js';
import { createCentre } from '../../../world/places/centre/centre';

export function setup() {
  const centre = content.centre;
  for (const [id, house] of Object.entries(centre.houses))
    parts.districtBuild.QUARTER_HOUSES[id] = parts.districtHouses.formerDistrictHouse(house);
  for (const [tile, draw] of createCentre(centre))
    parts.districtBuild.landmark(tile, (t, group, batch) =>
      draw(parts.placeTools.placeTools(), t, group, batch),
    );
}
