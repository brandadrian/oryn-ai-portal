// SANGAL ONE · Houses of the lanes west of the Marktgasse. Descriptions: content/2027/west-lanes.json, details: world/places/old-town/west-lanes/
import { HOUSES, formerHouses } from './houses.js';
import { colorNumber } from '../../../world/building-kit/wall-frame';
import { content, measured } from '../../core/loaded-data.js';
import { S } from '../../core/renderer.js';
import { game } from '../../core/state.js';
import { placeTools } from '../place-tools.js';
import { drawWestLanes } from '../../../world/places/old-town/west-lanes/west-lanes';
import { listWalls } from '../../../world/places/old-town/west-lanes/west-site';
import { collectHouses } from '../../../world/places/old-town/house-descriptions';

export let HOUSES_WEST;

/** Houses of a file with the schema oldTownHouses in the former format. Stone and axis may be missing there */
export function formerOldTownHouses({ houses }) {
  const complete = Object.fromEntries(
    Object.entries(houses).map(([id, { arches, ...house }]) => [id, { stone: '#000000', axis: 1, ...house }]),
  );
  const former = formerHouses({ houses: complete });
  for (const [id, house] of Object.entries(houses)) {
    const look = former[id];
    if (house.stone === undefined) delete look.stone;
    if (house.axis === undefined) delete look.axis;
    delete look.address;
    if (house.arches) look.bogen = [house.arches[0], colorNumber(house.arches[1])];
  }
  return former;
}

export function setup() {
  HOUSES_WEST = formerOldTownHouses(content.westLanes);
  Object.assign(HOUSES, HOUSES_WEST);
  measured.graben = drawWestLanes({
    tools: placeTools(),
    batch: game.batch,
    city: measured,
    scene: S,
    houses: collectHouses(content.spisergasse, content.eastLanes, content.westLanes),
    walls: listWalls(measured),
    westLanes: content.westLanes.houses,
  });
}
