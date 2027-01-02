import type { AbbeyBuilding } from '../../../../content/schemas/abbey';
import { frameAt, type AbbeyWork } from './abbey-work';
import { drawLaurenzenEastGable, drawLaurenzenWestFront } from './laurenzen-front';
import { createLaurenzenSurfaces, drawMeasuredLaurenzen } from './laurenzen-measured';
import { drawLaurenzenNave } from './laurenzen-nave';
import { drawLaurenzenTower } from './laurenzen-tower';

/** St. Laurenzen: measured walls and roofs, gables, west front and tower by hand */
export function drawStLaurenzen(work: AbbeyWork, building: AbbeyBuilding): void {
  const { tools } = work.site;
  const church = frameAt(work, building);
  const surfaces = createLaurenzenSurfaces(work.site);
  drawMeasuredLaurenzen(work, surfaces, building);
  drawLaurenzenNave(work, church, [surfaces.glaze, tools.roofTints[0] ?? tools.flatRoof]);
  drawLaurenzenWestFront(work, church);
  drawLaurenzenEastGable(work, church);
  drawLaurenzenTower(work, church);
}
