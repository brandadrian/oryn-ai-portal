import { MeshStandardMaterial, Path, Shape } from 'three';
import type { Random } from '../../../../shared/random';
import type { BuildingKit } from '../../../building-kit/building-kit';
import { paintTexture, type Context, type Fill } from '../../../rendering/canvas-texture';
import {
  createArchPath,
  createArchShape,
  createCircle,
  createEyeRing,
  createFrame,
  createLeadGlass,
  createLintel,
  createWindowShape,
  drawPointed,
  paintSmallPanes,
} from './abbey-parts';

const STONE_TRACERY = '#c9c0ac';

function paintCircleOfTracery(context: Context, [x, y]: readonly [number, number], radius: number): void {
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.stroke();
  for (let quarter = 0; quarter < 4; quarter++) {
    context.beginPath();
    context.arc(
      x + radius * 0.45 * Math.cos((quarter * Math.PI) / 2),
      y + radius * 0.45 * Math.sin((quarter * Math.PI) / 2),
      radius * 0.42,
      0,
      7,
    );
    context.lineWidth = 4;
    context.stroke();
    context.lineWidth = 7;
  }
}

/** Gothic tracery with `lights` lancets */
const paintTracery =
  (lights: number) =>
  (context: Context, fill: Fill, width: number, height: number): void => {
    context.strokeStyle = '#10161c66';
    context.lineWidth = 1;
    for (let i = -height; i < width; i += 11) {
      context.beginPath();
      context.moveTo(i, 0);
      context.lineTo(i + height, height);
      context.moveTo(i + height, 0);
      context.lineTo(i, height);
      context.stroke();
    }
    context.strokeStyle = STONE_TRACERY;
    context.lineWidth = 7;
    const [y, light] = [height * 0.44, width / lights];
    for (let i = 1; i < lights; i++) fill(i * light - 3.5, y - light * 0.2, 7, height, STONE_TRACERY);
    for (let i = 0; i < lights; i++) {
      context.beginPath();
      context.moveTo(i * light, y);
      context.quadraticCurveTo(
        i * light + light * 0.1,
        y - light * 0.5,
        i * light + light / 2,
        y - light * 0.8,
      );
      context.quadraticCurveTo((i + 1) * light - light * 0.1, y - light * 0.5, (i + 1) * light, y);
      context.stroke();
    }
    if (lights > 2)
      for (const side of [-1, 1])
        paintCircleOfTracery(context, [width / 2 + side * width * 0.24, y - light * 1.25], width * 0.15);
    paintCircleOfTracery(
      context,
      [width / 2, lights > 2 ? height * 0.17 : height * 0.22],
      width * (lights > 2 ? 0.17 : 0.22),
    );
    context.fillStyle = '#8f897a';
    for (let row = y + 30; row < height; row += height * 0.13) context.fillRect(0, row, width, 2);
  };

const createSlats = (): MeshStandardMaterial =>
  new MeshStandardMaterial({
    roughness: 0.8,
    map: paintTexture(32, 64, (_context, fill) => {
      fill(0, 0, 32, 64, '#c8c8c8');
      for (let y = 0; y < 64; y += 4) fill(0, y, 32, 1.5, '#4a4a4a');
      fill(15, 0, 2, 64, '#777');
    }),
  });

/** Wooden door with carved panels */
const createDoorWood = (random: Random): MeshStandardMaterial =>
  new MeshStandardMaterial({
    roughness: 0.7,
    map: paintTexture(128, 256, (context, fill) => {
      fill(0, 0, 128, 256, '#a8692c');
      for (let i = 0; i < 60; i++) fill(random() * 128, 0, 1, 256, '#7a461822');
      context.strokeStyle = '#5c3413';
      context.lineWidth = 4;
      for (const x of [8, 70])
        for (const [y, height] of [
          [36, 54],
          [100, 44],
          [154, 90],
        ] as const) {
          context.strokeRect(x, y, 50, height);
          context.beginPath();
          context.arc(x + 25, y + height / 2, 14, 0, 7);
          context.stroke();
        }
      fill(62, 0, 4, 256, '#3e2410');
    }),
  });

/** Iron gate with golden rings */
const createGate = (): MeshStandardMaterial =>
  new MeshStandardMaterial({
    roughness: 0.5,
    metalness: 0.2,
    map: paintTexture(128, 256, (context, fill) => {
      fill(0, 0, 128, 256, '#191a1a');
      context.strokeStyle = '#caa03e';
      context.lineWidth = 5;
      for (let y = 0; y < 256; y += 32)
        for (let x = 0; x < 128; x += 32) {
          context.beginPath();
          context.arc(x + 16, y + 16, 15, 0, 7);
          context.stroke();
        }
      for (let x = 16; x < 128; x += 32) fill(x - 1, 0, 3, 256, '#77766f');
    }),
  });

/** Window, door and frame shapes of the cathedral and St. Laurenzen, added to the parts of the building kit. */
export function addAbbeyParts(kit: BuildingKit, random: Random): void {
  const slats = createSlats();
  const wood = createDoorWood(random);
  const { plain, pane } = kit.materials;
  Object.assign(kit.parts, {
    hochfenster: [
      createWindowShape(createArchShape(1, 5.3), 1, 5.3),
      createLeadGlass(96, 512, paintSmallPanes),
    ],
    hochrahmen: [createFrame(createArchShape(1.5, 5.8), createArchPath(1, 5.3), 0.2), plain],
    spitzfenster: [
      createWindowShape(drawPointed(1, 2.7, new Shape()), 1, 2.7),
      createLeadGlass(128, 346, paintTracery(2)),
    ],
    spitzrahmen: [
      createFrame(drawPointed(1.44, 3.14, new Shape()), drawPointed(1, 2.7, new Path()), 0.16, 3),
      plain,
    ],
    spitzgross: [
      createWindowShape(drawPointed(1, 2.7, new Shape()), 1, 2.7),
      createLeadGlass(256, 691, paintTracery(4)),
    ],
    laden: [createWindowShape(createArchShape(1, 1.9), 1, 1.9), slats],
  });
  Object.assign(kit.parts, {
    ladenrund: [createCircle(0.5, 24), slats],
    sturz: [createLintel(), plain],
    rund: [createFrame(createArchShape(1.3, 2.2), createArchPath(1, 1.9), 0.16), plain],
    nische: [createWindowShape(createArchShape(1, 1.9), 1, 1.9), plain],
    auge: [createCircle(0.5, 20), pane],
    augenring: [createEyeRing(), plain],
    tor: [createWindowShape(createArchShape(1, 1.9), 1, 1.9), wood],
    spitztor: [createWindowShape(drawPointed(1, 1.9, new Shape()), 1, 1.9), wood],
    gitter: [createWindowShape(createArchShape(1, 1.9), 1, 1.9), createGate()],
  });
}
