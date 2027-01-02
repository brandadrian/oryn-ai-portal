// SANGAL ONE · Bahnhof St. Gallen. Drawn by world/places/station/, content in content/2027/station.json
import { content } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';
import { DETAIL } from '../../core/quality/levels.js';
import {
  GROUND_COLORS,
  QUARTER_HOUSES,
  collect,
  landmark,
  paintGround,
  plantTile,
} from '../district-build.js';
import { tileHeight } from '../districts.js';
import { placeTools } from '../place-tools.js';
import { formerDistrictHouse } from './district-houses.js';
import { Station } from '../../../world/places/station/station';

const CLOCK_RANGE_M = 160;

export function setup() {
  const place = content.station;
  const station = new Station(
    placeTools(),
    {
      collect: (name, draw) => collect(name, draw),
      paintGround: (tile, size) => paintGround(tile, size),
      plantTile: (tile) => plantTile(tile),
      looksLikeOf: (houseId) => QUARTER_HOUSES[houseId]?.as,
      heightOnTile: (tile, x, z) => tileHeight(tile, x, z),
      detailDistance: DETAIL.walls,
    },
    place,
  );
  const [originX, originZ] = place.axes.origin;
  setInterval(() => {
    if (!document.hidden && Math.hypot(game.x - originX, game.z - originZ) < CLOCK_RANGE_M)
      station.paintClock();
  }, 1000);
  Object.assign(GROUND_COLORS, place.groundColors);
  for (const key of station.tiles) landmark(key, (tile, group) => station.drawTile(key, tile, group));
  for (const id of place.hiddenHouses) QUARTER_HOUSES[id] = { hide: true };
  for (const [id, house] of Object.entries(place.houses)) QUARTER_HOUSES[id] = formerDistrictHouse(house);
  for (const [id, house] of Object.entries(place.housesIfFree))
    QUARTER_HOUSES[id] ||= formerDistrictHouse(house);
}
