import type { AbbeyContent } from '../../../../content/schemas/abbey';
import type { EastSite } from '../east-tools';
import { addAbbeyParts } from './abbey-kit';
import { createAbbeyMaterials } from './abbey-parts';
import { frameAt, type AbbeyWork } from './abbey-work';
import { drawCathedralFront } from './cathedral-front';
import { drawMeasuredCathedral } from './cathedral-measured';
import { drawCathedralBody } from './cathedral-nave';
import { drawCathedralTower, paintCathedralClock } from './cathedral-towers';
import { drawCloister } from './cloister';
import { drawStLaurenzen } from './laurenzen';
import { Sculptor } from './sculptor';
import { ShapedFaces } from './shaped-faces';

/** The abbey quarter by hand: cathedral, St. Laurenzen and the cloister in the measured city */
export function drawAbbey(site: EastSite, abbey: AbbeyContent): void {
  const { tools } = site;
  const faces = new ShapedFaces();
  const materials = createAbbeyMaterials(tools.kit, tools.random);
  addAbbeyParts(tools.kit, tools.random);
  const work: AbbeyWork = { site, sculptor: new Sculptor(faces, materials), faces };
  const cathedral = frameAt(work, abbey.cathedral);
  drawMeasuredCathedral(work, cathedral, abbey.cathedral);
  const clock = paintCathedralClock();
  drawCathedralTower(work, cathedral, 1, clock);
  drawCathedralTower(work, cathedral, -1, clock);
  drawCathedralFront(work, cathedral);
  drawCathedralBody(work, cathedral);
  drawStLaurenzen(work, abbey.stLaurenzen);
  drawCloister(work, abbey);
  faces.addTo(tools.scene);
}
