// Houses of the lanes east of the Marktgasse. Descriptions: content/2027/east-lanes.json, details: world/places/old-town/east-lanes/
import { drawEastLanes } from '../../../../world/places/old-town/east-lanes/east-lanes';
import { collectHouses } from '../../../../world/places/old-town/house-descriptions';
import { content, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

export function setup(): void {
  parts.houses.addHouses(content.eastLanes);
  drawEastLanes({
    tools: parts.placeTools.placeTools(),
    batch: game.batch,
    city: measured,
    scene: parts.renderer.S,
    houses: collectHouses(content.spisergasse, content.eastLanes),
  });
}
