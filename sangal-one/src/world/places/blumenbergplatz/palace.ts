import { ConeGeometry } from 'three';
import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import { BodyCollector } from '../../building-kit/body-collector';
import type { WallFrame } from '../../building-kit/wall-frame';
import { paintTexture } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import { bodyShapes } from '../body-shapes';
import { wallsOfMeasuredHouse } from '../measured-walls';
import { drawWindow, readWall, roofTopAt, type HouseSite } from './house-walls';
import { DARK } from './street-site';

type Palace = BlumenbergplatzContent['houses']['palace'];

const RED = 0x6b2a28;
const STONE = 0xdcd8cc;
const PLINTH = 0x8c9186;
const FRAME = 0x3c2422;
const GLASS = 0xb9a9a4;
const FRONT_M = 15;
const LANTERN = { green: 0x2f463c, fallbackM: 26 };

/** Shop windows, doors and the windows above them on the front of the base */
function drawBase(site: HouseSite, frame: WallFrame): void {
  const { length } = frame;
  const shopWindows = site.tools.kit.materials.shopWindows;
  frame.part('part', [0, 3.45, 0.06], [length, 6.9, 0.14], PLINTH);
  for (const along of [-7.3, -4.75, -2.35, 2.35, 4.75, 7.3])
    frame.part('part', [along, 3.4, 0.16], [0.42, 6.8, 0.22], 0x9ca094);
  for (const along of [-5.95, -3.55, 3.55, 5.95]) {
    if (shopWindows[4]) frame.face(shopWindows[4], [along - 0.9, along + 0.9], [0.55, 2.75], 0.16, [0.6, 1]);
    frame.part('part', [along, 2.82, 0.18], [1.95, 0.12, 0.12], FRAME);
    frame.part('part', [along, 0.48, 0.18], [1.95, 0.12, 0.16], FRAME);
    for (const side of [-0.92, 0.92]) frame.part('part', [along + side, 1.65, 0.18], [0.08, 2.3, 0.1], FRAME);
    drawWindow(frame, [along, 5.35], [1.45, 2.1], { stone: 0xa9ad9f, sash: RED });
    frame.part('sash', [along, 5.35, 0.16], [1.45, 2.1, 1], RED);
    frame.part('pane', [along, 5.35, 0.15], [1.45, 2.1, 1], GLASS);
  }
  for (const along of [-0.75, 0.75]) {
    frame.part('part', [along, 1.35, 0.18], [1.35, 2.6, 0.12], 0x4a2220);
    if (shopWindows[5]) frame.face(shopWindows[5], [along - 0.52, along + 0.52], [0.5, 2.4], 0.26, [0.4, 1]);
  }
  for (const along of [-1.3, 0, 1.3]) {
    frame.part('pane', [along, 5.35, 0.15], [1.05, 2.1, 1], GLASS);
    frame.part('sash', [along, 5.35, 0.16], [1.05, 2.1, 1], RED);
  }
}

/** Ribbed band with white cubes and the canopy with the name */
function drawBand(frame: WallFrame, name: string): void {
  frame.part('part', [0, 3.72, 0.24], [frame.length, 0.95, 0.18], 0x777c72);
  for (let along = -7.2; along < 7.3; along += 0.24)
    frame.part('trim', [along, 3.72, 0.34], [0.1, 0.9, 0.05], 0x9da196);
  for (const along of [-7.3, -4.75, 4.75, 7.3])
    frame.part('part', [along, 3.72, 0.4], [0.5, 0.62, 0.2], 0xe9e7dd);
  frame.part('part', [0, 3.25, 1.05], [5.2, 0.34, 1.8], 0x2f2523);
  const sign = createPlacedSurface(
    paintTexture(512, 64, (context, fill) => {
      fill(0, 0, 512, 64, '#2f2523');
      context.fillStyle = '#f6f2e6';
      context.font = 'italic bold 50px "Brush Script MT","Snell Roundhand",cursive,Georgia';
      context.textAlign = 'center';
      context.fillText(name, 256, 48, 440);
    }),
  );
  frame.face(sign, [-2.5, 2.5], [3.1, 3.72], 1.99);
}

/** Upper floors with the balcony in the middle and a relief above it */
function drawUpperFloors(frame: WallFrame): void {
  const { length, height } = frame;
  frame.part('part', [0, 6.95, 0.22], [length + 0.2, 0.26, 0.46], STONE);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++)
      drawWindow(frame, [(j - 2) * 2.75, 8.85 + i * 3.05], [1.35, 1.95], {
        stone: STONE,
        sash: RED,
        hasHood: i < 2,
        blinds: 0.35,
      });
  frame.part('part', [0, 13.35, 0.18], [length + 0.1, 0.22, 0.38], STONE);
  frame.part('part', [0, height - 0.2, 0.3], [length + 0.4, 0.4, 0.7], 0x5b463a);
  frame.part('part', [0, 10.6, 0.55], [3.6, 0.16, 1.15], STONE);
  for (let bar = 0; bar < 16; bar++)
    frame.part('trim', [(bar / 15 - 0.5) * 3.5, 11.1, 1.08], [0.03, 0.95, 0.03], DARK);
  frame.part('part', [0, 11.6, 1.08], [3.6, 0.06, 0.06], DARK);
  for (const side of [-1.75, 1.75]) frame.part('part', [side, 11.1, 0.6], [0.05, 1, 1], DARK);
  frame.part('part', [0, 13, 0.12], [1.1, 0.36, 0.12], 0xc7c2b2);
}

/** Upright lit letters at the north east corner */
function drawUprightName(frame: WallFrame, name: string): void {
  const letters = createPlacedSurface(
    paintTexture(128, 768, (context) => {
      context.clearRect(0, 0, 128, 768);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = 'bold 124px Arial';
      Array.from(name).forEach((letter, i) => {
        context.fillStyle = '#b32a25';
        context.fillText(letter, 70, 68 + i * 126, 112);
        context.fillStyle = '#fbf8ee';
        context.fillText(letter, 62, 64 + i * 126, 112);
      });
    }),
  );
  letters.alphaTest = 0.5;
  const edge = frame.length / 2 - 0.15;
  for (const [shift, near, far] of [
    [0.1, 1.45, 0.35],
    [-0.1, 0.35, 1.45],
  ] as const) {
    const along = edge + shift;
    frame.batch.quad(letters, [
      frame.at(along, 7.3, near),
      frame.at(along, 7.3, far),
      frame.at(along, 14.2, far),
      frame.at(along, 14.2, near),
    ]);
  }
  frame.part('part', [edge, 10.75, 0.9], [0.12, 6.9, 1], 0xc9c5b8);
  for (const up of [7.4, 10.7, 14.1])
    frame.part('part', [frame.length / 2 - 0.12, up, 0.8], [0.06, 0.06, 1.5], DARK);
}

function drawSide(frame: WallFrame, { eave, isRaised }: { eave: number; isRaised: boolean }): void {
  const { length, height } = frame;
  const columns = Math.max(1, Math.round(length / 2.7));
  const floors = isRaised ? 1 : Math.max(1, Math.round((height - 1) / 3.2));
  const floorHeight = (height - 1) / floors;
  for (let i = 0; i < floors; i++)
    for (let j = 0; j < columns; j++)
      if (length > 2.6)
        drawWindow(
          frame,
          [((j + 0.5) * length) / columns - length / 2, 0.9 + floorHeight * (i + 0.55)],
          [Math.min(1.25, (length / columns) * 0.5), Math.min(1.8, floorHeight * 0.6)],
          { stone: STONE, sash: RED, blinds: 0.3 },
        );
  frame.part('part', [0, height - 0.15, 0.24], [length + 0.2, 0.34, 0.55], eave < 13 ? 0xcfccc2 : 0x5b463a);
  if (!isRaised) frame.part('part', [0, 0.3, 0.05], [length, 1.2, 0.14], PLINTH);
}

/** Palace: grey front with dark red windows, base with a canopy and the name */
export function drawPalace(site: HouseSite, palace: Palace): void {
  for (const measured of wallsOfMeasuredHouse(site.city, palace.houseId)) {
    const wall = readWall(site.batch, measured);
    const { frame, base, eave } = wall;
    const isFront = Math.abs(frame.length - FRONT_M) < 0.4 && base < 6;
    if (frame.length < 2 || frame.height < 3) continue;
    const roofEdge = Math.max(
      ...[-0.6, -1.2, -2].map((out) => {
        const [x, , z] = frame.at(0, 0, out);
        return roofTopAt(site.city, x, z);
      }),
    );
    // A step in the roof
    if (!isFront && roofEdge < eave - 2) continue;
    if (isFront) {
      drawBase(site, frame);
      drawBand(frame, palace.sign);
      drawUpperFloors(frame);
      drawUprightName(frame, palace.upright);
    } else drawSide(frame, wall);
  }
  drawLantern(site, palace.lantern);
}

/** Dark green lantern on the roof, with a pyramid roof */
function drawLantern(site: HouseSite, [x, z]: readonly [number, number]): void {
  let y = roofTopAt(site.city, x, z);
  if (y < 0) y = LANTERN.fallbackM;
  const green = LANTERN.green;
  const lantern = new BodyCollector(bodyShapes(), [x, y - 0.9, z], 0.82);
  lantern
    .add('cube', green, [0, 0.7, 0], { size: [3.9, 1.5, 3.9] })
    .add('cube', 0x8a8174, [0, 1.9, 0], { size: [3.3, 1.2, 3.3] })
    .add('cube', green, [0, 2.55, 0], { size: [4.1, 0.16, 4.1] });
  for (const side of [-1, 1])
    for (const step of [-1, 0, 1])
      lantern
        .add('cube', green, [side * 1.66, 1.9, step * 1.5], { size: [0.16, 1.2, 0.16] })
        .add('cube', green, [step * 1.5, 1.9, side * 1.66], { size: [0.16, 1.2, 0.16] });
  lantern
    .add(new ConeGeometry(2.95, 1.5, 4).rotateY(Math.PI / 4), 0x7a5d4e, [0, 3.38, 0])
    .limb([0, 4, 0], [0, 5, 0], 0.04, green);
  lantern.addTo(site.scene, site.tools.kit.materials.painted);
}
