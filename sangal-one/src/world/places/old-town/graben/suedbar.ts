import { Color } from 'three';
import type { GrabenShop } from '../../../../content/schemas/graben';
import { drawPot, drawSunshade, drawTable } from './garden';
import type { Plane } from './plane';
import type { GrabenWork } from './work';

const SIGN = 0x1b1c1c;
const WHITE = '#f4f1e8';
const WOOD = { color: 0x6b4a33, top: 0x8a5f3f } as const;

/** Top hat, the sign of the südbar */
function drawHat(plane: Plane, along: number, up: number): void {
  plane.part([along, up - 0.17, 1.58], [0.5, 0.07, 0.04], 0xf4f1e8);
  plane.part([along, up + 0.02, 1.58], [0.3, 0.34, 0.04], 0xf4f1e8);
  plane.part([along, up - 0.08, 1.6], [0.3, 0.04, 0.03], 0x1b1c1c);
}

/** Turns a z of the city into a place along a wall that runs north to south */
const alongOf =
  (plane: Plane) =>
  (z: number): number => {
    const start = plane.at3(0, 0)[2];
    return (z - start) / (plane.at3(1, 0)[2] - start);
  };

function drawShopSigns(plane: Plane, shops: readonly GrabenShop[]): void {
  const along = alongOf(plane);
  for (const { text, z, board, ink } of shops) {
    const at = along(z);
    plane.part([at, 4.72, 1.5], [4.1, 0.56, 0.12], new Color(board).getHex());
    plane.text(text, [at, 4.72, 1.58], 0.38, ink, { font: 'bold $ Arial' });
  }
  let at = along(-104.9);
  plane.part([at, 4.72, 1.5], [4.3, 0.62, 0.12], SIGN);
  plane.text('südbar', [at + 0.35, 4.74, 1.58], 0.46, WHITE, { font: 'bold $ Georgia', spacing: 2 });
  drawHat(plane, at - 1.5, 4.72);
  at = along(-129.5);
  plane.part([at, 2.2, 0.3], [1.9, 0.9, 0.05], 0xdad6ca);
  plane.text('Geschäftshaus Union', [at, 2.42, 0.33], 0.15, '#3b4042');
  plane.text('Oberer Graben 3', [at, 2.05, 0.33], 0.15, '#3b4042');
}

/** West side with the shop signs, trees in tubs, bicycles and the pavement terrace */
export function drawUnionWest(work: GrabenWork, plane: Plane, shops: readonly GrabenShop[]): void {
  const { batch, tools } = work.site;
  drawShopSigns(plane, shops);
  const along = alongOf(plane);
  for (const z of [-136.5, -133.8])
    for (let tree = 0; tree < 4; tree++) {
      const [x, atZ] = plane.at(along(z) + tree * 0.62, 2.5);
      batch.box(
        [x, 0, atZ],
        [1, 1, 1],
        [0x2f4d63, 0x8a2f2b, 0x333a3c, 0xd0cdc2][tree] ?? SIGN,
        plane.turn + Math.PI / 2,
        work.shapes.bike,
      );
      tools.addObstacle({ x, z: atZ }, 0.4);
    }
  for (const [z, out] of [
    [-104, 1.2],
    [-106, 1.3],
    [-108, 1.25],
  ] as const)
    drawTable(work, plane.at(along(z), out), z, 2, { ...WOOD, reach: 0.68 });
  for (const z of [-103, -109.4]) drawPot(work, plane.at(along(z), 1.9), 1.3, 0x5b4230);
}

/** Square in front of the bar: wooden tables, sunshades, tubs and the board */
function drawSouthTerrace(work: GrabenWork, plane: Plane): void {
  for (const [along, out, chairs] of [
    [-2.2, 1.5, 2],
    [0.2, 1.4, 2],
    [2.4, 1.5, 2],
    [-2.6, 4, 3],
    [0, 4.1, 3],
    [2.5, 4, 3],
    [-1.4, 6.4, 3],
    [1.4, 6.4, 3],
  ] as const)
    drawTable(work, plane.at(along, out), along + out, chairs, { ...WOOD, reach: 0.7 });
  for (const [along, out] of [
    [-1.3, 2.8],
    [1.4, 5.2],
  ] as const) {
    drawSunshade(work, plane.at(along, out), {
      width: 3,
      color: 0xb8322e,
      angle: plane.turn + 0.1,
      height: 2.45,
    });
    plane.stop(along, out, 0.25);
  }
  for (const [along, out] of [
    [-4, 2.2],
    [-4, 5],
    [3.9, 7],
  ] as const)
    drawPot(work, plane.at(along, out), 1.5, 0x5b4230);
}

/** South side: sign, bar and terrace */
export function drawUnionSouth(work: GrabenWork, plane: Plane): void {
  plane.part([0, 4.72, 1.5], [5.4, 0.62, 0.12], SIGN);
  plane.text('südbar', [0.4, 4.74, 1.58], 0.46, WHITE, { font: 'bold $ Georgia', spacing: 2 });
  drawHat(plane, -1.55, 4.72);
  plane.part([2.6, 2.9, 0.55], [0.08, 0.95, 0.95], SIGN);
  drawSouthTerrace(work, plane);
  const foot = plane.foot(-3.4, 7);
  plane.part([-3.2, foot + 0.6, 7.2], [0.62, 1.05, 0.06], 0x3f2d20);
  plane.part([-3.2, foot + 0.62, 7.22], [0.52, 0.88, 0.06], 0x20221f);
  plane.text('südbar', [-3.2, foot + 0.88, 7.26], 0.13, WHITE, { font: 'bold $ Georgia' });
  plane.text('offen ab 11 Uhr', [-3.2, foot + 0.55, 7.26], 0.06, '#e9d9a0');
  plane.stop(-3.2, 7.2, 0.3);
}
