// SANGAL ONE · Bahnhof St. Gallen. Drawn by world/places/station/, content in content/2027/station.json
import { GROUND_COLORS } from '../../../world/city/district/ground-picture';
import { parts } from '../../parts.js';
import { content } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';
import { Station } from '../../../world/places/station/station';

const CLOCK_RANGE_M = 160;

export function setup() {
  const place = content.station;
  const station = new Station(
    parts.placeTools.placeTools(),
    {
      collect: (name, draw) => parts.districtBuild.collect(name, draw),
      paintGround: (tile, size) => parts.districtBuild.paintGround(tile, size),
      plantTile: (tile) => parts.districtBuild.plantTile(tile),
      looksLikeOf: (houseId) => parts.districtBuild.QUARTER_HOUSES[houseId]?.as,
      heightOnTile: (tile, x, z) => parts.districts.tileHeight(tile, x, z),
      detailDistance: parts.levels.DETAIL.walls,
    },
    place,
  );
  const [originX, originZ] = place.axes.origin;
  setInterval(() => {
    if (!document.hidden && Math.hypot(game.x - originX, game.z - originZ) < CLOCK_RANGE_M)
      station.paintClock();
  }, 1000);
  Object.assign(GROUND_COLORS, place.groundColors);
  for (const key of station.tiles)
    parts.districtBuild.landmark(key, (tile, group) => station.drawTile(key, tile, group));
  for (const id of place.hiddenHouses) parts.districtBuild.QUARTER_HOUSES[id] = { hide: true };
  for (const [id, house] of Object.entries(place.houses))
    parts.districtBuild.QUARTER_HOUSES[id] = parts.districtHouses.formerDistrictHouse(house);
  for (const [id, house] of Object.entries(place.housesIfFree))
    parts.districtBuild.QUARTER_HOUSES[id] ||= parts.districtHouses.formerDistrictHouse(house);
}
