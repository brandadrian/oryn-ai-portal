// Houses of the lanes west of the Marktgasse. Descriptions: content/2027/west-lanes.json, details: world/places/old-town/west-lanes/
import { collectHouses } from '../../../../world/places/old-town/house-descriptions';
import { drawWestLanes } from '../../../../world/places/old-town/west-lanes/west-lanes';
import { listWalls } from '../../../../world/places/old-town/west-lanes/west-site';
import { content, measured } from '../../core/loaded-data';
import { game } from '../../core/state';
import { parts } from '../../parts';

export function setup(): void {
  parts.houses.addHouses(content.westLanes);
  measured.graben = drawWestLanes({
    tools: parts.placeTools.placeTools(),
    batch: game.batch,
    city: measured,
    scene: parts.renderer.S,
    houses: collectHouses(content.spisergasse, content.eastLanes, content.westLanes),
    walls: listWalls(measured),
    westLanes: content.westLanes.houses,
  });
}
