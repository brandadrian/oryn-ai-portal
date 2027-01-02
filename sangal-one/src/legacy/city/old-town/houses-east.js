// SANGAL ONE · Houses of the lanes east of the Marktgasse. Descriptions: content/2027/east-lanes.json, details: world/places/old-town/east-lanes/
import { HOUSES } from './houses.js';
import { formerOldTownHouses } from './houses-west.js';
import { content, measured } from '../../core/loaded-data.js';
import { S } from '../../core/renderer.js';
import { game } from '../../core/state.js';
import { placeTools } from '../place-tools.js';
import { drawEastLanes } from '../../../world/places/old-town/east-lanes/east-lanes';
import { collectHouses } from '../../../world/places/old-town/house-descriptions';

export function setup() {
  Object.assign(HOUSES, formerOldTownHouses(content.eastLanes));
  drawEastLanes({
    tools: placeTools(),
    batch: game.batch,
    city: measured,
    scene: S,
    houses: collectHouses(content.spisergasse, content.eastLanes),
  });
}
