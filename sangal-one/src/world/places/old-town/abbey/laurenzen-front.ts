import type { AbbeyWork } from './abbey-work';
import {
  drawFinial,
  drawPinnacle,
  EDGE,
  LAURENZEN_DARK as DARK_STONE,
  LAURENZEN_STONE as STONE,
} from './laurenzen-ornaments';
import type { LocalFrame } from './local-frame';
import { drawPointedWindow, drawRoundWindow } from './profiles';

const GABLE_SLOPE = Math.atan2(6, 5.9);

/** Portal with its pointed gable and two pinnacles */
function drawPortal(work: AbbeyWork, front: LocalFrame): void {
  front.part('part', [0, 5.1, 0.3], [4, 4.6, 0.6], STONE);
  front.polygon(work.sculptor.materials.stone, STONE, [
    [-2.1, 6.6, 0.72],
    [2.1, 6.6, 0.72],
    [0, 11, 0.72],
  ]);
  front.part('spitztor', [0, 5.1, 0.76], [2.5, 2.45, 1]);
  front.part('spitzrahmen', [0, 5.1, 0.7], [2.5, 1.72, 1.4], EDGE);
  drawRoundWindow(front, [0, 8.9, 0.72], [0.8, 0.8], [DARK_STONE]);
  for (const side of [-1, 1]) {
    front.part('part', [side * 1.05, 8.85, 0.6], [4.95, 0.22, 0.5], DARK_STONE, -side * 1.126);
    drawPinnacle(work, front, [side * 2.2, 2.8, 0.6], [5.6, 0.5, 1.6]);
  }
  drawFinial(work, front, [0, 11, 0.6]);
  front.part('part', [0, 2.9, 0.9], [5, 0.5, 1.6], 0xa9a292);
}

/** Buttress with a saint on it */
function drawButtress(work: AbbeyWork, front: LocalFrame, along: number, top: number): void {
  for (const [up, height, depth] of [
    [4.3, 4, 1.7],
    [8.3, 4.4, 1.3],
    [(10.5 + top) / 2, top - 10.5, 0.8],
  ] as const) {
    front.part('part', [along, up, depth / 2], [1.15, height, depth], STONE);
    front.part('part', [along, up + height / 2 + 0.06, depth / 2], [1.3, 0.2, depth + 0.1], DARK_STONE);
  }
  work.sculptor.figure(front, [along, 7.1, 1.55], 2.5, 0xb79a68);
  front.part('part', [along, 6.8, 1.55], [0.7, 0.5, 0.7], DARK_STONE);
  front.part('part', [along, 10.2, 1.5], [0.9, 0.55, 0.9], DARK_STONE);
  if (top > 14) {
    front.part('part', [along, 17.6, 0.2], [1.2, 2.2, 0.9], STONE);
    front.polygon(work.sculptor.materials.stone, DARK_STONE, [
      [along - 0.7, 18.6, 0.7],
      [along + 0.7, 18.6, 0.7],
      [along, 19.8, 0.7],
    ]);
    drawFinial(work, front, [along, 19.6, 0.2]);
  }
  const [x, , z] = front.at(along, 0, 0.9);
  work.site.tools.addObstacle({ x, z }, 0.8);
}

/** One half of the west front: stepped gable edge, aisle with window and door, two buttresses */
function drawFrontHalf(work: AbbeyWork, front: LocalFrame, side: number): void {
  for (let i = 0; i < 9; i++) {
    const share = (i + 0.5) / 9;
    front.part('part', [side * 5.6 * share, 25.3 - 5.75 * share, 0.08], [0.2, 0.8, 0.2], EDGE);
  }
  front.part('part', [side * 2.9, 23.2, -0.1], [8.5, 0.35, 0.9], EDGE, -side * GABLE_SLOPE);
  const aisle = side * 8.6;
  drawPointedWindow(front, [aisle + side * 0.2, 9.4, 0], [1.7, 3.9]);
  front.part('part', [aisle, 6.3, 0.06], [5.2, 0.24, 0.3], DARK_STONE);
  if (side > 0) {
    front.part('spitztor', [aisle, 4.6, 0.06], [1.4, 1.65, 1]);
    front.part('spitzrahmen', [aisle, 4.6, 0], [1.4, 1.16, 1], DARK_STONE);
  } else drawPointedWindow(front, [aisle, 4.6, 0], [1, 2]);
  front.part('part', [side * 8.7, 15, -0.1], [6, 0.3, 0.8], EDGE, -side * 0.4);
  drawButtress(work, front, side * 5.1, 16.6);
  drawButtress(work, front, side * 11.6, 12.2);
}

/** West front: tracery window, portal with pointed gable, buttresses with saints */
export function drawLaurenzenWestFront(work: AbbeyWork, church: LocalFrame): void {
  const front = church.moved(-9.15, -33.4, Math.PI);
  drawPointedWindow(front, [0, 13.2, 0.05], [3.5, 9], DARK_STONE, 'spitzgross');
  drawPointedWindow(front, [0, 21.4, 0.05], [0.75, 2.1]);
  drawPortal(work, front);
  for (const side of [-1, 1]) drawFrontHalf(work, front, side);
  drawFinial(work, front, [0, 26.5, 0], 1.3);
}

export function drawLaurenzenEastGable(work: AbbeyWork, church: LocalFrame): void {
  const gable = church.moved(-9.6, 3.87);
  drawPointedWindow(gable, [-0.4, 12.6, 0], [2.9, 8], DARK_STONE, 'spitzgross');
  drawPointedWindow(gable, [0.2, 21.6, 0], [0.8, 2.1]);
  for (const side of [-1, 1])
    gable.part('part', [side * 2.9 + 0.45, 23.2, -0.1], [8.5, 0.35, 0.9], EDGE, -side * GABLE_SLOPE);
  drawFinial(work, gable, [0.45, 26.5, 0], 1.3);
}
