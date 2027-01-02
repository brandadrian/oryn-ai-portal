import { drawNr10, drawNr12, drawNr14, drawNr16 } from './north-east';
import { drawNr4, drawRyser } from './north-end';
import { drawNr18 } from './north-nr18';
import { drawNr20 } from './north-nr20';
import { drawNr22, drawNr24 } from './north-west';
import type { PhotoKit } from './photo-kit';

/** North side of the market square, from the west */
export function drawNorthSide(kit: PhotoKit): void {
  for (const draw of [
    drawNr24,
    drawNr22,
    drawNr20,
    drawNr18,
    drawNr16,
    drawNr14,
    drawNr12,
    drawNr10,
    drawNr4,
    drawRyser,
  ])
    draw(kit);
}
