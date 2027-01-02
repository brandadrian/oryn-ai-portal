import type { BodyCollector } from '../../../building-kit/body-collector';
import { BodyCollector as Collector } from '../../../building-kit/body-collector';
import { addGrain, paintTexture, type Context, type Fill } from '../../../rendering/canvas-texture';
import { createSurface } from '../../../rendering/materials';
import type { Random } from '../../../../shared/random';
import type { Position } from '../../../../shared/geometry';
import type { BearSquare } from '../../../../content/schemas/old-town-landmarks';
import type { EastSite } from '../east-tools';
import { layOnGround } from './ground-surface';
import { sized } from './body-pose';

const ROSE_OFFSET = -7;
const ROSE_HEIGHT_M = 0.06;
const FUR = 0x79756d;
const DARK_FUR = 0x6a665e;

function paintCircle(context: Context, radius: number, color: string): void {
  context.fillStyle = color;
  context.beginPath();
  context.arc(512, 512, radius, 0, 7);
  context.fill();
}

function paintRings(context: Context): void {
  paintCircle(context, 510, '#b9b7b0');
  for (let radius = 505; radius > 430; radius -= 26)
    for (let angle = 0; angle < 7; angle += 0.11) {
      context.strokeStyle = '#8a877f';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(512, 512, radius, angle, angle + 0.1);
      context.stroke();
    }
  paintCircle(context, 428, '#857c72');
  context.globalAlpha = 0.35;
  for (let radius = 420; radius > 60; radius -= 17) {
    context.strokeStyle = '#6f675d';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(512, 512, radius, 0, 7);
    context.stroke();
  }
  context.globalAlpha = 1;
}

function paintStar(context: Context, fill: Fill): void {
  context.translate(512, 512);
  for (let i = 0; i < 8; i++) {
    const length = i % 2 ? 250 : 330;
    context.fillStyle = '#5e4338';
    context.beginPath();
    context.moveTo(-13, 70);
    context.lineTo(-19, length - 60);
    context.lineTo(0, length);
    context.lineTo(19, length - 60);
    context.lineTo(13, 70);
    context.fill();
    context.rotate(Math.PI / 4);
  }
  context.fillStyle = '#6b4438';
  context.font = 'bold 74px Georgia';
  context.textAlign = 'center';
  for (const letter of 'NOSW') {
    context.fillText(letter, 0, -350);
    context.rotate(Math.PI / 2);
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  paintCircle(context, 74, '#5e4338');
  paintCircle(context, 62, '#4c443e');
  context.translate(512, 512);
  for (let i = 0; i < 8; i++) {
    fill(-3, -60, 6, 120, '#5e4338');
    context.rotate(Math.PI / 8);
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
}

function paintCompassRose(random: Random) {
  const picture = paintTexture(1024, 1024, (context, fill) => {
    fill(0, 0, 1024, 1024, '#b9b7b0');
    paintRings(context);
    paintStar(context, fill);
    addGrain(context, 20, random);
  });
  return layOnGround(createSurface(picture, 0xe4e2de), ROSE_OFFSET);
}

/** Compass rose in the ground: 24 slices, the outer half of each as two triangles */
function drawCompassRose(
  { tools, batch }: EastSite,
  { x: middleX, z: middleZ, radius }: BearSquare['compassRose'],
): void {
  const rose = paintCompassRose(tools.random);
  const corner = (share: number, angle: number): Position => [
    middleX + share * radius * Math.cos(angle),
    ROSE_HEIGHT_M,
    middleZ + share * radius * Math.sin(angle),
  ];
  const picture = (share: number, angle: number) => [
    0.5 + share * 0.5 * Math.cos(angle),
    0.5 - share * 0.5 * Math.sin(angle),
  ];
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 2; j++) {
      const [from, to] = [(i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2];
      const [inner, outer] = [j / 2, (j + 1) / 2];
      batch.triangle(
        rose,
        [corner(inner, from), corner(outer, from), corner(outer, to)],
        [...picture(inner, from), ...picture(outer, from), ...picture(outer, to)],
      );
      if (j)
        batch.triangle(
          rose,
          [corner(inner, from), corner(outer, to), corner(inner, to)],
          [...picture(inner, from), ...picture(outer, to), ...picture(inner, to)],
        );
    }
}

/** The bear walks to the right with its head lowered */
function addBear(bear: BodyCollector): void {
  bear
    .add('ball', FUR, [-0.05, 1.72, 0], sized(1.25, 0.78, 0.72))
    .add('ball', FUR, [-0.42, 1.74, 0], sized(0.78, 0.82, 0.74))
    .add('ball', FUR, [0.35, 1.8, 0], sized(0.78, 0.84, 0.68))
    .add('ball', FUR, [0.68, 1.78, 0], { size: [0.62, 0.56, 0.48], roll: -0.4 })
    .add('ball', FUR, [0.9, 1.66, 0], sized(0.46, 0.42, 0.42))
    .add('ball', DARK_FUR, [1.11, 1.58, 0], { size: [0.32, 0.22, 0.24], roll: -0.25 });
  for (const side of [-1, 1]) {
    bear.add('ball', FUR, [0.84, 1.88, side * 0.16], sized(0.14, 0.16, 0.08));
    bear
      .limb([-0.5, 1.6, side * 0.2], [-0.56 + side * 0.12, 1.14, side * 0.22], 0.17, FUR, 0.12)
      .limb([0.38, 1.6, side * 0.2], [0.4 - side * 0.13, 1.14, side * 0.2], 0.15, FUR, 0.11);
    bear
      .add('ball', DARK_FUR, [-0.48 + side * 0.12, 1.1, side * 0.22], sized(0.36, 0.16, 0.24))
      .add('ball', DARK_FUR, [0.5 - side * 0.13, 1.1, side * 0.2], sized(0.34, 0.16, 0.22));
  }
}

function drawBear({ tools }: EastSite, { x, z, turn }: BearSquare['bear']): void {
  const ground = tools.groundAt(x, z);
  const bear = new Collector(tools.bodies, [x, ground, z], turn);
  bear
    .add('cube', 0xb5b1a8, [0, 0.42, 0], sized(1.25, 0.84, 0.98))
    .add('cube', 0x8e897f, [0, 0.03, 0], sized(1.34, 0.1, 1.06));
  bear.moveTo([x - 0.05, ground - 0.68, z], turn, 1.42);
  addBear(bear);
  bear.addTo(tools.scene, tools.kit.materials.painted);
  tools.addObstacle({ x: x - 0.4, z: z - 0.2 }, 0.75);
  tools.addObstacle({ x: x + 0.4, z: z + 0.1 }, 0.75);
}

/** Two curved benches on the edge of the rose */
function drawBenches(
  { tools }: EastSite,
  { compassRose: { x: middleX, z: middleZ }, benches }: BearSquare,
): void {
  const seats = new Collector(tools.bodies);
  for (const [from, to] of benches.arcs) {
    const pieces = 7;
    for (let i = 0; i < pieces; i++) {
      const angle = from + ((to - from) * (i + 0.5)) / pieces;
      const x = middleX + benches.radius * Math.cos(angle);
      const z = middleZ + benches.radius * Math.sin(angle);
      if (tools.isInsideHouse(x, z)) continue;
      const ground = tools.groundAt(x, z);
      const length = (benches.radius * (to - from)) / pieces;
      seats
        .add('cube', 0xb2aea5, [x, ground + 0.2, z], sized(0.5, 0.4, length * 1.03, -angle))
        .add('cube', 0x8a6a4a, [x, ground + 0.44, z], sized(0.54, 0.07, length * 1.01, -angle));
      tools.addObstacle({ x, z }, 0.4);
    }
  }
  seats.addTo(tools.scene, tools.kit.materials.painted);
}

/** Bärenplatz: compass rose in the ground, the bear on its plinth, round benches. */
export function drawBearSquare(site: EastSite, square: BearSquare): void {
  drawCompassRose(site, square.compassRose);
  drawBear(site, square.bear);
  drawBenches(site, square);
}
