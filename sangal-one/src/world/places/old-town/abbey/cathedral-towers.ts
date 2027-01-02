import { CircleGeometry, type MeshStandardMaterial } from 'three';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import { addMesh } from '../../../rendering/meshes';
import type { AbbeyWork } from './abbey-work';
import type { LocalFrame } from './local-frame';
import {
  drawArch,
  drawRailing,
  drawRoundWindow,
  sweep,
  type OutlinePoint,
  type ProfileStep,
} from './profiles';
import { DARK, GOLD, LIGHT, SAND, type Ring } from './sculptor';

export const GREY = 0xd3d1c9;
export const OLD_PATINA = 0x54695f;
const RED = 0xa8322c;
const OPENING = 0x2c2f31;

/** Square with cut corners: half of the wide side, half of the depth, half of the projection and the cut */
export function cornerOutline(wide: number, deep: number, middle: number, cut: number): OutlinePoint[] {
  const outline: OutlinePoint[] = [];
  for (let quarter = 0; quarter < 4; quarter++)
    for (const corner of [
      [-deep + cut, deep],
      [-middle, deep],
      [-middle, wide],
      [middle, wide],
      [middle, deep],
      [deep - cut, deep],
    ] as const) {
      let [along, out] = corner as readonly [number, number];
      for (let i = 0; i < quarter; i++) [along, out] = [out, -along];
      outline.push([along, out]);
    }
  return outline;
}

/** Blue clock face with golden numbers and hands */
export function paintCathedralClock(): MeshStandardMaterial {
  const picture = paintTexture(256, 256, (context) => {
    const circle = (radius: number, color: string): void => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(128, 128, radius, 0, 7);
      context.fill();
    };
    for (const [radius, color] of [
      [128, '#e0b444'],
      [122, '#3f7ea6'],
      [76, '#e0b444'],
      [71, '#14171a'],
      [40, '#d8a93c'],
      [36, '#7a2a1f'],
    ] as const)
      circle(radius, color);
    context.translate(128, 128);
    context.fillStyle = '#f0c552';
    context.font = 'bold 27px Georgia';
    context.textAlign = 'center';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((number, i) => {
      context.save();
      context.rotate((i * Math.PI) / 6);
      context.fillText(number, 0, -86);
      context.restore();
    });
    for (const [angle, length, width] of [
      [-1.05, 66, 12],
      [0.95, 104, 9],
    ] as const) {
      context.save();
      context.rotate(angle);
      context.fillRect(-width / 2, -length, width, length + 14);
      context.restore();
    }
  });
  return createPlacedSurface(picture);
}

function drawClock(
  { site }: AbbeyWork,
  frame: LocalFrame,
  [along, up, out]: readonly [number, number, number],
  clock: MeshStandardMaterial,
): void {
  const face = addMesh(site.tools.scene, new CircleGeometry(2, 40), clock, frame.at(along, up, out));
  face.rotation.y = frame.turn;
  face.castShadow = false;
}

// prettier-ignore
const LOWER_FLOORS: ProfileStep[] = [
  [0.5, 3.6], [0.5, 7.1, GREY], [0.25, 7.4], [0, 7.5], [0, 18.4], [0.12, 18.5, LIGHT], [0.24, 19.6, LIGHT], [0.02, 19.7, LIGHT],
  [0.02, 20.6], [0.22, 20.7, LIGHT], [0.22, 21.3], [0.5, 21.5, LIGHT], [0.95, 21.9, LIGHT], [0.95, 22.35, LIGHT], [0.1, 22.7, DARK],
  [0.05, 25.2], [0.3, 25.4, LIGHT], [0.3, 25.8, LIGHT], [-0.1, 26, DARK], [-0.1, 33.9], [0.06, 34, LIGHT], [0.2, 35.4, LIGHT],
  [-0.06, 35.5, LIGHT], [-0.06, 36.4], [0.2, 36.5, LIGHT], [0.2, 37.2], [0.7, 37.6, LIGHT], [1, 38, LIGHT], [1, 38.35, LIGHT], [-1.6, 38.45, DARK],
];
// prettier-ignore
const BELL_FLOOR: ProfileStep[] = [
  [0.25, 38.3], [0.25, 39.7], [0.05, 40, LIGHT], [0, 40], [0, 48.7], [0.1, 48.8, LIGHT], [0.25, 49.9, LIGHT], [0, 50, LIGHT],
  [0, 50.9], [0.2, 51, LIGHT], [0.2, 51.6], [0.6, 52, LIGHT], [0.95, 52.4, LIGHT], [0.95, 52.8, LIGHT], [-0.7, 53.1, DARK],
];
// prettier-ignore
const CORNER_COLUMN: Ring[] = [[38.4, 0.68], [39.8, 0.68], [39.9, 0.5], [40.2, 0.44], [48.6, 0.38], [48.8, 0.44, LIGHT], [49.9, 0.62, LIGHT], [50, 0.66, LIGHT], [50.9, 0.62, LIGHT]];
// prettier-ignore
const DOME: Ring[] = [[52.9, 4.2], [53.4, 3.75], [53.75, 3.85], [54.2, 4.2], [54.9, 4.38], [55.7, 4.25], [56.5, 3.75], [57.2, 2.95], [57.7, 2.2], [58.1, 1.75], [58.5, 1.6]];
// prettier-ignore
const LANTERN: ProfileStep[] = [[0.4, 58.2], [0.12, 58.9], [0, 59], [0, 61.8], [0.35, 62.3], [0.4, 62.7], [-0.3, 62.95]];
// prettier-ignore
const SPIRE: Ring[] = [[62.7, 1.35], [63.1, 0.98], [63.5, 1.15], [64, 1.32], [64.6, 1.18], [65.2, 0.72], [65.8, 0.36], [66.6, 0.16], [69.4, 0.07]];

/** Floors, corner columns, dome, lantern, ball and cross */
function drawTowerBody(work: AbbeyWork, frame: LocalFrame): void {
  const { sculptor } = work;
  sweep(sculptor, frame, cornerOutline(5.05, 5.35, 2.5, 0.9), LOWER_FLOORS, SAND);
  sweep(sculptor, frame, cornerOutline(3.8, 4.2, 1.75, 1.3), BELL_FLOOR, SAND);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      sculptor.rings(frame.at, [i * 3.72, j * 3.72], CORNER_COLUMN, {
        sides: 10,
        roundness: 2,
        color: LIGHT,
        material: sculptor.materials.stone,
      });
      frame.part('part', [i * 5.75, 39, j * 5.75], [0.55, 1.3, 0.55], LIGHT);
    }
  sculptor.rings(frame.at, [0, 0], DOME, { sides: 32, roundness: 4, color: OLD_PATINA });
  sweep(sculptor, frame, cornerOutline(1.05, 1.25, 0.55, 0.35), LANTERN, 0x4c5650, {
    material: sculptor.materials.sheet,
  });
  sculptor.rings(frame.at, [0, 0], SPIRE, { sides: 16, roundness: 2.6, color: OLD_PATINA });
  sculptor.ball(frame, [0, 68, 0], 0.55);
  frame.part('part', [0, 70.8, 0], [0.13, 3, 0.1], GOLD);
  frame.part('part', [0, 71.1, 0], [2, 0.13, 0.1], GOLD);
  for (const [along, up] of [
    [-0.95, 71.1],
    [0.95, 71.1],
    [0, 72.3],
  ] as const)
    frame.part('augenring', [along, up, 0], [0.42, 0.42, 1], GOLD);
  frame.part('augenring', [0, 71.1, 0], [0.8, 0.8, 1], GOLD);
}

/** One side of a tower: sound openings, gable, clock, and on the front the windows below */
function drawTowerSide(
  work: AbbeyWork,
  side: LocalFrame,
  [isInner, isBack]: readonly [boolean, boolean],
  clock: MeshStandardMaterial,
): void {
  const { sculptor } = work;
  drawRailing(side, 5.5, [38.4, 5.75]);
  drawArch(side, 'laden', [0, 41.1, 3.8], [2, 3.9], [LIGHT, RED]);
  sculptor.gableField(side, [0, 43.6, 3.95], [2.9, 0.9]);
  sculptor.lump(side, [0, 45.3, 3.8], [0.7, 0.6, 0.25], LIGHT);
  for (const i of [-1, 1]) sculptor.lump(side, [i * 0.7, 45.1, 3.8], [0.35, 0.5, 0.2], LIGHT);
  drawRoundWindow(side, [0, 47.5, 3.8], [1.6, 2.1], [LIGHT, 'ladenrund', RED]);
  side.part('arch', [0, 60.3, 1.06], [0.7, 1.25, 1], 0x40484a);
  if (!isInner) {
    drawClock(work, side, [0, 32.1, 5.1], clock);
    side.part('augenring', [0, 32.1, 5], [3.36, 3.36, 0.6], GOLD);
  }
  if (isInner || isBack) return;
  side.part('rund', [0, 27.9, 4.94], [1.7, 1.7, 1.3], LIGHT);
  side.part('part', [0, 26.9, 4.95], [0.4, 1, 0.1], OPENING);
  side.part('rund', [0, 10.4, 5.04], [2, 2.9, 1.2], LIGHT);
  for (const up of [9.3, 12]) side.part('part', [0, up, 5.05], [0.5, 1, 0.1], OPENING);
  sculptor.gableField(side, [0, 13.5, 5.2], [3, 1]);
  side.part('augenring', [0, 16.4, 5.06], [2.2, 3, 1.8], LIGHT);
  side.part('part', [0, 16.6, 5.05], [0.5, 1, 0.1], OPENING);
  side.part('part', [0, 20.4, 5.08], [0.45, 0.9, 0.1], OPENING);
}

/** One of the two towers of the front, `side` is 1 for the right one. */
export function drawCathedralTower(
  work: AbbeyWork,
  cathedral: LocalFrame,
  side: number,
  clock: MeshStandardMaterial,
): void {
  const frame = cathedral.moved(side * 10.85, 0);
  drawTowerBody(work, frame);
  for (let quarter = 0; quarter < 4; quarter++)
    drawTowerSide(
      work,
      frame.moved(0, 0, (quarter * Math.PI) / 2),
      [quarter === (side > 0 ? 3 : 1), quarter === 2],
      clock,
    );
}
