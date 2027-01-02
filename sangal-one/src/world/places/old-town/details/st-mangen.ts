import type { MeshStandardMaterial } from 'three';
import { BodyCollector } from '../../../building-kit/body-collector';
import { WallFrame } from '../../../building-kit/wall-frame';
import { paintTexture } from '../../../rendering/canvas-texture';
import { createPlacedSurface } from '../../../rendering/materials';
import type { StMangen } from '../../../../content/schemas/old-town-landmarks';
import type { EastSite, SurveyedWall } from '../east-tools';
import { wallsOfHouse } from '../surveyed-houses';
import { sized } from './body-pose';

const HAND = 0xe2bd5c;
const GOLD = 0xd9b04e;
const GLASS = 0xaab4b8;
const FRAME = 0xb0a999;
const LEAD = 0xefece2;
const TOWER_EAVE_M = 30;

/** Red clock face with golden numbers, open in the middle */
function paintClock(): MeshStandardMaterial {
  const picture = paintTexture(512, 512, (context) => {
    context.clearRect(0, 0, 512, 512);
    context.translate(256, 256);
    const circle = (radius: number, color: string): void => {
      context.fillStyle = color;
      context.beginPath();
      context.arc(0, 0, radius, 0, 7);
      context.fill();
    };
    circle(254, '#d8b45a');
    circle(244, '#a8392b');
    context.lineWidth = 5;
    context.strokeStyle = '#d8b45a';
    context.beginPath();
    context.arc(0, 0, 150, 0, 7);
    context.stroke();
    context.globalCompositeOperation = 'destination-out';
    circle(146, '#000');
    context.globalCompositeOperation = 'source-over';
    context.fillStyle = '#f0d27c';
    context.font = 'bold 62px Georgia';
    context.textAlign = 'center';
    for (const number of 'XII I II III IV V VI VII VIII IX X XI'.split(' ')) {
      context.fillText(number, 0, -175, 64);
      context.rotate(Math.PI / 6);
    }
  });
  const clock = createPlacedSurface(picture);
  clock.alphaTest = 0.5;
  return clock;
}

/** White tower with red clock faces on every side */
function drawTowerSide(frame: WallFrame, clock: MeshStandardMaterial, isRaised: boolean): void {
  const at = (height: number): number => height - frame.base;
  frame.face(clock, [-1.95, 1.95], [at(26.55), at(30.45)], 0.12, [1, 1]);
  frame.part('rund', [0, at(28.5), 0.08], [1.3, 1.2, 1], 0xb9b2a4);
  frame.part('laden', [0, at(28.5), 0.1], [1.3, 1.2, 1], 0x6f726c);
  frame.part('part', [0.22, at(28.95), 0.24], [0.14, 1.5, 0.05], HAND, -0.5);
  frame.part('part', [-0.42, at(28.2), 0.24], [0.17, 1, 0.05], HAND, 1);
  frame.part('part', [0, at(28.5), 0.26], [0.3, 0.3, 0.06], HAND);
  frame.part('part', [0, at(25.6), 0.14], [frame.length + 0.26, 0.34, 0.3], 0x8b877c);
  frame.part('part', [0, at(21.2), 0.05], [frame.length + 0.1, 0.14, 0.12], 0xcfcabd);
  frame.part('rund', [0, at(31.95), 0.05], [0.62, 0.62, 1], 0xa9a294);
  frame.part('laden', [0, at(31.95), 0.07], [0.62, 0.62, 1], 0x6c6f6a);
  for (const side of [-1, 1]) {
    const roofLength = ((frame.length * 0.5) / Math.cos(0.72)) * 0.98;
    frame.part(
      'part',
      [side * frame.length * 0.26, at(32.35), 0.3],
      [roofLength, 0.24, 0.55],
      0x5a6159,
      -side * 0.72,
    );
    frame.part('part', [side * (frame.length / 2 - 0.05), at(30.75), 0.34], [0.6, 0.22, 0.6], 0x5a6159);
  }
  if (!isRaised) frame.part('arch', [0, at(17), 0.05], [0.55, 0.9, 1], 0x3a3f42);
}

function drawNaveWindow(frame: WallFrame, along: number, up: number, height: number): void {
  frame.part('rund', [along, up, 0.05], [1.35, height, 1.2], FRAME);
  frame.part('arch', [along, up, 0.07], [1.3, height, 1], GLASS);
  for (const side of [-0.22, 0.22])
    frame.part('trim', [along + side, up - 0.1, 0.1], [0.05, height * 1.75, 0.05], LEAD);
  for (const share of [-0.5, -0.1, 0.3])
    frame.part('trim', [along, up + share * height, 0.1], [1.25, 0.05, 0.05], LEAD);
}

/** Canopy over the west door */
function drawCanopy({ tools, batch }: EastSite, frame: WallFrame): void {
  for (const side of [-1, 1]) {
    frame.part('part', [side * 1.45, 1.75, 1.75], [0.26, 3.1, 0.26], 0xbcb5a5);
    frame.part('part', [side * 1.45, 3.25, 1.8], [0.4, 0.2, 0.4], 0xa9a294);
  }
  frame.part('part', [0, 3.5, 1.9], [3.7, 0.3, 1.95], 0xc9c2b2);
  frame.part('part', [0, 0.08, 2.2], [4, 0.24, 2.2], 0x9b968b);
  batch.triangle(tools.kit.materials.whiteWall, [
    frame.at(-1.85, 3.65, 1.85),
    frame.at(1.85, 3.65, 1.85),
    frame.at(0, 4.6, 1.85),
  ]);
  for (const side of [-1, 1])
    frame.part('part', [side * 0.95, 4.2, 2], [2.2, 0.14, 2.05], 0x6b5a50, -side * 0.475);
  frame.part('tor', [0, 1.6, 0.1], [1.7, 2.6, 1], 0x5d4634);
  frame.part('rund', [0, 9.6, 0.05], [1, 1.1, 1], FRAME);
  frame.part('arch', [0, 9.6, 0.07], [1, 1.1, 1], GLASS);
}

/** Nave: slim round-arched windows without piers */
function drawNaveSide(site: EastSite, frame: WallFrame, wall: SurveyedWall): void {
  const [x, z, endX, endZ, , eave, ridge, , isRaised] = wall;
  const isGable = Math.hypot(x - endX, z - endZ) > 10 && x < -80;
  const count = isGable ? 2 : Math.max(1, Math.round(frame.length / 5));
  const step = frame.length / count;
  const height = Math.min(2.1, frame.height * 0.2);
  if (frame.length > 3 && frame.height > 6.5 && !isRaised)
    for (let i = 0; i < count; i++)
      drawNaveWindow(frame, (i + 0.5) * step - frame.length / 2, isGable ? 4.9 : frame.height * 0.5, height);
  if (frame.length > 2) frame.part('part', [0, 0.25, 0.1], [frame.length + 0.05, 0.9, 0.16], 0xb7b1a4);
  if (frame.length > 2 && ridge - eave < 3)
    frame.part('part', [0, frame.height - 0.15, 0.25], [frame.length + 0.2, 0.3, 0.35], 0xd6d1c4);
  if (isGable) drawCanopy(site, frame);
}

/** Ball and cock on the spire, and small golden balls on the corners of the tower */
function drawWeathercock({ tools }: EastSite, { houseId, weathercock: { x, z, turn } }: StMangen): void {
  const bodies = new BodyCollector(tools.bodies, [x, 0, z], turn);
  bodies
    .limb([0, 46.6, 0], [0, 49.4, 0], 0.06, 0x6b6a5c, 0.03)
    .add('ball', GOLD, [0, 47.4, 0], sized(0.62))
    .add('ball', GOLD, [0, 48.2, 0], sized(0.3))
    .add('ball', GOLD, [0.05, 49.5, 0], sized(0.8, 0.34, 0.08))
    .add('ball', GOLD, [0.42, 49.75, 0], sized(0.24, 0.26, 0.08))
    .add('cone', GOLD, [-0.45, 49.75, 0], { size: [0.4, 0.6, 0.06], roll: 0.7 });
  for (const [wallX, wallZ, endX, endZ, , eave] of wallsOfHouse(tools.survey, houseId))
    if (eave > TOWER_EAVE_M)
      bodies.moveTo([0, 0, 0]).add('ball', GOLD, [(wallX + endX) / 2, 34.2, (wallZ + endZ) / 2], sized(0.34));
  bodies.addTo(tools.scene, tools.kit.materials.painted);
}

/** St. Mangen: white tower, red clock faces, canopy on the west gable. */
export function drawStMangen(site: EastSite, church: StMangen): void {
  const clock = paintClock();
  for (const wall of wallsOfHouse(site.tools.survey, church.houseId)) {
    const [x, z, endX, endZ, base, eave, , , isRaised] = wall;
    const frame = new WallFrame(site.batch, { from: { x, z }, to: { x: endX, z: endZ }, base, eave });
    if (eave > TOWER_EAVE_M) drawTowerSide(frame, clock, !!isRaised);
    else drawNaveSide(site, frame, wall);
  }
  drawWeathercock(site, church);
}
