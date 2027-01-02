// Tibits at the station square. Drawn by world/places/tibits/, content in content/2027/tibits.json
import { Tibits } from '../../../../world/places/tibits/tibits';
import { content } from '../../core/loaded-data';
import { parts } from '../../parts';

export function setup(): void {
  const place = content.tibits;
  const { collect, landmark, QUARTER_HOUSES } = parts.districtBuild;
  const house = new Tibits(place, { collect, detailDistance: parts.levels.DETAIL.walls });
  QUARTER_HOUSES[place.houseId] = { hide: true };
  landmark(place.tile, (tile, group, batch) => {
    house.drawOn(tile, group, batch);
  });
}
