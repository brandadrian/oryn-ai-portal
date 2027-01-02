import type { GrabenContent } from '../../../../content/schemas/graben';
import { createPlacedSurface } from '../../../rendering/materials';
import type { EastSite, SurveyedWall } from '../east-tools';
import { drawAcrossPark } from './across-park';
import { addGrabenParts } from './kit-parts';
import { LetterBoard } from './letters';
import { drawMarkings } from './markings';
import { drawNeighbors } from './neighbors';
import { drawNeugassGarden } from './neugass';
import { drawOfficeBuilding } from './office';
import { drawPark } from './park';
import { drawParking } from './parking';
import { drawStreets } from './paving';
import { drawGrabenRows, drawStreetRows } from './rows';
import { drawSeegerHouse } from './seeger';
import { drawSeegerTerrace } from './seeger-terrace';
import { createStreetShapes } from './shapes';
import { drawBusShelter, drawSignals } from './street-furniture';
import { drawTagblattHouse } from './tagblatt';
import { drawTagblattTerrace } from './tagblatt-terrace';
import { drawUnion } from './union';
import { drawOtherWalls, type GrabenWork } from './work';

/** Houses of Oberer Graben with their terraces */
function drawHouses(work: GrabenWork): void {
  const { kit } = work.site.tools;
  const cream = createPlacedSurface(kit.plasters.get(12, false), 0xf4f1e9);
  const white = createPlacedSurface(kit.plasters.get(14, false), 0xf0ede6);
  const seeger = drawSeegerHouse(work, [cream, white]);
  drawSeegerTerrace(work, seeger);
  drawStreetRows(work, { white, cream });
  drawGrabenRows(work, white);
  const tagblatt = drawTagblattHouse(work);
  drawTagblattTerrace(work, tagblatt);
  drawOtherWalls(work, work.content.houses.tagblatt, tagblatt.wall);
  drawNeighbors(work, white);
  drawUnion(work);
  drawOfficeBuilding(work);
  drawAcrossPark(work, white);
  drawNeugassGarden(work);
}

/** Oberer Graben: Seeger, südbar, News in the Tagblatt house, Union, rows of houses, Pärkli, street and furniture */
export function drawGraben(site: EastSite, content: GrabenContent): void {
  addGrabenParts(site.tools.kit);
  const work: GrabenWork = {
    site,
    content,
    letters: new LetterBoard(),
    shapes: createStreetShapes(site.tools.shapes.cube),
    done: new Set<SurveyedWall>(),
    cloth: new Map(),
  };
  drawHouses(work);
  const roads = drawStreets(work);
  const paint = drawMarkings(work, roads);
  drawParking(work, paint);
  drawPark(work);
  drawBusShelter(work);
  drawSignals(work);
}
