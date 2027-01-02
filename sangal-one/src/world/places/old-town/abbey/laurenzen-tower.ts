import type { MeshStandardMaterial } from 'three';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import type { AbbeyWork } from './abbey-work';
import { cornerOutline } from './cathedral-towers';
import {
  drawFinial,
  drawPinnacle,
  LAURENZEN_DARK as DARK_STONE,
  LAURENZEN_STONE as STONE,
} from './laurenzen-ornaments';
import type { LocalFrame } from './local-frame';
import { drawPointedWindow, sweep, type OutlinePoint, type ProfileStep } from './profiles';
import { GOLD } from './sculptor';

const GREEN = 0x83bba0;

// prettier-ignore
const SHAFT: ProfileStep[] = [
  [0.45, 0.8], [0.45, 4.2], [0.2, 4.5, DARK_STONE], [0.2, 14], [0.05, 14.3, DARK_STONE], [0, 26.8], [0.25, 27, DARK_STONE],
  [0.25, 27.5], [0, 27.7, DARK_STONE], [0, 39], [0.3, 39.3, DARK_STONE], [0.7, 39.9, DARK_STONE], [0.7, 40.2], [0.55, 40.3],
  [0.55, 41.1], [0.7, 41.2, DARK_STONE], [0.7, 41.4, DARK_STONE], [0.4, 41.4, DARK_STONE], [0.4, 40.2], [-1.5, 40.2, DARK_STONE],
];
// prettier-ignore
const CLOCK_FLOOR: ProfileStep[] = [[0, 40.2], [0, 42.6], [0.12, 42.7, DARK_STONE], [0.12, 42.9, DARK_STONE], [-1, 44.4, DARK_STONE]];
// prettier-ignore
const OCTAGON: ProfileStep[] = [[0.12, 42.5], [0.12, 46.9], [0, 47.2, DARK_STONE], [0, 53.6], [0.16, 53.7, DARK_STONE], [0.16, 54, DARK_STONE], [-0.4, 54.1]];
// prettier-ignore
const SPIRE: ProfileStep[] = [[-0.05, 53.9], [-2.18, 71.2], [-2.02, 71.3], [-2.02, 71.7], [-2.3, 71.8], [-2.9, 76]];

const EIGHT_CORNERS: OutlinePoint[] = Array.from({ length: 8 }, (_, i): OutlinePoint => {
  const angle = ((i + 0.5) * Math.PI) / 4;
  return [2.98 * Math.cos(angle), 2.98 * Math.sin(angle)];
});

/** Golden clock face with a frame, numbers as strokes and two hands */
function paintLaurenzenClock(): MeshStandardMaterial {
  const picture = paintTexture(128, 128, (context, fill) => {
    fill(0, 0, 128, 128, '#cdb680');
    context.strokeStyle = '#c8932c';
    context.lineWidth = 7;
    context.strokeRect(4, 4, 120, 120);
    context.beginPath();
    context.arc(64, 64, 54, 0, 7);
    context.stroke();
    context.translate(64, 64);
    for (let i = 0; i < 12; i++) {
      context.rotate(Math.PI / 6);
      fill(-3, -48, 6, 13, '#4a3517');
    }
    context.rotate(-1.05);
    fill(-4, -30, 8, 36, '#3a2a12');
    context.rotate(2);
    fill(-3, -44, 6, 50, '#3a2a12');
  });
  return createPlacedSurface(picture);
}

/** One of the four sides of the square tower: windows, gallery, clock and corner pinnacle */
function drawTowerSide(
  work: AbbeyWork,
  [tower, side]: readonly [LocalFrame, LocalFrame],
  quarter: number,
  clock: MeshStandardMaterial,
): void {
  for (const along of [-1.55, 1.55]) drawPointedWindow(side, [along, 33.6, 4.35], [1.9, 5.6]);
  for (let i = 0; i < 11; i++) side.part('part', [(i - 5) * 0.62, 38.1, 4.42], [0.16, 1.3, 0.18], DARK_STONE);
  side.part('part', [0, 38.85, 4.4], [7, 0.2, 0.3], DARK_STONE);
  for (let i = 0; i < 14; i++)
    side.part('trim', [(i - 6.5) * 0.66, 40.75, 5.06], [0.34, 0.4, 0.06], DARK_STONE);
  drawPointedWindow(side, [0, 23.4, 4.35], [1.1, 3]);
  drawPointedWindow(side, [0, 10.5, 4.45], [1.3, 4]);
  const corner = (along: number, up: number) => side.at(along, 45.2 + up * 1.05, 2.94);
  work.site.batch.quad(clock, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], 1, 1);
  const pinnacle = tower.moved(3.05 * (quarter % 2 ? 1 : -1), 3.05 * (quarter < 2 ? 1 : -1));
  drawPinnacle(work, pinnacle, [0, 41, 0], [7, 0.75, 2.6]);
}

/** One of the eight sides of the octagon: window, small gable and pinnacle */
function drawOctagonSide(work: AbbeyWork, tower: LocalFrame, eighth: number): void {
  const side = tower.moved(0, 0, (eighth * Math.PI) / 4);
  drawPointedWindow(side, [0, 50.3, 2.75], [1.15, 4.9]);
  side.polygon(work.sculptor.materials.stone, STONE, [
    [-1.12, 53.5, 2.86],
    [1.12, 53.5, 2.86],
    [0, 56.6, 2.7],
  ]);
  for (const end of [-1, 1])
    side.part('part', [end * 0.56, 55.05, 2.78], [3.25, 0.18, 0.34], DARK_STONE, -end * 1.22);
  side.part('auge', [0, 54.5, 2.9], [0.5, 0.5, 1], 0x777d80);
  drawFinial(work, side, [0, 56.5, 2.72], 0.8);
  drawPinnacle(work, tower.moved(0, 0, ((eighth + 0.5) * Math.PI) / 4), [0, 47, 3.05], [8, 0.42, 2.2]);
}

/** Tower: shaft, gallery, clock floor, octagon and spire */
export function drawLaurenzenTower(work: AbbeyWork, tower: LocalFrame): void {
  const { sculptor } = work;
  sweep(sculptor, tower, [cornerOutline(4.35, 4.5, 3.5, 0.1), SHAFT], STONE);
  sweep(sculptor, tower, [cornerOutline(3.4, 3.45, 2.6, 0.05), CLOCK_FLOOR], STONE);
  sweep(sculptor, tower, [EIGHT_CORNERS, OCTAGON], STONE);
  sweep(sculptor, tower, [EIGHT_CORNERS, SPIRE], GREEN, { material: sculptor.materials.sheet });
  sculptor.ball(tower, [0, 76.3, 0], 0.4);
  tower.part('part', [0, 77.4, 0], [0.07, 2, 0.07], 0x3b4340);
  tower.part('part', [0.35, 78, 0], [0.9, 0.35, 0.04], GOLD);
  const clock = paintLaurenzenClock();
  for (let quarter = 0; quarter < 4; quarter++)
    drawTowerSide(work, [tower, tower.moved(0, 0, (quarter * Math.PI) / 2)], quarter, clock);
  for (let eighth = 0; eighth < 8; eighth++) drawOctagonSide(work, tower, eighth);
}
