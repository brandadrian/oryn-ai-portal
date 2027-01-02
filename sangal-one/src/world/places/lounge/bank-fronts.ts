import { Color, type Material } from 'three';
import { createRandomFor, type Random } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';
import { EdgeFrame, type LoungeWall } from './wall-edge';

const FIELDS = [
  0x1f2023, 0xe4e1d8, 0x4a3427, 0xb8b6c6, 0x27362f, 0xc9b184, 0x26282d, 0x8c3f2a, 0xd9d6cc, 0x3d2b2b,
  0x24262b, 0xb98f74,
];
const FLOORS = 5;
const PIER = 0xc4bfb7;
const BRASS = 0xb98a35;
const grey = (light: number) => new Color(light, light, light).getHex();

interface Bay {
  along: number;
  up: number;
  width: number;
  height: number;
  kind: number;
}

function drawBay(frame: EdgeFrame, random: Random, { along, up, width, height, kind }: Bay): void {
  const middle = along + width / 2;
  frame.part('part', [along - 0.02, up, 0.15], [0.24, height, 0.34], PIER);
  if (kind === 2) {
    frame.part(
      'part',
      [middle + 0.05, up, 0.06],
      [width - 0.2, height, 0.08],
      FIELDS[Math.floor(random() * 12)] ?? 0,
    );
    return;
  }
  const light = 0.7 + random() * 0.3;
  const glass = grey(light);
  frame.part(
    random() < 0.2 ? 'curtain' : 'pane',
    [middle + 0.05, up, 0.035],
    [width - 0.24, height - 0.06, 1],
    glass,
  );
  for (const side of [-1, 1])
    frame.part('trim', [middle + 0.05 + side * (width / 2 - 0.15), up, 0.06], [0.07, height, 0.07], BRASS);
  frame.part('trim', [middle + 0.05, up - height / 2 + 0.05, 0.06], [width - 0.2, 0.08, 0.07], BRASS);
  if (kind === 0) frame.part('trim', [middle + 0.3, up, 0.05], [0.04, height, 0.04], 0x8f6d2e);
}

function drawFloor(
  frame: EdgeFrame,
  random: Random,
  floor: number,
  gate: readonly [number, number] | null,
): void {
  const floorHeight = frame.height / FLOORS;
  const up = floor * floorHeight + floorHeight / 2 + 0.02;
  const height = floorHeight - 0.42;
  const first = Math.floor(random() * 3);
  let [along, j] = [0.12, 0];
  while (along < frame.length - 0.5) {
    const kind = (first + j++) % 3;
    let width = kind === 0 ? 1.72 : kind === 1 ? 0.86 : 0.62;
    if (along + width > frame.length - 0.15) width = frame.length - 0.15 - along;
    if (width < 0.3) break;
    const middle = along + width / 2;
    const isOpen = gate && floor === 0 && middle > gate[0] - 0.5 && middle < gate[1] + 0.5;
    if (!isOpen) drawBay(frame, random, { along, up, width, height, kind });
    along += width;
  }
  frame.part('part', [frame.length - 0.1, up, 0.15], [0.24, height, 0.34], PIER);
}

function drawGate(frame: EdgeFrame, [from, to]: readonly [number, number], sign: Material): void {
  const floorHeight = frame.height / FLOORS;
  const [middle, width] = [(from + to) / 2, to - from];
  frame.part('part', [middle, floorHeight / 2, 0.03], [width, floorHeight - 0.4, 0.05], 0x3a3a3a);
  frame.part('pane', [middle, floorHeight / 2 - 0.15, 0.07], [width - 1, floorHeight - 0.8, 1], 0x9aa2a6);
  for (let bar = -2; bar <= 2; bar++)
    frame.part(
      'trim',
      [middle + (bar * width) / 5.4, floorHeight / 2 - 0.15, 0.09],
      [0.07, floorHeight - 0.8, 0.05],
      0xa9adae,
    );
  for (const side of [-1, 1])
    frame.part(
      'part',
      [middle + (side * width) / 2, floorHeight / 2, 0.3],
      [0.3, floorHeight - 0.3, 0.6],
      0xaaa59d,
    );
  frame.part('part', [middle, floorHeight - 0.25, 0.55], [width + 0.6, 0.2, 1], 0xb5b0a8);
  frame.board(sign, [from + 0.25, floorHeight / 2, 0.62], [0.34, 2.2]);
}

/** Grid of concrete piers, glass with a yellow frame and coloured fields */
export function drawConcreteGrid(
  batch: CityBatch,
  [wall, seed]: [LoungeWall, number],
  gate: readonly [number, number] | null,
  sign: () => Material,
): void {
  const frame = new EdgeFrame(batch, wall);
  const random = createRandomFor(seed);
  const floorHeight = frame.height / FLOORS;
  for (let i = 0; i <= FLOORS; i++)
    frame.part(
      'part',
      [frame.length / 2, Math.min(frame.height - 0.2, i * floorHeight + (i ? 0 : 0.12)), 0.17],
      [frame.length + 0.5, i ? 0.42 : 0.3, 0.36],
      i ? 0xbfbab2 : 0xa8a39b,
    );
  for (let i = 0; i < FLOORS; i++) drawFloor(frame, random, i, gate);
  if (gate) drawGate(frame, gate, sign());
}

const METAL_ROWS = [
  [0.35, 4.3],
  [4.95, 7.35],
  [8.35, 11.05],
  [12.0, 14.75],
  [15.7, 18.3],
] as const;

/** Grey metal dress: even tall windows with a dark frame */
export function drawMetalGrid(batch: CityBatch, wall: LoungeWall, seed: number): void {
  const frame = new EdgeFrame(batch, wall);
  const random = createRandomFor(seed);
  if (frame.length < 1.4) return;
  const height = frame.height;
  const rows = METAL_ROWS.map(
    ([bottom, top]) => [(bottom * height) / 18.95, (top * height) / 18.95] as const,
  );
  const count = Math.max(1, Math.round(frame.length / 2.85));
  const step = frame.length / count;
  for (const [bottom, top] of rows)
    for (let j = 0; j < count; j++) {
      const [along, up, tall] = [(j + 0.5) * step, (bottom + top) / 2, top - bottom];
      const width = Math.min(1.75, step * 0.66);
      const light = 0.78 + random() * 0.22;
      frame.part('part', [along, up, 0.02], [width + 0.14, tall + 0.14, 0.05], 0x3c4244);
      frame.part('pane', [along, up, 0.055], [width, tall, 1], grey(light));
      frame.part('trim', [along + width * 0.28, up, 0.06], [0.07, tall, 0.05], 0x4b5254);
      if (random() < 0.2)
        frame.part(
          'part',
          [along - width * 0.14, up + tall * 0.2, 0.05],
          [width * 0.7, tall * 0.6, 0.03],
          0x9aa0a0,
        );
    }
}
