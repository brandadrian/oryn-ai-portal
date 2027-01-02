// Red square (Stadtlounge) in the Bleicheli. Drawn by world/places/lounge/, content in content/2027/lounge.json
import { Lounge } from '../../../../world/places/lounge/lounge';
import type { LoungeSurroundings } from '../../../../world/places/lounge/site';
import { readDistrictHouse } from '../../../../world/places/place-kit/house-looks';
import { content, measured } from '../../core/loaded-data';
import { parts } from '../../parts';

/** Read when the tile is drawn: other parts fill these in their own setup(). */
function surroundings(): LoungeSurroundings {
  const { collect, treeBodies } = parts.districtBuild;
  const { nearCrown, trunk, bark } = treeBodies;
  return {
    collect,
    detailDistance: parts.levels.DETAIL.walls,
    city: measured,
    drape: parts.terrain.drape,
    isInCore: parts.districts.inCore,
    isInOldTownHouse: parts.terrain.footprint,
    crown: nearCrown,
    leaves: parts.trees.leafMat,
    stem: trunk,
    bark,
    umbrella: parts.street.umbrella,
  };
}

export function setup(): void {
  const place = content.lounge;
  const { landmark, QUARTER_HOUSES } = parts.districtBuild;
  for (const houseId of place.hiddenHouses) QUARTER_HOUSES[houseId] = { hide: true };
  for (const [id, house] of Object.entries(place.houses)) QUARTER_HOUSES[id] = readDistrictHouse(house);
  const lounge = new Lounge(place, parts.placeTools.placeTools());
  landmark(place.tile, (tile, group, batch) => {
    lounge.draw(parts.placeTools.placeTools(), surroundings(), [tile, group, batch]);
  });
  lounge.paintBoards();
}
