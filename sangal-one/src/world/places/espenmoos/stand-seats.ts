import type { Position } from '../../../shared/geometry';
import { put, type Ground } from './site';
import type { StandMaterials } from './stand-materials';
import type { StandShape } from './stand-shape';

const ROWS = 17;

interface Row {
  back: number;
  height: number;
  from: number;
  to: number;
}

/** Part of the stand row that lies under the roof */
function rowAt(shape: StandShape, index: number): Row | null {
  const back = 1.9 + index * 0.78;
  const height = shape.floor + 1 + index * 0.4;
  let from: number | null = null;
  let to = 0;
  for (let along = 2; along < shape.length - 2; along += 0.5)
    if (shape.depth(along) > back + 1 && shape.frontHeight(along) > height + 2.4) {
      from ??= along;
      to = along;
    }
  return from === null || to - from < 4 ? null : { back, height, from, to };
}

function drawRowBlocks(
  ground: Ground,
  shape: StandShape,
  materials: StandMaterials,
  { back, height, from, to }: Row,
): void {
  const { batch } = ground;
  const { turn } = shape;
  for (let along = from; along < to - 0.5; along += 10.5) {
    const end = Math.min(to, along + 9.4);
    const at = (on: number, deep: number, lift: number): Position => shape.at(on, deep, height + lift);
    batch.quad(
      materials.seats,
      [
        at(along, back + 0.2, 0.38),
        at(end, back + 0.2, 0.38),
        at(end, back + 0.62, 0.42),
        at(along, back + 0.62, 0.42),
      ],
      (end - along) / 2.1,
      0.5,
    );
    batch.quad(
      materials.seats,
      [
        at(along, back + 0.6, 0.4),
        at(end, back + 0.6, 0.4),
        at(end, back + 0.74, 0.84),
        at(along, back + 0.74, 0.84),
      ],
      (end - along) / 2.1,
      1,
    );
    if (end < to)
      put(
        ground,
        'part',
        shape.at((end + Math.min(to, along + 10.5)) / 2, back + 0.1, height - 0.2),
        [0.9, 0.4, 0.45],
        {
          turn,
          color: 0xb9b6ad,
        },
      );
  }
}

/** Rows of seats on rising steps with stairs between. Returns the highest row. */
export function drawSeats(ground: Ground, shape: StandShape, materials: StandMaterials): number {
  let highest = 0;
  for (let index = 0; index < ROWS; index++) {
    const row = rowAt(shape, index);
    if (!row) break;
    highest = index;
    const { back, height, from, to } = row;
    put(ground, 'part', shape.at((from + to) / 2, back + 0.5, height - 0.5), [to - from, 1, 0.86], {
      turn: shape.turn,
      color: 0x8f8d86,
    });
    drawRowBlocks(ground, shape, materials, row);
  }
  return highest;
}
