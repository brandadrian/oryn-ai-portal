import type { HouseDrawing } from './house-drawing';
import type { Mason } from '../../building-kit/masonry/mason';
import { EAVE } from './storeys';

const HALF_M = 0.85;
const WINDOW_HALF_M = 0.58;
const FRONT_OUT_M = 0.3;
/** Ends inside the roof behind it */
const BACK_OUT_M = -1.9;
const SIDE_TOP = EAVE + 1.45;
const ARCH_RISE_M = 0.42;
const ARCH_PIECES = 6;
const EDGE = { out: 0.16, height: 0.13 };
const BLIND = 0xcfcbc2;

/** Dormer with a flat round hood on the steep part of the roof */
export function drawDormer(house: HouseDrawing, mason: Mason, along: number): void {
  const { dormers } = house.colors;
  const depth = FRONT_OUT_M - BACK_OUT_M;
  const bodyHeight = SIDE_TOP - EAVE;
  mason.part('part', [along, EAVE + bodyHeight / 2, FRONT_OUT_M], [HALF_M * 2, bodyHeight, depth], dormers);
  const middle = EAVE + 0.12 + 0.62;
  mason.part('pane', [along, middle, FRONT_OUT_M + 0.02], [WINDOW_HALF_M * 2, 1.24, 1], 0xdde3e6);
  if (house.random() < 0.6)
    mason.part('trim', [along, middle, FRONT_OUT_M + 0.05], [WINDOW_HALF_M * 2, 1.24, 0.03], BLIND);
  const near = mason.with(house.materials.stone, house.near);
  for (const side of [-1, 1])
    near.part(
      'trim',
      [along + side * (WINDOW_HALF_M + 0.06), middle, FRONT_OUT_M + 0.1],
      [0.12, 1.36, 0.1],
      dormers,
    );
  drawHood(house, mason, along);
}

function drawHood(house: HouseDrawing, mason: Mason, along: number): void {
  const metal = mason.with(house.materials.metal);
  const half = HALF_M + 0.14;
  const upAt = (share: number): number => SIDE_TOP + ARCH_RISE_M * Math.sin(Math.PI * share);
  const front = FRONT_OUT_M + EDGE.out;
  for (let piece = 0; piece < ARCH_PIECES; piece++) {
    const [start, end] = [piece / ARCH_PIECES, (piece + 1) / ARCH_PIECES];
    const [left, right] = [along + (start * 2 - 1) * half, along + (end * 2 - 1) * half];
    const [leftUp, rightUp] = [upAt(start), upAt(end)];
    metal.quad([
      [left, leftUp, front],
      [right, rightUp, front],
      [right, rightUp, BACK_OUT_M],
      [left, leftUp, BACK_OUT_M],
    ]);
    metal.quad([
      [left, leftUp - EDGE.height, front],
      [right, rightUp - EDGE.height, front],
      [right, rightUp, front],
      [left, leftUp, front],
    ]);
    metal.quad([
      [left, SIDE_TOP - EDGE.height, FRONT_OUT_M + 0.01],
      [right, SIDE_TOP - EDGE.height, FRONT_OUT_M + 0.01],
      [right, rightUp, FRONT_OUT_M + 0.01],
      [left, leftUp, FRONT_OUT_M + 0.01],
    ]);
  }
}
