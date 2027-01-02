import type { MuehleggContent } from '../../../content/schemas/muehlegg';
import { drawChimney, drawEngineHouse, drawGableWall } from './gable-wall';
import { drawFront } from './hall-front';
import { drawRoof } from './hall-roof';
import { drawInside } from './hall-inside';
import { drawCanopy, drawLongSide } from './hall-side';
import { drawNeighbour } from './neighbour';
import type { Site } from './site';
import { drawStairs } from './stairs';
import { drawFittings, drawSquare } from './square';

const CORNER: [number, number] = [44.8, 260.5];
const TURN = -0.985;

/** Hall «Bangor»: the long side runs along s and w goes out onto the square, the front is across */
export function drawValleyHall(site: Site, content: MuehleggContent): void {
  const hall = {
    site,
    long: site.south.place(...CORNER, TURN),
    front: site.south.place(...CORNER, TURN - Math.PI / 2),
  };
  drawRoof(hall);
  drawFront(hall, content.labels.hall);
  drawLongSide(hall);
  drawCanopy(hall);
  drawFittings(hall);
  drawGableWall(hall, content.labels.gable);
  drawChimney(hall);
  drawEngineHouse(hall, content.machineHouse, CORNER);
  drawNeighbour(hall);
  drawInside(hall);
  drawStairs(site, content.walkways);
  drawSquare(hall);
}
