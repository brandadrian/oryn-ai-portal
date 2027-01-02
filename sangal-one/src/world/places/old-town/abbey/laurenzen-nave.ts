import type { Material } from 'three';
import type { AbbeyWork } from './abbey-work';
import { drawOrnamentalGable, drawPinnacle, EDGE, RAIL } from './laurenzen-ornaments';
import type { LocalFrame } from './local-frame';
import { drawArch, drawPointedWindow } from './profiles';

const PATINA = 0x6f8f80;
const BAY_M = 5.31;
const WEST_END = -33.4;

/** Nave: seven gables on the south side, five on the north side */
function drawNaveGables(work: AbbeyWork, church: LocalFrame, glaze: Material): void {
  for (const [side, along, count] of [
    [-1, -14.98, 7],
    [1, -3.35, 5],
  ] as const)
    for (let i = 0; i < count; i++) {
      const out = WEST_END + (i + 0.5) * BAY_M;
      if (side > 0 && out > -6) continue;
      const gable = church.moved(along, out, (side * Math.PI) / 2);
      drawOrnamentalGable(work, gable, {
        along: 0,
        up: 20,
        halfWidth: 1.75,
        height: 3.2,
        depth: 3.3,
        roof: glaze,
      });
      drawPointedWindow(gable, [0, 18.1, 0], [1.15, 2.9], 0xb0a894);
      if (i) gable.part('part', [-side * 2.65, 18, 0.1], [0.14, 4, 0.14], RAIL);
    }
  church.part('part', [-9.15, 26.15, -14.8], [0.35, 0.25, 37.2], PATINA);
}

/** Side buildings with four gables each */
function drawSideBuildings(work: AbbeyWork, church: LocalFrame, tiles: Material): void {
  for (const [side, along, bays, height] of [
    [-1, -26.45, [-25.2, -19.4, -13.5, -7.6], 3],
    [1, 7.72, [-24.3, -18.6, -13, -7.4], 2.7],
  ] as const) {
    const bottom = side < 0 ? 2.9 : 2.4;
    for (const out of bays) {
      const gable = church.moved(along, out, (side * Math.PI) / 2);
      drawOrnamentalGable(work, gable, {
        along: 0,
        up: 13.1,
        halfWidth: 2.8,
        height,
        depth: 4.4,
        roof: tiles,
      });
      drawPointedWindow(gable, [0, 9.4, 0], [1.5, 5], 0xa39b88);
      drawArch(gable, 'arch', [0, bottom + 1.7, 0], [1.4, 2.6], [0xa39b88, 0xc8d0d4]);
    }
    const [first, second, third, last] = bays;
    const wall = church.moved(along, (first + last) / 2, (side * Math.PI) / 2);
    wall.part('part', [0, 6.2, 0.06], [25, 0.24, 0.3], EDGE);
    wall.part('part', [0, bottom + 0.1, 0.06], [25, 0.9, 0.3], EDGE);
    for (const end of [-1, 1]) {
      wall.part('part', [end * 11.9, 8, -0.2], [1, 10.4, 0.7], 0xaaa28e);
      drawPinnacle(work, wall, [end * 11.9, 13.2, -0.2], [1.9, 0.8, 2]);
    }
    for (const [from, to] of [
      [first, second],
      [second, third],
      [third, last],
    ] as const)
      wall.part('part', [(side * (first + last - (from + to))) / 2, 8, 0.1], [0.14, 10, 0.14], RAIL);
  }
}

/** West sides of the side buildings with a large gate */
function drawSideFronts(church: LocalFrame): void {
  for (const [out, turn] of [
    [-29.1, Math.PI],
    [-2.98, 0],
  ] as const) {
    const front = church.moved(-23.9, out, turn);
    drawPointedWindow(front, [0, 9.3, 0], [1.7, 3.8], EDGE);
    drawArch(front, turn ? 'tor' : 'arch', [0, 4.6, 0], [2.6, 3.2], [EDGE]);
    front.part('part', [0, 6.5, 0.06], [5.2, 0.22, 0.3], EDGE);
  }
  for (const out of [-30.6, 0.4])
    drawPointedWindow(church.moved(-21.3, out, -Math.PI / 2), [0, 9.3, 0], [1.6, 3.8], EDGE);
}

/** Gables of the nave and of the side buildings */
export function drawLaurenzenNave(
  work: AbbeyWork,
  church: LocalFrame,
  [glaze, tiles]: readonly [Material, Material],
): void {
  drawNaveGables(work, church, glaze);
  drawSideBuildings(work, church, tiles);
  drawSideFronts(church);
}
