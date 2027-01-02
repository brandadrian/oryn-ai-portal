import type { CityBatch } from '../../building-kit/city-batch';
import { EdgeFrame, type LoungeWall } from './wall-edge';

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
  for (let j = 0; j < count; j++)
    frame.part(
      'pane',
      [(j + 0.5) * step, floorHeight * 0.44, 0.04],
      [step - 0.24, floorHeight * 0.88, 1],
      0x8f999c,
    );
  for (let i = 0; i < floors; i++) {
    for (let j = 0; i > 0 && j < count; j++) {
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
      [frame.length / 2, i * floorHeight + floorHeight * 0.97, 0.2],
      [frame.length, 0.24, 0.4],
      0xa29d96,
    );
  }
  for (let j = 0; j <= count; j++)
    frame.part('part', [j * step, frame.height / 2, 0.26], [0.22, frame.height, 0.52], 0xa8a39c);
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
