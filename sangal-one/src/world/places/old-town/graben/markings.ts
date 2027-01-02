import type { Material } from 'three';
import type { RoadPoint } from '../east-tools';
import { groundColor, paintBusWord } from './paint';
import type { Road } from './paving';
import type { GrabenWork } from './work';

export interface PaintSurfaces {
  yellow: Material;
  white: Material;
}

type Place = readonly [number, number];

/** Painted stripe of the width `width` from one place to another */
export function drawStripe(
  work: GrabenWork,
  material: Material,
  [x, z]: Place,
  [endX, endZ]: Place,
  width: number,
): void {
  const length = Math.hypot(endX - x, endZ - z) || 1;
  const dx = (((endZ - z) / length) * width) / 2;
  const dz = ((-(endX - x) / length) * width) / 2;
  work.site.batch.quad(
    material,
    [
      [x + dx, 0.035, z + dz],
      [endX + dx, 0.035, endZ + dz],
      [endX - dx, 0.035, endZ - dz],
      [x - dx, 0.035, z - dz],
    ],
    1,
    1,
  );
}

function drawZebra(
  work: GrabenWork,
  yellow: Material,
  [x, z, endX, endZ]: readonly [number, number, number, number],
): void {
  const width = 4;
  const length = Math.hypot(endX - x, endZ - z);
  const count = Math.round(length / 1.05);
  const acrossX = (((endZ - z) / length) * width) / 2;
  const acrossZ = ((-(endX - x) / length) * width) / 2;
  for (let i = 0; i < count; i++) {
    const share = (i + 0.5) / count;
    const middleX = x + (endX - x) * share;
    const middleZ = z + (endZ - z) * share;
    drawStripe(
      work,
      yellow,
      [middleX - acrossX, middleZ - acrossZ],
      [middleX + acrossX, middleZ + acrossZ],
      0.5,
    );
  }
}

/** Place at the distance `distance` along a line, moved to the side by `offset` */
function placeOnLine(points: readonly RoadPoint[], distance: number, offset: number): Place {
  let rest = distance;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1] ?? [0, 0];
    const [endX, endZ] = points[i] ?? [0, 0];
    const length = Math.hypot(endX - x, endZ - z);
    if (rest <= length || i === points.length - 1) {
      const share = rest / length;
      const dx = (endZ - z) / length;
      const dz = -(endX - x) / length;
      return [x + (endX - x) * share + dx * offset, z + (endZ - z) * share + dz * offset];
    }
    rest -= length;
  }
  return [0, 0];
}

export interface DashLook {
  offset: number;
  on: number;
  gap: number;
  width?: number;
  from?: number;
  to?: number;
}

const lengthOf = (points: readonly RoadPoint[]): number =>
  points.slice(1).reduce((total, [x, z], i) => {
    const [beforeX, beforeZ] = points[i] ?? [x, z];
    return total + Math.hypot(x - beforeX, z - beforeZ);
  }, 0);

/** Dashed line along a road */
function drawDashes(
  work: GrabenWork,
  material: Material,
  points: readonly RoadPoint[],
  look: DashLook,
): void {
  const { offset, on, gap, width = 0.14, from = 8, to = 8 } = look;
  const total = lengthOf(points);
  for (let at = from; at + on < total - to; at += on + gap)
    drawStripe(work, material, placeOnLine(points, at, offset), placeOnLine(points, at + on, offset), width);
}

/** Word BUS and the stopping line of Poststrasse */
function drawBusWord(work: GrabenWork): void {
  const word = paintBusWord();
  const corner = (across: number, up: number): [number, number, number] => [
    -237 + 0.465 * across + 0.885 * up,
    0.012,
    -53.2 + 0.885 * across - 0.465 * up,
  ];
  work.site.batch.quad(word, [corner(-1.1, -1), corner(1.1, -1), corner(1.1, 1), corner(-1.1, 1)], 1, 1);
}

/** Yellow crossings, white lane lines and the bus lane. Gives back the colours for the parking places. */
export function drawMarkings(work: GrabenWork, roads: readonly Road[]): PaintSurfaces {
  const surfaces: PaintSurfaces = { yellow: groundColor(0xe3b62e, -7), white: groundColor(0xe9e8e2, -7) };
  for (const zebra of work.content.zebras) drawZebra(work, surfaces.yellow, zebra);
  for (const { points, name } of roads)
    if (name === 'Oberer Graben' && points.length > 3)
      drawDashes(work, surfaces.white, points, { offset: 0, on: 2.4, gap: 3.2, from: 10, to: 26 });
  const lane: RoadPoint[] = [
    [-262, -43.5],
    [-255, -46],
    [-226, -61],
    [-222, -63],
  ];
  drawDashes(work, surfaces.white, lane, { offset: -0.2, on: 2.6, gap: 2.2 });
  const busLane: RoadPoint[] = [
    [-250, -48.6],
    [-226, -61],
  ];
  drawDashes(work, surfaces.yellow, busLane, {
    offset: -2.1,
    on: 1.4,
    gap: 1.6,
    width: 0.16,
    from: 2,
    to: 2,
  });
  drawBusWord(work);
  return surfaces;
}
