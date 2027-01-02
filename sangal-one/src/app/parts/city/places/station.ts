// St. Gallen station. Drawn by world/places/station/, content in content/2027/station.json
import type { StationContent } from '../../../../content/schemas/station';
import { GROUND_COLORS } from '../../../../world/city/district/ground-picture';
import { readDistrictHouse } from '../../../../world/places/place-kit/house-looks';
import { Station } from '../../../../world/places/station/station';
import { content } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';
import { dressBuses } from './station-buses';
import { dressTrains } from './station-trains';

const CLOCK_RANGE_M = 160;

const createStation = (place: StationContent): Station =>
  new Station(
    parts.placeTools.placeTools(),
    {
      collect: parts.districtBuild.collect,
      paintGround: parts.districtBuild.paintGround,
      plantTile: parts.districtBuild.plantTile,
      looksLikeOf: (houseId) => parts.districtBuild.QUARTER_HOUSES[houseId]?.looksLike,
      heightOnTile: parts.districts.tileHeight,
      detailDistance: parts.levels.DETAIL.walls,
      dressTrains: (plain, cars) => void dressTrains(plain, cars),
      dressBuses: (plain, buses) => void dressBuses(plain, buses),
    },
    place,
  );

/** The station clock shows the real time. */
function runClock(station: Station, [originX, originZ]: readonly [number, number]): void {
  setInterval(() => {
    if (!document.hidden && Math.hypot(game.x - originX, game.z - originZ) < CLOCK_RANGE_M)
      station.paintClock();
  }, 1000);
}

function changeHouses({ hiddenHouses, houses, housesIfFree }: StationContent): void {
  const { QUARTER_HOUSES } = parts.districtBuild;
  for (const id of hiddenHouses) QUARTER_HOUSES[id] = { hide: true };
  for (const [id, house] of Object.entries(houses)) QUARTER_HOUSES[id] = readDistrictHouse(house);
  for (const [id, house] of Object.entries(housesIfFree)) QUARTER_HOUSES[id] ??= readDistrictHouse(house);
}

export function setup(): void {
  const place = content.station;
  const station = createStation(place);
  runClock(station, place.axes.origin);
  Object.assign(GROUND_COLORS, place.groundColors);
  for (const key of station.tiles)
    parts.districtBuild.landmark(key, (tile, group) => {
      station.drawTile(key, tile, group);
    });
  changeHouses(place);
}
