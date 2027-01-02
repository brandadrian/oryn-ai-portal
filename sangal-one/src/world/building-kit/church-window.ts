import type { Position } from '../../shared/geometry';
import type { CityBatch } from './city-batch';
import { ARCH_M } from './part-catalog';

const GLASS_COLOR = 0xc8d0d4;
const FRAME_COLOR = 0xbfae8b;
const BAR_COLOR = 0x8f897c;

/** High window with a round arch. `turn` is the direction of the wall. */
export function drawChurchWindow(
  batch: CityBatch,
  [x, y, z]: Readonly<Position>,
  turn: number,
  [width, height]: readonly [number, number],
): void {
  const inFront = (out: number, up: number): Position => [
    x + out * Math.sin(turn),
    up,
    z + out * Math.cos(turn),
  ];
  batch.part('arch', inFront(0.03, y), [width, height / ARCH_M.height, 1], turn, GLASS_COLOR);
  batch.part('ring', [x, y, z], [width * 1.02, height / 1.88, 1], turn, FRAME_COLOR);
  for (let i = 1; i < 5; i++) {
    const up = y - height / 2 + (i * height) / 5.6;
    batch.part('part', inFront(0.05, up), [width, 0.06, 0.05], turn, BAR_COLOR);
  }
  batch.part('part', inFront(0.05, y - 0.1 * height), [0.06, height * 0.8, 0.05], turn, BAR_COLOR);
}
