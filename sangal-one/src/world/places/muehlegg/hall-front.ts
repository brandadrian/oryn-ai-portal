import type { Position } from '../../../shared/geometry';
import { DARK_RED, FLOOR, RED, RIDGE, roofAt, STONE, TOP, WIDTH } from './hall-roof';
import type { Hall } from './site';

/** The opening beside the red leaf */
const DOOR = { left: -2.06, right: -0.86, top: FLOOR + 2.9 };
/** Middle of the red leaf, pushed aside */
const LEAF = -2.62;

/** Brick field of the gable */
function drawBrickwork({ site, front }: Hall): void {
  const { goldBrick } = site.materials;
  const low = Math.min(roofAt(0), roofAt(-WIDTH)) - 0.1;
  const uv = ([side, high]: readonly [number, number]): [number, number] => [side + WIDTH, high - FLOOR];
  const triangle = (first: [number, number], second: [number, number], third: [number, number]): void => {
    const point = ([side, high]: [number, number]): Position => [side, high, 0];
    front.tri(goldBrick, point(first), point(second), point(third), [
      ...uv(first),
      ...uv(second),
      ...uv(third),
    ]);
  };
  front.wall(goldBrick, -WIDTH, FLOOR - 0.1, DOOR.left, low, 0, 1);
  front.wall(goldBrick, DOOR.right, FLOOR - 0.1, 0, low, 0, 1);
  front.wall(goldBrick, DOOR.left, DOOR.top, DOOR.right, low, 0, 1);
  triangle([-WIDTH, low], [0, low], [0, roofAt(0) - 0.1]);
  triangle([-WIDTH, low], [0, roofAt(0) - 0.1], [RIDGE, TOP - 0.12]);
  triangle([-WIDTH, low], [RIDGE, TOP - 0.12], [-WIDTH, roofAt(-WIDTH) - 0.1]);
}

/** Red sliding door, open */
function drawDoor({ front }: Hall): void {
  const y = FLOOR;
  front.box((DOOR.left + DOOR.right) / 2, y - 0.11, 0.2, DOOR.right - DOOR.left, 0.2, 0.5, STONE);
  front.box(LEAF, y + 1.42, 0.18, 1.12, 2.84, 0.08, RED);
  for (const side of [LEAF - 0.52, LEAF + 0.52]) front.box(side, y + 1.42, 0.23, 0.1, 2.84, 0.04, DARK_RED);
  for (const rise of [0.06, 1.35, 2.15, 2.8]) front.box(LEAF, y + rise, 0.23, 1.12, 0.12, 0.04, DARK_RED);
  for (let step = -2; step <= 2; step++)
    front.box(LEAF + step * 0.18, y + 0.72, 0.225, 0.02, 1.15, 0.02, DARK_RED);
  front.kit('pane', LEAF, y + 2.47, 0.24, 0.56, 0.5);
}

/** Posts and rails of the front, the stones below */
function drawTimber({ front }: Hall): void {
  const y = FLOOR;
  for (const side of [-WIDTH + 0.08, -3.06, -0.76, -0.1])
    front.box(side, (y + roofAt(side)) / 2 - 0.1, 0.06, 0.2, roofAt(side) - y, 0.16, RED);
  for (const [first, second] of [
    [-WIDTH, -3.06],
    [-0.76, 0],
  ] as const)
    for (const rise of [1.05, 2.15])
      front.box((first + second) / 2, y + rise, 0.05, second - first, 0.16, 0.12, RED);
  front.box(-WIDTH / 2, y + 2.98, 0.07, WIDTH, 0.2, 0.18, RED);
  front.box(-WIDTH / 2, y + 4.0, 0.07, WIDTH - 0.1, 0.16, 0.15, RED);
  front.box(-3.42, y - 0.02, 0.03, 0.7, 0.36, 0.14, STONE);
  front.box(-0.4, y - 0.02, 0.03, 0.75, 0.36, 0.14, STONE);
}

/** Enamel sign, trusses below the canopy, brackets */
function drawSignAndBrackets({ site, front }: Hall, text: string): void {
  const y = FLOOR;
  front.quad(
    site.south.label(text, '#1b2a63', '#ffffff', { h: 256, size: 0.72, style: 'normal' }),
    [-2.5, y + 3.2, 0.2],
    [-1.25, y + 3.2, 0.2],
    [-1.25, y + 3.82, 0.2],
    [-2.5, y + 3.82, 0.2],
  );
  front.box(-1.875, y + 3.51, 0.15, 1.29, 0.66, 0.06, 0x141f4a);
  for (const side of [-3.55, -0.15]) {
    front.beam([side, y + 3.05, 0.1], [side, y + 3.95, 1.2], 0.16, 0.14, RED);
    front.box(side, y + 4.05, 0.68, 0.18, 0.18, 1.5, RED);
    front.box(side, y + 4.05, 1.45, 0.24, 0.24, 0.18, RED);
  }
  front.box(-1.85, y + 4.15, 1.3, 4.3, 0.18, 0.16, RED);
  front.box(RIDGE, (y + 4.2 + TOP) / 2, 1.3, 0.16, TOP - y - 4.3, 0.16, RED);
  for (const side of [-1, 1])
    front.beam([RIDGE + side * 1.5, y + 4.2, 1.3], [RIDGE + side * 0.1, TOP - 0.3, 1.3], 0.14, 0.12, RED);
  front.box(2.45 - 0.75, roofAt(2.45) + 0.02, 0.68, 1.3, 0.18, 1.3, RED);
}

export function drawFront(hall: Hall, sign: string): void {
  drawBrickwork(hall);
  drawDoor(hall);
  drawTimber(hall);
  drawSignAndBrackets(hall, sign);
}
