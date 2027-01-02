import type { Position } from '../../../shared/geometry';
import { block, put, type Ground } from './site';
import type { Field, StandShape } from './stand-shape';

const BEAMS = 12;

/** A bar from one point to another */
function drawBar(
  ground: Ground,
  from: Position,
  to: Position,
  [height, depth]: readonly [number, number],
  color: number,
): void {
  const flat = Math.hypot(from[0] - to[0], from[2] - to[2]);
  put(
    ground,
    'part',
    [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
    [Math.hypot(flat, to[1] - from[1]), height, depth],
    { turn: Math.atan2(-(to[2] - from[2]), to[0] - from[0]), tilt: Math.atan2(to[1] - from[1], flat), color },
  );
}

/** Truss, slanted support and post of one field */
function drawBeam(
  ground: Ground,
  shape: StandShape,
  [along, front, backAlong, back, height]: Field,
  rows: number,
): void {
  drawBar(
    ground,
    shape.at(along, -0.5, front - 0.55),
    shape.at(backAlong, back, height - 0.75),
    [0.62, 0.24],
    0x34352f,
  );
  const share = 0.62;
  const middle = along + (backAlong - along) * share;
  const row = Math.max(0, Math.min(rows, Math.round((back * share - 3.6) / 0.78)));
  const foot = shape.at(middle, back * share - 1.8, shape.floor + 1 + row * 0.4);
  const head = shape.at(middle, back * share + 0.3, front + (height - front) * share - 0.9);
  if (head[1] - foot[1] > 2) drawBar(ground, foot, head, [0.2, 0.2], 0x6e716c);
  put(
    ground,
    'part',
    shape.at(backAlong, back - 0.1, (shape.floor + height) / 2),
    [0.3, height - shape.floor - 0.4, 0.3],
    {
      turn: shape.turn,
      color: 0x44463f,
    },
  );
}

/** Floodlights on the edge of the roof */
function drawRoofLamps(ground: Ground, shape: StandShape): void {
  const { turn } = shape;
  for (let i = 0; i < 14; i++) {
    const along = shape.length * (0.24 + i * 0.04);
    const height = shape.frontHeight(along);
    put(ground, 'part', shape.at(along, -1.3, height + 0.5), [0.06, 0.9, 0.06], { turn, color: 0x8e9492 });
    put(ground, 'part', shape.at(along, -1.75, height + 0.95), [0.5, 0.42, 0.34], { turn, color: 0xd9dcda });
    put(ground, 'trim', shape.at(along, -1.95, height + 0.93), [0.42, 0.34, 0.03], { turn, color: 0xfff7dd });
  }
}

/** Benches of the players with their roofs */
function drawDugouts(ground: Ground, shape: StandShape): void {
  const { turn, floor } = shape;
  const part = (
    along: number,
    back: number,
    lift: number,
    size: readonly [number, number, number],
    color: number,
  ): void => {
    put(ground, 'part', shape.at(along, back, floor + lift), size, { turn, color });
  };
  for (const along of [37, 55]) {
    part(along, -3.4, 1.15, [6, 2.1, 0.08], 0x9fb0ad);
    part(along, -3.9, 2.2, [6.2, 0.08, 1.3], 0xe6e9e8);
    part(along, -3.7, 0.45, [5.6, 0.12, 0.45], 0x1f7d45);
    for (const side of [-1, 1]) part(along + side * 3, -3.9, 1.15, [0.08, 2.1, 1], 0x9fb0ad);
    for (let seat = -2; seat < 3; seat++) {
      const [x, , z] = shape.at(along + seat * 1.3, -3.7, 0);
      block(ground, x, z, 0.7);
    }
  }
}

/** Parapet, trusses, lamps and dugouts of the stand */
export function drawFrame(ground: Ground, shape: StandShape, rows: number): void {
  const { turn, floor, length } = shape;
  put(ground, 'part', shape.at(length / 2, 0.3, floor + 0.65), [length - 3, 1.3, 0.16], {
    turn,
    color: 0xe9eae8,
  });
  put(ground, 'part', shape.at(length / 2, 0.3, floor + 1.36), [length - 3, 0.07, 0.26], {
    turn,
    color: 0x8f9492,
  });
  for (let i = 1; i < BEAMS; i++) {
    const field = shape.field(i / BEAMS);
    if (field[3] < 4) continue;
    drawBeam(ground, shape, field, rows);
  }
  drawRoofLamps(ground, shape);
  drawDugouts(ground, shape);
}
