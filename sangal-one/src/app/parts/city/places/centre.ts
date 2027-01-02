// Edge of the inner city. Drawn by world/places/centre/, content in content/2027/centre.json
import { createCentre } from '../../../../world/places/centre/centre';
import { readDistrictHouse } from '../../../../world/places/place-kit/house-looks';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  const { centre } = content;
  const { landmark, QUARTER_HOUSES } = parts.districtBuild;
  for (const [id, house] of Object.entries(centre.houses)) QUARTER_HOUSES[id] = readDistrictHouse(house);
  for (const [key, draw] of createCentre(centre))
    landmark(key, (tile, group, batch) => {
      draw(parts.placeTools.placeTools(), tile, group, batch);
    });
}
