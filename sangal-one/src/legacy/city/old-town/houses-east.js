// SANGAL ONE · Houses of the lanes east of the Marktgasse. Descriptions: content/2027/east-lanes.json, details: world/places/old-town/east-lanes/
import { parts } from '../../parts.js';
import { content, measured } from '../../core/loaded-data.js';
import { game } from '../../core/state.js';
import { drawEastLanes } from '../../../world/places/old-town/east-lanes/east-lanes';
import { collectHouses } from '../../../world/places/old-town/house-descriptions';

export function setup() {
  Object.assign(parts.houses.HOUSES, parts.housesWest.formerOldTownHouses(content.eastLanes));
  drawEastLanes({
    tools: parts.placeTools.placeTools(),
    batch: game.batch,
    city: measured,
    scene: parts.renderer.S,
    houses: collectHouses(content.spisergasse, content.eastLanes),
  });
}
