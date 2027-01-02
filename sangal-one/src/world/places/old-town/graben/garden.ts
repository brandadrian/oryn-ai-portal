import { Color } from 'three';
import { seatsAround } from '../../../../domain/people/beer-garden';
import type { GrabenWork } from './work';

const STEEL = 0x2c3134;

export interface TableLook {
  color?: number;
  /** Distance of the chairs from the middle */
  reach?: number;
  top?: number;
}

/** Table with `chairs` chairs around it */
export function drawTable(
  { site, shapes }: GrabenWork,
  [x, z]: readonly [number, number],
  angle: number,
  chairs: number,
  look: TableLook = {},
): void {
  const { color = STEEL, reach = 0.72, top = color } = look;
  const { batch, tools } = site;
  batch.box([x, 0, z], [1, 1, 1], color, angle, shapes.table);
  if (top !== color) batch.box([x, 0.76, z], [0.7, 0.02, 0.7], top, angle, shapes.rod);
  for (let i = 0; i < chairs; i++) {
    const around = angle + (i * 2 * Math.PI) / chairs;
    batch.box(
      [x + reach * Math.sin(around), 0, z + reach * Math.cos(around)],
      [1, 1, 1],
      color,
      around + Math.PI,
      shapes.chair,
    );
  }
  tools.addServedTable({ x, z, seats: seatsAround([x, z], angle, chairs, reach) });
  tools.addObstacle({ x, z }, 0.45);
  if (chairs > 1) batch.box([x + 0.1, 0.81, z - 0.06], [0.07, 0.1, 0.07], 0xf3ece0, 0, shapes.thin);
}

export function drawSunshade(
  { site, shapes }: GrabenWork,
  [x, z]: readonly [number, number],
  { width, color, angle, height = 2.35 }: { width: number; color: number; angle: number; height?: number },
): void {
  const { batch, tools } = site;
  batch.box([x, 1.35, z], [0.05, 2.7, 0.05], 0x8d8f8c, 0, tools.shapes.cylinder);
  batch.box([x, height, z], [width, width * 0.9, width], color, angle, shapes.shade);
  batch.box([x, 0.06, z], [0.5, 0.12, 0.5], 0x6c6a66, angle);
}

const LEAVES = [0x3f6b32, 0x4c7a3a, 0x345a2c] as const;

export function drawShrub(
  { site }: GrabenWork,
  [x, z]: readonly [number, number],
  height: number,
  width: number,
  colors: readonly number[] = LEAVES,
): void {
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4;
    const radius = (width * 0.28 * (i % 3)) / 2;
    site.batch.box(
      [x + radius * Math.cos(angle), height * (0.45 + 0.09 * i) * 0.9, z + radius * Math.sin(angle)],
      [width * (0.75 - 0.05 * i), height * 0.42, width * (0.75 - 0.05 * i)],
      colors[i % 3] ?? LEAVES[0],
      angle,
      site.tools.shapes.leaf,
    );
  }
}

export function drawPot(
  work: GrabenWork,
  [x, z]: readonly [number, number],
  height = 1.5,
  color = 0x3b3f40,
): void {
  work.site.batch.box([x, 0.25, z], [0.46, 0.5, 0.46], color, 0, work.site.tools.shapes.cylinder);
  drawShrub(work, [x, z], height, 0.85);
  work.site.tools.addObstacle({ x, z }, 0.25);
}

interface Run {
  /** Number of pieces */
  count: number;
  length: number;
  angle: number;
  at: (share: number) => [number, number];
}

function runOf(
  [x, z]: readonly [number, number],
  [endX, endZ]: readonly [number, number],
  piece: number,
): Run {
  const length = Math.hypot(endX - x, endZ - z);
  return {
    length,
    count: Math.max(1, Math.round(length / piece)),
    angle: Math.atan2(z - endZ, endX - x),
    at: (share) => [x + (endX - x) * share, z + (endZ - z) * share],
  };
}

export interface HedgeLook {
  height?: number;
  width?: number;
  isSolid?: boolean;
}

/** Leaves on top of one piece of a hedge */
function drawHedgeTop(
  { site }: GrabenWork,
  [i, x, z]: readonly [number, number, number],
  angle: number,
  [height, width]: readonly [number, number],
): void {
  for (let j = 0; j < 3; j++)
    site.batch.box(
      [
        x + (j - 1) * 0.34 * Math.cos(angle) + (((i * 7 + j * 5) % 5) - 2) * 0.05 * Math.sin(angle),
        height - 0.03,
        z - (j - 1) * 0.34 * Math.sin(angle) + (((i * 3 + j) % 3) - 1) * 0.14 * Math.cos(angle),
      ],
      [0.5, 0.2, width * 0.75],
      [0x416a33, 0x375a2b, 0x4a7438][(i + j) % 3] ?? 0x416a33,
      i + j,
      site.tools.shapes.leaf,
    );
}

/** Clipped hedge between two places */
export function drawHedge(
  work: GrabenWork,
  from: readonly [number, number],
  to: readonly [number, number],
  look: HedgeLook = {},
): void {
  const { height = 1, width = 0.7, isSolid = true } = look;
  const { count, length, angle, at } = runOf(from, to, 1.1);
  for (let i = 0; i < count; i++) {
    const [x, z] = at((i + 0.5) / count);
    work.site.batch.box(
      [x, height / 2, z],
      [length / count + 0.05, height, width],
      i % 2 ? 0x35552b : 0x3a5b2f,
      angle,
    );
    drawHedgeTop(work, [i, x, z], angle, [height, width]);
    if (isSolid) work.site.tools.addObstacle({ x, z }, Math.min(0.5, (length / count) * 0.55));
  }
}

export interface WallLook {
  height?: number;
  color?: number;
  width?: number;
  isSolid?: boolean;
}

/** Low wall of granite blocks */
export function drawLowWall(
  { site }: GrabenWork,
  from: readonly [number, number],
  to: readonly [number, number],
  look: WallLook = {},
): void {
  const { height = 0.75, color = 0xaeaaa2, width = 0.34, isSolid = true } = look;
  const { count, length, angle, at } = runOf(from, to, 1);
  for (let i = 0; i < count; i++) {
    const [x, z] = at((i + 0.5) / count);
    const tone = 0.94 + (0.07 * ((i * 7) % 5)) / 4;
    for (let j = 0; j < 2; j++)
      site.batch.box(
        [x, (height * (j + 0.5)) / 2 - 0.05, z],
        [length / count - 0.02, height / 2 + (j ? -0.015 : 0.1), width - 0.01 * j],
        new Color(color).multiplyScalar(tone - 0.05 * ((i + j) % 2)).getHex(),
        angle,
      );
    site.batch.box([x, height - 0.01, z], [length / count + 0.01, 0.07, width + 0.06], 0xbdb9b1, angle);
    if (isSolid) site.tools.addObstacle({ x, z }, Math.min(0.5, (length / count) * 0.52));
  }
}
