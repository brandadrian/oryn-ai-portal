// SANGAL ONE · Red square (Stadtlounge) in the Bleicheli. Drawn by world/places/lounge/, content in content/2027/lounge.json
import { parts } from '../../parts.js';
import { content, measured } from '../../core/loaded-data.js';
import { Lounge } from '../../../world/places/lounge/lounge';

// Read when the tile is drawn: other scripts fill these in their own setup()
const surroundings = () => ({
  city: measured,
  drape: (...args) => parts.terrain.drape(...args),
  isInCore: (...args) => parts.districts.inCore(...args),
  isInOldTownHouse: (...args) => parts.terrain.footprint(...args),
  crown: parts.districtBuild.nearCrown,
  leaves: parts.trees.leafMat,
  stem: parts.districtBuild.stemGeo,
  bark: parts.districtBuild.stemMat,
  umbrella: parts.street.umbrella,
});

export function setup() {
  const place = content.lounge;
  for (const houseId of place.hiddenHouses) parts.districtBuild.QUARTER_HOUSES[houseId] = { hide: true };
  for (const [id, house] of Object.entries(place.houses))
    parts.districtBuild.QUARTER_HOUSES[id] = parts.districtHouses.formerDistrictHouse(house);
  const lounge = new Lounge(place, parts.placeTools.placeTools());
  parts.districtBuild.landmark(place.tile, (tile, group, batch) =>
    lounge.draw(parts.placeTools.placeTools(), surroundings(), [tile, group, batch]),
  );
  lounge.paintBoards();
}
