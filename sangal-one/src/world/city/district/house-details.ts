// Houses near the player get windows, shops, doors and cornices from the building kit
import type { TilePlace, TileWall } from '../../../domain/city/tile';
import type { BuildingKit } from '../../building-kit/building-kit';
import type { CityBatch } from '../../building-kit/city-batch';
import { drawFacade } from '../../building-kit/facade/facade';
import { drawChurchWall, type ClockPlace } from '../church-walls';
import { createDistrictStyle, findShops, type QuarterLooks } from './district-style';
import { drawHallFacade } from './hall-facade';
import type { HouseView, TileView } from './tile-view';

export interface HouseDetailTools {
  kit: BuildingKit;
  clock: ClockPlace;
  lookOf: QuarterLooks;
}

const AT_STREET = 1;
const RAISED = 2;

const readWall = ([fromX, fromZ, toX, toZ, base, eave, ridge, flags]: TileWall, { cx, cz }: TilePlace) => ({
  from: { x: fromX / 100 + cx, z: fromZ / 100 + cz },
  to: { x: toX / 100 + cx, z: toZ / 100 + cz },
  base: base / 100,
  eave: eave / 100,
  ridge: ridge / 100,
  isAtStreet: (flags & AT_STREET) !== 0,
  isRaised: (flags & RAISED) !== 0,
});

/** The longest wall at a street gets the signs and the oriel. */
function findMainWall(walls: readonly TileWall[]): TileWall | null {
  let longest: TileWall | null = null;
  let length = 0;
  for (const wall of walls) {
    const own = Math.hypot(wall[0] - wall[2], wall[1] - wall[3]);
    if (wall[7] & AT_STREET && own > length) [longest, length] = [wall, own];
  }
  return longest;
}

function drawHouseDetails(
  batch: CityBatch,
  tile: TilePlace,
  house: HouseView,
  { kit, clock, lookOf }: HouseDetailTools,
): void {
  const main = findMainWall(house.p);
  house.shops = findShops(house, kit);
  const style = createDistrictStyle(house, kit, lookOf(house.id)?.style);
  for (const measured of house.p) {
    const wall = readWall(measured, tile);
    if (house.s === 'church') drawChurchWall(batch, wall, clock);
    else if (house.s === 'hall') drawHallFacade(kit, batch, house, wall);
    else
      drawFacade(
        kit,
        batch,
        { ...wall, isBare: true, isMain: measured === main, shopKey: '', mayHaveShop: true },
        style,
      );
  }
}

/** Draws the details of all houses in one quarter of a tile. */
export function drawQuarter(batch: CityBatch, tile: TileView, index: number, tools: HouseDetailTools): void {
  for (const house of tile.houses) {
    const isLeftOut = house.q !== index || !house.p.length || house.s === 'small';
    if (!isLeftOut && !tools.lookOf(house.id)?.isHidden) drawHouseDetails(batch, tile, house, tools);
  }
}
