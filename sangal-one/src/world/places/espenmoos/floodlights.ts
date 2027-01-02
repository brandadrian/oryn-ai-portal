import type { EspenmoosContent } from '../../../content/schemas/espenmoos';
import { block, heightAt, put, type Ground } from './site';

type Mast = EspenmoosContent['floodlights'][number];

const MAST_COLOR = 0xa6adad;

/** One row of five lamps across the mast */
function drawLamps(ground: Ground, { x, z }: Mast, turn: number, height: number): void {
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  for (let i = 0; i < 5; i++) {
    const along = (i - 2) * 0.72;
    const out = 0.5;
    put(
      ground,
      'part',
      [x + along * cos + out * sin, height, z - along * sin + out * cos],
      [0.58, 0.56, 0.34],
      {
        turn,
        color: 0x6f777a,
      },
    );
    put(
      ground,
      'trim',
      [x + along * cos + (out + 0.19) * sin, height, z - along * sin + (out + 0.19) * cos],
      [0.5, 0.48, 0.02],
      { turn, color: 0xf6f3e2 },
    );
  }
}

/** Mast of the floodlights, its lamps turned to the middle of its pitch */
export function drawMast(ground: Ground, mast: Mast, [toX, toZ]: readonly [number, number]): void {
  const { x, z, height, rows } = mast;
  const { batch, tools } = ground;
  const foot = heightAt(ground, x, z);
  const turn = Math.atan2(toX - x, toZ - z);
  put(ground, 'part', [x, foot + 0.3, z], [1.1, 0.7, 1.1], { turn, color: 0xa9a7a0 });
  batch.box(
    [x, foot + height / 2 - tools.groundAt(x, z), z],
    [0.42, height, 0.42],
    MAST_COLOR,
    0,
    tools.shapes.cylinder,
  );
  batch.box(
    [x, foot + height * 0.28 - tools.groundAt(x, z), z],
    [0.56, height * 0.56, 0.56],
    MAST_COLOR,
    0,
    tools.shapes.cylinder,
  );
  for (let row = 0; row < rows; row++) {
    put(
      ground,
      'part',
      [x + 0.25 * Math.sin(turn), foot + height - 0.4 - row * 0.95, z + 0.25 * Math.cos(turn)],
      [3.4, 0.1, 0.16],
      {
        turn,
        color: 0x80878a,
      },
    );
    drawLamps(ground, mast, turn, foot + height - 0.1 - row * 0.95);
  }
  block(ground, x, z, 0.6);
}
