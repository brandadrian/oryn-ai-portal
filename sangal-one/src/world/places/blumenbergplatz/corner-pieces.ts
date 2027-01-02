import type { BlumenbergplatzContent } from '../../../content/schemas/blumenbergplatz';
import { BodyCollector } from '../../building-kit/body-collector';
import { paintTexture } from '../../rendering/canvas-texture';
import { createPlacedSurface } from '../../rendering/materials';
import { bodyShapes } from '../body-shapes';
import { wallsOfMeasuredHouse } from '../measured-walls';
import { readWall, type HouseSite } from './house-walls';
import type { Pair } from './levels';
import { DARK } from './street-site';

type Houses = BlumenbergplatzContent['houses'];
type Turret = Houses['lowerGraben']['towers'][number];

const STONE = 0xaeaca2;
const COPPER = 0x6f9f8b;
const FOOT_M = 5.6;

/** Lower part of a turret: corbel, ochre shaft and stone rings */
function drawShaft(turret: BodyCollector, radius: number): void {
  const eighth = { turn: Math.PI / 8 };
  turret
    .lathe(
      [
        [0.3, FOOT_M - 1.4],
        [radius * 0.7, FOOT_M - 0.7],
        [radius, FOOT_M],
        [radius, FOOT_M + 0.3],
      ],
      8,
      STONE,
      [0, 0, 0],
      eighth,
    )
    .lathe(
      [
        [radius * 0.94, FOOT_M + 0.2],
        [radius * 0.94, 18.1],
        [0, 18.1],
      ],
      8,
      0xc99d63,
      [0, 0, 0],
      eighth,
    );
  for (let i = 0; i < 5; i++)
    turret.lathe(
      [
        [radius * 1.03, FOOT_M + 0.1 + i * 3],
        [radius * 1.05, FOOT_M + 0.35 + i * 3],
      ],
      8,
      STONE,
      [0, 0, 0],
      eighth,
    );
}

function drawTurret(site: HouseSite, { at: [x, z], radius }: Turret): void {
  const turret = new BodyCollector(bodyShapes(), [x, 0, z]);
  drawShaft(turret, radius);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 8; j++) {
      const angle = (j * Math.PI) / 4;
      const out = radius * 0.9;
      const y = FOOT_M + 1.75 + i * 3;
      turret
        .add('cube', 0xe4e1d6, [Math.sin(angle) * out, y, Math.cos(angle) * out], {
          size: [radius * 0.5, 1.9, 0.08],
          turn: angle,
        })
        .add('cube', 0x3d4c57, [Math.sin(angle) * (out + 0.03), y, Math.cos(angle) * (out + 0.03)], {
          size: [radius * 0.38, 1.65, 0.08],
          turn: angle,
        });
    }
  turret
    .lathe(
      [
        [radius * 1.18, 17.9],
        [radius * 1.22, 18.2],
        [radius * 1.05, 18.45],
        [radius * 1.12, 19.1],
        [radius * 0.98, 20.1],
        [radius * 0.55, 21.1],
        [radius * 0.26, 21.9],
        [radius * 0.2, 22.5],
        [radius * 0.34, 22.8],
        [0.05, 23.3],
      ],
      16,
      COPPER,
    )
    .limb([0, 23.2, 0], [0, 25, 0], 0.05, COPPER, 0.02)
    .add('ball', 0xd9b04e, [0, 24.2, 0], { size: [0.28, 0.28, 0.28] });
  turret.addTo(site.scene, site.tools.kit.materials.painted);
}

/** Turrets of Unterer Graben 1 towards the Marktplatz */
export function drawTurrets(site: HouseSite, towers: readonly Turret[]): void {
  for (const turret of towers) drawTurret(site, turret);
}

/** Restaurant Alt St. Gallen: white board with the name towards the street */
export function drawRestaurantSign(site: HouseSite, { houseId, sign }: Houses['restaurant']): void {
  for (const measured of wallsOfMeasuredHouse(site.city, houseId)) {
    const { frame, isRaised } = readWall(site.batch, measured);
    if (frame.length < 6.5 || isRaised) continue;
    const board = createPlacedSurface(
      paintTexture(512, 64, (context, fill) => {
        fill(0, 0, 512, 64, '#f0ead8');
        context.strokeStyle = '#7c2f24';
        context.lineWidth = 3;
        context.strokeRect(4, 4, 504, 56);
        context.fillStyle = '#2a211d';
        context.font = 'bold 42px "UnifrakturMaguntia","Old English Text MT","Blackletter",Georgia';
        context.textAlign = 'center';
        context.fillText(sign, 256, 46, 480);
      }),
    );
    const width = Math.min(6.4, frame.length - 0.8);
    frame.face(board, [-width / 2, width / 2], [3.45, 4.15], 0.2);
  }
}

/** Fence of the garden at Rosenbergstrasse 2, on a low wall */
export function drawGardenFence(
  { batch, tools }: HouseSite,
  [[x, z], [toX, toZ]]: readonly [Pair, Pair],
): void {
  const length = Math.hypot(toX - x, toZ - z);
  const turn = Math.atan2(z - toZ, toX - x);
  const y = tools.groundAt((x + toX) / 2, (z + toZ) / 2);
  const [middleX, middleZ] = [(x + toX) / 2, (z + toZ) / 2];
  batch.part('part', [middleX, y + 0.25, middleZ], [length, 0.5, 0.25], turn, 0xa9a497);
  batch.part('part', [middleX, y + 1.35, middleZ], [length, 0.05, 0.05], turn, DARK);
  for (let i = 0; i <= length / 0.22; i++) {
    const share = (i * 0.22) / length;
    batch.part(
      'trim',
      [x + (toX - x) * share, y + 0.95, z + (toZ - z) * share],
      [0.03, 0.95, 0.03],
      turn,
      DARK,
    );
  }
  for (let along = 0.3; along < length; along += 0.5)
    tools.addObstacle({ x: x + ((toX - x) * along) / length, z: z + ((toZ - z) * along) / length }, 0.25);
}
