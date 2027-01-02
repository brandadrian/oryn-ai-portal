import type { Material } from 'three';
import { BodyCollector } from '../../../building-kit/body-collector';
import { WallFrame } from '../../../building-kit/wall-frame';
import type { UbsPalace } from '../../../../content/schemas/old-town-landmarks';
import type { EastSite } from '../east-tools';
import { wallsOfHouse } from '../surveyed-houses';
import { sized } from './body-pose';
import { withinMoved } from './collector-turns';

// Sandstone, portico and groups of copper figures
const COPPER = 0x5d9a84;
const DARK_COPPER = 0x4a8271;
const SAND = 0xb3ab9b;
const DARK_SAND = 0xa39b8b;
const GLASS = 0xaab4ba;
const LIGHT_GLASS = 0xb6c0c6;
const ROOF_METAL = 0x5d6a62;
const RAIL = 0x3f4a46;
const FOOT_M = 2.9;
const MIDDLE_LENGTH_M = 14;

/** Copper group of figures on a plinth */
function addFigureGroup(bodies: BodyCollector): void {
  bodies.add('cube', SAND, [0, 0.15, 0], sized(2.6, 0.3, 1));
  bodies
    .add('ball', DARK_COPPER, [0, 0.9, 0], sized(1, 1.3, 0.5))
    .add('ball', COPPER, [0, 1, 0.2], sized(0.7, 0.9, 0.3));
  for (const side of [-1, 1])
    bodies
      .limb([side * 0.7, 0.5, 0.1], [side * 0.62, 1.5, 0], 0.26, COPPER, 0.2)
      .add('ball', COPPER, [side * 0.6, 1.95, 0.05], sized(0.3, 0.36, 0.32))
      .limb([side * 0.7, 0.6, 0.1], [side * 1.2, 0.45, 0.45], 0.2, DARK_COPPER, 0.13)
      .limb([side * 0.8, 1.5, 0], [side * 1.25, 1.9, 0.1], 0.09, COPPER, 0.06)
      .limb([side * 0.5, 1.5, 0.05], [side * 0.2, 1.6, 0.3], 0.08, COPPER, 0.06);
  bodies.add('ball', DARK_COPPER, [0, 1.75, 0], sized(0.5, 0.5, 0.35));
}

/** Narrow corner: one column of windows on every 2.4 m */
function drawCorner(frame: WallFrame): void {
  for (const [up, height] of [
    [2.9, 1.6],
    [8.2, 1.7],
  ] as const) {
    frame.part('arch', [0, up, 0.07], [1, height, 1], GLASS);
    frame.part('ring', [0, up, 0.04], [1.03, height, 1.3], DARK_SAND);
  }
  frame.part('pane', [0, 12.1, 0.06], [0.95, 2.1, 1], LIGHT_GLASS);
  frame.part('frame', [0, 12.1, 0.05], [0.95, 2.1, 1], DARK_SAND);
}

function drawBay(frame: WallFrame, along: number, isMiddle: boolean): void {
  frame.part('arch', [along, 2.9, 0.07], [1.6, 1.68, 1], GLASS);
  frame.part('ring', [along, 2.9, 0.03], [1.64, 1.68, 1.3], DARK_SAND);
  frame.part('trim', [along, 2.9, 0.1], [0.08, 3.1, 0.06], 0x4a4642);
  frame.part('trim', [along, 3.4, 0.1], [1.55, 0.08, 0.06], 0x4a4642);
  frame.part('arch', [along, 8.2, 0.07], [1.55, 1.78, 1], LIGHT_GLASS);
  frame.part('ring', [along, 8.2, 0.05], [1.6, 1.78, 1.6], DARK_SAND);
  frame.part('trim', [along, 8.2, 0.1], [0.08, 3.3, 0.06], 0xe9e5da);
  frame.part('trim', [along, 8.9, 0.1], [1.5, 0.08, 0.06], 0xe9e5da);
  frame.part('part', [along, 6.35, 0.5], [1.9, 0.5, 0.3], DARK_SAND);
  frame.part('part', [along, 10.15, 0.3], [0.4, 0.6, 0.2], SAND);
  frame.part('pane', [along, 12.1, 0.06], [1.45, 2.1, 1], LIGHT_GLASS);
  frame.part('frame', [along, 12.1, 0.05], [1.45, 2.1, 1], DARK_SAND);
  frame.part('sash', [along, 12.1, 0.05], [1.45, 2.1, 1]);
  frame.part('hood', [along, 13.35, 0.05], [1.5, 1.3, 1.2], DARK_SAND);
  if (isMiddle) {
    frame.part('arch', [along, 16.7, 0.08], [1.7, 1.5, 1], LIGHT_GLASS);
    frame.part('ring', [along, 16.7, 0.06], [1.75, 1.5, 1.5], DARK_SAND);
  } else {
    frame.part('part', [along, 16, 1], [1.9, 2.5, 1.1], SAND);
    frame.part('pane', [along, 16.1, 1.04], [1.1, 1.7, 1], GLASS);
    frame.part('sash', [along, 16.1, 1.03], [1.1, 1.7, 1]);
    frame.part('part', [along, 17.4, 1.15], [2.3, 0.25, 1.3], DARK_SAND);
    frame.part('part', [along, 17.7, 1], [1.4, 0.4, 1.1], ROOF_METAL);
  }
}

function drawFront(frame: WallFrame, slate: Material, isMiddle: boolean): void {
  const { length, height } = frame;
  const count = Math.max(1, Math.round(length / (isMiddle ? 4.4 : 3.3)));
  const step = length / count;
  if (!isMiddle) frame.face(slate, [-length / 2, length / 2], [14.7, height - 0.1], 0.2, [length / 2.2, 1.5]);
  frame.part('part', [0, height, 0.45], [length + 0.3, 0.34, 0.7], isMiddle ? DARK_SAND : ROOF_METAL);
  for (let i = 0; i <= count; i++) {
    const along = Math.max(-length / 2 + 0.35, Math.min(length / 2 - 0.35, i * step - length / 2));
    frame.part('part', [along, 9.75, 0.24], [0.56, 8.3, 0.3], SAND);
    frame.part('part', [along, 13.4, 0.34], [0.74, 0.45, 0.42], DARK_SAND);
    frame.part('part', [along, 5.85, 0.34], [0.74, 0.5, 0.42], DARK_SAND);
    if (isMiddle) frame.part('part', [along, 16.4, 0.24], [0.6, 3.2, 0.3], SAND);
  }
  for (let i = 0; i < count; i++) drawBay(frame, (i + 0.5) * step - length / 2, isMiddle);
}

/** Portico with four pairs of columns, gable piece, copper groups */
function addPortico({ tools }: EastSite, bodies: BodyCollector, frame: WallFrame): void {
  const columns = [-5.6, -1.95, 1.95, 5.6];
  for (const along of columns) {
    bodies.moveTo(frame.at(along, 0, 4.55), frame.turn);
    bodies.add('cube', DARK_SAND, [0, 0.65, 0], sized(1.95, 1.5, 1.05));
    for (const side of [-0.48, 0.48])
      bodies
        .add('post', SAND, [side, 1.52, 0], sized(0.84, 0.26, 0.84))
        .add('post', 0x9a6c5e, [side, 3.15, 0], sized(0.62, 3.2, 0.62))
        .add('cube', SAND, [side, 4.85, 0], sized(0.86, 0.3, 0.86));
  }
  bodies.moveTo(frame.at(0, 0, 0), frame.turn);
  bodies
    .add('cube', SAND, [0, 5.35, 2.7], sized(13.4, 0.75, 5))
    .add('cube', DARK_SAND, [0, 5.83, 2.75], sized(13.9, 0.22, 5.4))
    .add('cube', SAND, [0, 6.85, 5.1], sized(13.3, 0.16, 0.36))
    .add('cube', SAND, [0, 6.02, 5.1], sized(13.3, 0.16, 0.36));
  for (let i = 0; i < 40; i++)
    bodies.add('post', DARK_SAND, [-6.4 + i * 0.33, 6.43, 5.1], sized(0.16, 0.7, 0.16));
  for (const along of [-6.5, -1.95, 1.95, 6.5])
    bodies.add('cube', SAND, [along, 6.5, 5.1], sized(0.55, 1.1, 0.5));
  for (let j = 0; j < 3; j++)
    bodies.add('cube', 0xa8a295, [0, 0.1 + j * 0.16, 5.9 - j * 0.35], sized(9.5, 0.16, 1));
  for (const along of columns) {
    const [x, , z] = frame.at(along, 0, 4.55);
    tools.addObstacle({ x, z }, 0.9);
  }
  const { height } = frame;
  bodies
    .add('cube', SAND, [0, height + 0.9, -0.3], sized(5, 1.8, 1.2))
    .add('column', DARK_SAND, [0, height + 1.8, -0.3], { size: [5.2, 1.2, 2.4], pitch: Math.PI / 2 });
  withinMoved(bodies, frame.at(0, height + 2.3, 0.1), frame.turn, 1.5, () => {
    addFigureGroup(bodies);
  });
  for (const along of [-6, 6])
    withinMoved(bodies, frame.at(along, height + 0.15, 0.15), frame.turn, 1.05, () => {
      addFigureGroup(bodies);
    });
}

/** Railing around the flat top of the tower */
function addTowerRailing(bodies: BodyCollector, corners: UbsPalace['towerCorners']): void {
  bodies.moveTo([0, 0, 0]);
  corners.forEach(([x, z], i) => {
    const [nextX, nextZ] = corners[(i + 1) % corners.length] ?? [x, z];
    bodies
      .limb([x, 30.9, z], [x, 32.6, z], 0.1, RAIL, 0.04)
      .add('ball', DARK_COPPER, [x, 32.5, z], sized(0.3))
      .limb([x, 31.6, z], [nextX, 31.6, nextZ], 0.05, RAIL)
      .limb([x, 30.95, z], [nextX, 30.95, nextZ], 0.16, RAIL);
    const bars = Math.round(Math.hypot(x - nextX, z - nextZ) / 0.5);
    for (let bar = 1; bar < bars; bar++) {
      const [barX, barZ] = [x + ((nextX - x) * bar) / bars, z + ((nextZ - z) * bar) / bars];
      bodies.limb([barX, 30.9, barZ], [barX, 31.9, barZ], 0.03, RAIL, 0.015);
    }
  });
}

function drawLowerFloors(frame: WallFrame): void {
  const { length } = frame;
  frame.part('part', [0, 0.3, 0.22], [length + 0.1, 1.4, 0.34], 0x8e877a);
  frame.part('part', [0, 5.35, 0.34], [length + 0.2, 0.5, 0.5], DARK_SAND);
  frame.part('part', [0, 14.4, 0.75], [length + 0.5, 0.55, 0.9], DARK_SAND);
  frame.part('part', [0, 13.9, 0.35], [length + 0.2, 0.5, 0.45], SAND);
  for (let up = 1.4; up < 5; up += 0.58) frame.part('trim', [0, up, 0.03], [length, 0.06, 0.06], 0x857e70);
}

/** UBS palace at the Multertor. */
export function drawUbsPalace(site: EastSite, palace: UbsPalace): void {
  const bodies = new BodyCollector(site.tools.bodies);
  let corner = 0;
  for (const [x, z, endX, endZ, , eave, , , isRaised] of wallsOfHouse(site.tools.survey, palace.houseId)) {
    const frame = new WallFrame(site.batch, { from: { x, z }, to: { x: endX, z: endZ }, base: FOOT_M, eave });
    const isMiddle = Math.abs(frame.length - MIDDLE_LENGTH_M) < 0.1;
    if (isRaised) continue;
    drawLowerFloors(frame);
    if (frame.length < 2.5) {
      corner += frame.length;
      if (frame.length > 0.6 && corner > 2.4) {
        corner = 0;
        drawCorner(frame);
      }
      continue;
    }
    drawFront(frame, site.tools.slate, isMiddle);
    if (isMiddle) addPortico(site, bodies, frame);
  }
  addTowerRailing(bodies, palace.towerCorners);
  bodies.addTo(site.tools.scene, site.tools.kit.materials.painted);
}
