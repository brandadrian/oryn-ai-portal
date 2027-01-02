import type { CityBatch } from '../../building-kit/city-batch';
import { EdgeFrame, type LoungeWall } from './wall-edge';

const SHOP_M = 3.6;

function drawClinkerFloor(frame: EdgeFrame, floor: number, floorHeight: number): void {
  const up = SHOP_M + floorHeight * (floor + 0.5);
  let [along, j] = [0.9, floor % 2];
  while (along < frame.length - 1.3) {
    let width = j++ % 2 ? 1.25 : 2.35;
    if (along + width > frame.length - 0.5) width = frame.length - 0.6 - along;
    if (width < 0.8) break;
    const [middle, height] = [along + width / 2, floorHeight * 0.74];
    frame.part('part', [middle, up, 0.01], [width + 0.1, height + 0.1, 0.05], 0x191818);
    if (width > 2) {
      const side = j % 4 === 1 ? 1 : -1;
      frame.part('pane', [middle - side * 0.2, up, 0.07], [width - 0.4, height, 1], 0xe2eaee);
      frame.part('part', [middle + side * (width / 2 - 0.2), up, 0.06], [0.36, height, 0.06], 0x8a5f33);
    } else frame.part('pane', [middle, up, 0.07], [width, height, 1], 0xdde6ea);
    along += width + 0.55;
  }
}

/** Dark clinker: wide and narrow openings in turn, bronze shutters, glass below */
export function drawClinkerFront(batch: CityBatch, wall: LoungeWall): void {
  const frame = new EdgeFrame(batch, wall);
  if (frame.length < 4) return;
  const floors = 5;
  const floorHeight = (frame.height - SHOP_M - 1) / floors;
  frame.part(
    'part',
    [frame.length / 2, SHOP_M / 2 - 0.1, 0.03],
    [frame.length - 0.5, SHOP_M - 0.3, 0.05],
    0x201f1f,
  );
  const panes = frame.length / 2.3;
  for (let j = 0; j < panes - 0.4; j++) {
    const width = (frame.length - 0.8) / Math.floor(panes);
    if (j < Math.floor(panes))
      frame.part(
        'pane',
        [0.4 + (j + 0.5) * width, SHOP_M / 2 - 0.1, 0.07],
        [width - 0.1, SHOP_M - 0.5, 1],
        0xcfd6d8,
      );
  }
  for (let i = 0; i < floors; i++) drawClinkerFloor(frame, i, floorHeight);
}

/** High building: glass ends with concrete ribs, a closed round back */
export function drawTowerFront(batch: CityBatch, wall: LoungeWall, hasGlass: boolean): void {
  const frame = new EdgeFrame(batch, wall);
  if (!hasGlass) {
    if (frame.length > 1.2)
      for (let i = 2; i < 10; i += 3)
        frame.part('pane', [frame.length / 2, i * 3.3 + 1.8, 0.03], [0.9, 0.7, 1], 0xaab4b8);
    return;
  }
  const count = Math.max(2, Math.round(frame.length / 1.35));
  const step = frame.length / count;
  const floors = 10;
  const floorHeight = (frame.height - 0.6) / floors;
  for (let i = 0; i < floors; i++) {
    for (let j = 0; j < count; j++) {
      frame.part(
        'pane',
        [(j + 0.5) * step, i * floorHeight + floorHeight * 0.56, 0.03],
        [step - 0.3, floorHeight * 0.66, 1],
        0xdbe5e6,
      );
      frame.part(
        'part',
        [(j + 0.5) * step, i * floorHeight + floorHeight * 0.12, 0.03],
        [step - 0.3, floorHeight * 0.2, 0.05],
        0x7d8a86,
      );
    }
    frame.part(
      'part',
      [frame.length / 2, i * floorHeight + floorHeight * 0.97, 0.08],
      [frame.length, 0.24, 0.2],
      0xa29d96,
    );
  }
  for (let j = 0; j <= count; j++)
    frame.part('part', [j * step, frame.height / 2, 0.12], [0.24, frame.height, 0.28], 0xa8a39c);
}

function drawBands(frame: EdgeFrame, [up, step, count]: [number, number, number], isStreet: boolean): void {
  const { length } = frame;
  frame.part(
    'part',
    [length / 2, up + 0.75, isStreet ? 0.75 : 0.1],
    [length + (isStreet ? 1.2 : 0), 1.5, isStreet ? 1.4 : 0.2],
    0xd9dadc,
  );
  frame.part(
    'part',
    [length / 2, up + 2.45, isStreet ? 0.55 : 0.05],
    [length + (isStreet ? 0.8 : 0), 1.9, isStreet ? 1 : 0.08],
    0xf0f0ee,
  );
  for (let j = 0; j < count; j++)
    frame.part('pane', [(j + 0.5) * step, up + 2.4, isStreet ? 1.08 : 0.12], [step - 0.22, 1.3, 1], 0xd3dcdf);
}

/** Ribbon windows of the seventies on supports */
export function drawRibbonFront(batch: CityBatch, wall: LoungeWall, isStreet: boolean): void {
  const frame = new EdgeFrame(batch, wall);
  const { length } = frame;
  if (length < 2) return;
  const ground = 3.3;
  const floors = 4;
  const floorHeight = (frame.height - ground - 0.2) / floors;
  const count = Math.max(2, Math.round(length / 1.2));
  const step = length / count;
  frame.part('part', [length / 2, ground / 2, 0.02], [length, ground, 0.05], 0x6e6c68);
  for (let j = 0; j < count; j++)
    frame.part('pane', [(j + 0.5) * step, 1.55, 0.06], [step - 0.12, 2.5, 1], 0xb9c0c2);
  for (let i = 0; i < floors; i++) drawBands(frame, [ground + i * floorHeight, step, count], isStreet);
  frame.part(
    'part',
    [length / 2, frame.height - 0.1, isStreet ? 0.75 : 0.1],
    [length + (isStreet ? 1.2 : 0.1), 0.5, isStreet ? 1.5 : 0.3],
    0xc9cacb,
  );
  if (isStreet)
    for (let along = 1.2; along < length; along += 4.6)
      frame.part('part', [along, ground / 2, 1.15], [0.34, ground, 0.34], 0x8f8c86);
}
