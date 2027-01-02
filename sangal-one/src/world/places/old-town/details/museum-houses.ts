import { TorusGeometry } from 'three';
import { BodyCollector } from '../../../building-kit/body-collector';
import { WallFrame } from '../../../building-kit/wall-frame';
import { createPlacedSurface } from '../../../rendering/materials';
import type { OldTownLandmarksContent } from '../../../../content/schemas/old-town-landmarks';
import type { EastSite } from '../east-tools';
import { wallsOfHouse } from '../surveyed-houses';
import { sized } from './body-pose';

const WHITE = 0xe6e8e8;
const GREY = 0x918a7c;
const WOOD = 0x6b5a4a;
const GLASS = 0xb5bfc4;
const STONE = 0xa39c8e;
const FLOORS = 5;

function drawOfficeFloors(frame: WallFrame, count: number, step: number): void {
  const { length, height } = frame;
  const floor = (height - 4.9) / FLOORS;
  for (let storey = 0; storey < FLOORS; storey++) {
    const up = 5 + storey * floor;
    frame.part('part', [0, up + 0.55, 0.1], [length, 0.95, 0.16], 0x34486b);
    frame.part('part', [0, up + 1.1, 0.2], [length, 0.14, 0.24], WHITE);
    frame.part('part', [0, up + floor - 0.05, 0.2], [length, 0.16, 0.24], WHITE);
    for (let i = 0; i < count; i++)
      frame.part(
        'pane',
        [(i + 0.5) * step - length / 2, up + 1.15 + (floor - 1.2) / 2, 0.06],
        [step * 0.94, floor - 1.25, 1],
        0xb9c6d0,
      );
  }
}

/** Business house at the Broderbrunnen: dark ground floor, bands of windows, blue parapets */
export function drawBusinessHouse({ tools, batch }: EastSite, houseId: string): void {
  for (const [x, z, endX, endZ, base, eave, , , isRaised] of wallsOfHouse(tools.survey, houseId)) {
    const frame = new WallFrame(batch, { from: { x, z }, to: { x: endX, z: endZ }, base, eave });
    const { length, height } = frame;
    if (isRaised || length < 1.2) continue;
    const count = Math.max(1, Math.round(length / 1.7));
    const step = length / count;
    frame.part('part', [0, 2.3, 0.02], [length, 4.6, 0.1], 0x23272a);
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) * step - length / 2;
      frame.part('pane', [along, 2.35, 0.05], [step * 0.9, 3.9, 1], 0x8d989e);
      frame.part('trim', [along - step / 2, 2.3, 0.12], [0.1, 4.5, 0.12], 0x15181a);
    }
    frame.part('part', [0, 4.75, 0.4], [length + 0.3, 0.5, 0.5], WHITE);
    frame.part('part', [0, height - 0.2, 0.5], [length + 0.5, 0.5, 0.6], WHITE);
    drawOfficeFloors(frame, count, step);
    for (let i = 0; i <= count; i++)
      frame.part(
        'part',
        [i * step - length / 2, 5 + (height - 5) / 2, 0.26],
        [0.14, height - 5, 0.24],
        WHITE,
      );
  }
}

function drawMuseumWindows(frame: WallFrame, along: number, hasDoor: boolean): void {
  if (!hasDoor) {
    frame.part('pane', [along, 0.95, 0.53], [1.1, 0.6, 1], 0x555c60);
    frame.part('pane', [along, 3.95, 0.07], [1.4, 2.4, 1], GLASS);
    frame.part('frame', [along, 3.95, 0.06], [1.4, 2.4, 1.3], GREY);
    frame.part('sash', [along, 3.95, 0.06], [1.4, 2.4, 1], WOOD);
    frame.part('part', [along, 5.5, 0.3], [1.9, 0.24, 0.34], GREY);
  }
  frame.part('arch', [along, 8.75, 0.07], [1.9, 2.05, 1], GLASS);
  frame.part('ring', [along, 8.75, 0.05], [1.95, 2.05, 1.5], GREY);
  for (const side of [-0.48, 0, 0.48]) frame.part('trim', [along + side, 8.6, 0.1], [0.08, 3.5, 0.06], WOOD);
  frame.part('trim', [along, 9.5, 0.1], [1.85, 0.12, 0.06], WOOD);
  frame.part('part', [along, 10.75, 0.36], [0.45, 0.7, 0.3], 0xa59e8f);
  frame.part('part', [along, 6.85, 0.34], [2.3, 0.24, 0.34], GREY);
  for (const side of [-0.55, 0.55]) {
    frame.part('pane', [along + side, 12.85, 0.07], [0.8, 1.9, 1], GLASS);
    frame.part('frame', [along + side, 12.85, 0.06], [0.8, 1.9, 1.2], GREY);
    frame.part('sash', [along + side, 12.85, 0.06], [0.8, 1.9, 1], WOOD);
  }
  if (frame.height > 17.2)
    for (const side of [-0.55, 0.55]) {
      frame.part('pane', [along + side, 16.9, 0.14], [0.75, 1.2, 1], 0xa5afb4);
      frame.part('frame', [along + side, 16.9, 0.13], [0.75, 1.2, 1], 0xb9ae98);
    }
}

/** Portal with columns, steps and the white lace sculpture above it */
function addPortal(bodies: BodyCollector, frame: WallFrame): void {
  bodies.moveTo(frame.at(0, 0, 0), frame.turn);
  for (const side of [-1, 1])
    bodies
      .add('cube', GREY, [side * 1.6, 0.75, 0.45], sized(0.95, 1.9, 0.9))
      .add('post', STONE, [side * 1.6, 3.3, 0.45], sized(0.55, 3.2, 0.55))
      .add('cube', GREY, [side * 1.6, 5, 0.45], sized(0.8, 0.3, 0.8));
  bodies
    .add('cube', GREY, [0, 5.45, 0.45], sized(4.5, 0.55, 1))
    .add('cube', STONE, [0, 5.85, 0.5], sized(4.9, 0.24, 1.25));
  for (let j = 0; j < 4; j++)
    bodies.add('cube', 0xa8a295, [0, 0.1 + j * 0.17, 1.5 - j * 0.3], sized(2.6, 0.18, 0.9));
  frame.part('arch', [0, 2.75, 0.12], [2.1, 2.15, 1], 0xd9b25a);
  frame.part('ring', [0, 2.75, 0.08], [2.15, 2.15, 2], STONE);
  frame.part('part', [0, 2.1, 0.16], [0.1, 2.8, 0.06], 0x3a3632);
  frame.part('part', [0, 3.45, 0.16], [2.1, 0.14, 0.08], 0x3a3632);
  for (let i = 0; i < 5; i++) {
    const angle = i * 0.55 - 1.1;
    const up = 6.75 + 0.25 * Math.cos(angle * 2);
    const pose = { size: [1, 0.85, 1] as const, turn: angle * 0.3, pitch: 0.25 };
    bodies.add(new TorusGeometry(0.5, 0.07, 4, 14), 0xf2f1ec, [angle * 1.1, up, 0.55 + 0.1 * (i % 2)], pose);
    bodies.add(new TorusGeometry(0.24, 0.06, 4, 10), 0xf2f1ec, [angle * 1.1, up, 0.6 + 0.1 * (i % 2)], pose);
  }
}

/** Textilmuseum «Palazzo Rosso»: brick red with grey stone, light attic, portal */
export function drawTextileMuseum(
  { tools, batch }: EastSite,
  { houseId, doorX }: OldTownLandmarksContent['textileMuseum'],
): void {
  const light = createPlacedSurface(tools.kit.plasters.get(16, false), 0xd8cdb4);
  const bodies = new BodyCollector(tools.bodies);
  for (const [x, z, endX, endZ, , eave, , , isRaised] of wallsOfHouse(tools.survey, houseId)) {
    const frame = new WallFrame(batch, { from: { x, z }, to: { x: endX, z: endZ }, base: 3, eave });
    const { length, height } = frame;
    if (isRaised || length < 2.4) continue;
    const count = Math.max(1, Math.round(length / 3.15));
    const step = length / count;
    const hasDoor = Math.abs(length - 4) < 0.1 && Math.abs((x + endX) / 2 - doorX) < 1;
    frame.part('part', [0, 0.6, 0.3], [length + 0.1, 2.4, 0.4], 0x8a8376);
    frame.part('part', [0, 1.85, 0.4], [length + 0.2, 0.2, 0.5], GREY);
    for (const up of [0.5, 1.05]) frame.part('trim', [0, up - 0.2, 0.5], [length, 0.05, 0.05], 0x67624f);
    frame.part('part', [0, 6.3, 0.28], [length + 0.2, 0.42, 0.4], GREY);
    frame.part('part', [0, 11.2, 0.24], [length + 0.16, 0.34, 0.36], GREY);
    frame.face(light, [-length / 2, length / 2], [15.4, Math.max(15.8, height)], 0.1, [length / 3, 1.3]);
    frame.part('part', [0, 14.55, 0.2], [length + 0.1, 0.5, 0.3], GREY);
    frame.part('part', [0, 15.25, 0.95], [length + 0.9, 0.42, 1.1], GREY);
    const consoles = Math.round(length / 0.75);
    for (let i = 0; i < consoles; i++)
      frame.part(
        'part',
        [((i + 0.5) * length) / consoles - length / 2, 14.85, 0.75],
        [0.24, 0.42, 0.7],
        0xa59e8f,
      );
    frame.part('part', [0, height - 0.15, 0.5], [length + 0.5, 0.4, 0.7], 0xb5ab95);
    for (let i = 0; i < count; i++) drawMuseumWindows(frame, (i + 0.5) * step - length / 2, hasDoor);
    if (hasDoor) addPortal(bodies, frame);
  }
  bodies.addTo(tools.scene, tools.kit.materials.painted);
}
