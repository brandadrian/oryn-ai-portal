// Where the guests sit: bench with tables along the left wall and two armchairs at the back
import { LOUNGE, ROOM, TABLES } from './layout';
import type { LitShapes } from './lit-shapes';

const LEATHER = 0x96562c;
const LEATHER_DARK = 0x7a4322;
const WOOD = 0xa9753f;
const IRON = 0x1b1b1c;
const GREEN = 0x3e5a49;

function drawBench(shapes: LitShapes): void {
  const wall = ROOM.left + 0.02;
  const [from, to] = [2.5, 6.5];
  shapes.box([wall, from, 0], [wall + 0.45, to, 0.34], { color: IRON });
  const cushion = (to - from) / 5;
  for (let i = 0; i < 5; i++) {
    const [near, far] = [from + i * cushion + 0.01, from + (i + 1) * cushion - 0.01];
    shapes.box([wall, near, 0.34], [wall + 0.48, far, 0.46], { color: LEATHER });
    shapes.box([wall, near, 0.5], [wall + 0.1, far, 0.96], { color: i % 2 ? LEATHER : LEATHER_DARK });
  }
}

/** Square table with an iron foot, napkins and salt */
function drawTable(shapes: LitShapes, along: number, depth: number): void {
  shapes.round(
    [along, depth, 0],
    [
      [0.22, 0],
      [0.22, 0.02],
      [0.03, 0.05],
      [0.03, 0.71],
    ],
    { color: IRON },
    12,
  );
  shapes.box([along - 0.33, depth - 0.34, 0.71], [along + 0.33, depth + 0.34, 0.75], { color: WOOD });
  shapes.box([along - 0.2, depth - 0.05, 0.75], [along - 0.1, depth + 0.05, 0.85], { color: 0xf1ece0 });
  shapes.round(
    [along - 0.15, depth + 0.12, 0.75],
    [
      [0.02, 0],
      [0.018, 0.08],
      [0, 0.09],
    ],
    { color: 0xc9cccd },
    8,
  );
}

/** Wooden chair, its back to the right */
function drawChair(shapes: LitShapes, along: number, depth: number): void {
  const half = 0.2;
  for (const x of [along - half, along + half - 0.03])
    for (const z of [depth - half, depth + half - 0.03])
      shapes.box([x, z, 0], [x + 0.03, z + 0.03, x > along ? 0.86 : 0.43], { color: IRON });
  shapes.box([along - half, depth - half, 0.43], [along + half, depth + half, 0.47], { color: WOOD });
  for (const up of [0.58, 0.72])
    shapes.box([along + half - 0.03, depth - half, up], [along + half, depth + half, up + 0.09], {
      color: WOOD,
    });
}

/** `side` is -1 for the left armchair, which looks to the right. */
function drawArmchair(shapes: LitShapes, along: number, depth: number, side: number): void {
  const box = (
    from: number,
    to: number,
    [near, far]: [number, number],
    [low, high]: [number, number],
  ): void => {
    const [x0, x1] = [along + side * from, along + side * to];
    shapes.box([Math.min(x0, x1), depth + near, low], [Math.max(x0, x1), depth + far, high], {
      color: GREEN,
    });
  };
  box(-0.32, 0.25, [-0.27, 0.27], [0.2, 0.42]);
  box(0.25, 0.4, [-0.37, 0.37], [0.2, 0.88]);
  for (const arm of [-0.37, 0.27]) box(-0.32, 0.25, [arm, arm + 0.1], [0.2, 0.6]);
  for (const x of [-0.27, 0.32])
    for (const z of [-0.3, 0.26])
      shapes.box([along + x, depth + z, 0], [along + x + 0.04, depth + z + 0.04, 0.2], { color: WOOD });
}

export function drawSeats(shapes: LitShapes): void {
  drawBench(shapes);
  for (const depth of TABLES.depths) {
    drawTable(shapes, TABLES.along, depth);
    drawChair(shapes, TABLES.along + 0.55, depth);
  }
  const { along, depth } = LOUNGE;
  shapes.round(
    [along, depth, 0],
    [
      [0.2, 0],
      [0.2, 0.02],
      [0.03, 0.05],
      [0.03, 0.5],
    ],
    { color: IRON },
    12,
  );
  shapes.round(
    [along, depth, 0.5],
    [
      [0.34, 0],
      [0.34, 0.035],
      [0, 0.035],
    ],
    { color: WOOD },
    20,
  );
  drawArmchair(shapes, along - 0.95, depth, -1);
  drawArmchair(shapes, along + 0.95, depth, 1);
}
