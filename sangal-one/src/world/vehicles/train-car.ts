import type { Position } from '../../shared/geometry';
import {
  BLACK,
  DEEP,
  GREY,
  NOSE,
  NOSE_PLAN,
  PARTS,
  RED,
  setBack,
  widthAt,
  WIRE_HEIGHT,
  YELLOW,
  type BodyBuilder,
  type CarPart,
} from './train-model';

/** Which piece of the train and how it is seen */
export interface CarOptions {
  part: number;
  /** The last piece has red lights at the back instead of white ones at the front */
  tail: boolean;
  /** The line colour strip that shows the direction */
  yellow: boolean;
  /** Seats and all the detail */
  detailed: boolean;
  lamp: number;
}

/** What a piece is drawn with: the body and the glass builder and the measures of the piece */
interface Car {
  part: number;
  info: CarPart;
  body: BodyBuilder;
  glass: BodyBuilder;
  /** Half length */
  half: number;
  /** The front end of the painted sides */
  start: number;
}

const LIGHT_GREY = 0xf2f2ee;
const PANTOGRAPH = 0x26292b;

/** A coloured strip along the side between two heights and two places along the piece. */
function strip(
  car: Car,
  color: number,
  heights: readonly [number, number],
  span: readonly [number, number],
  extra: { offset?: number; glass?: boolean } = {},
): void {
  const [low, high] = heights;
  const [from, to] = span;
  const offset = extra.offset ?? 0;
  (extra.glass ? car.glass : car.body).side(
    color,
    [
      [from, low, widthAt(low) + offset],
      [from, high, widthAt(high) + offset],
      [to, high, widthAt(high) + offset],
      [to, low, widthAt(low) + offset],
    ],
    0,
  );
}

const place = (car: Car, distance: number): number => distance - car.half;

function paintSides(car: Car, yellow: boolean): void {
  const { start, half } = car;
  strip(car, DEEP, [0.34, 0.5], [start, half]);
  strip(car, RED, [0.5, 1.3], [start, half]);
  strip(car, LIGHT_GREY, [2.62, 2.78], [start, half]);
  if (yellow) strip(car, YELLOW, [2.63, 2.77], [start, half], { offset: 0.006 });
  strip(car, RED, [2.78, 3.2], [start, half]);
  strip(car, RED, [3.2, 3.42], [start, half]);
  strip(car, DEEP, [3.42, 3.5], [start, half]);
  car.body.flat(0xa81a20, [-0.3, 3.5, start], [0.3, 3.5, start], [0.3, 3.5, half], [-0.3, 3.5, half]);
}

/** Window band: black posts, glass in between */
function windows(car: Car): void {
  const { info } = car;
  const holes = [...info.wins];
  if (info.door) holes.push([info.door - 0.8, info.door + 0.8]);
  holes.sort((one, two) => one[0] - two[0]);
  let from = car.part ? 0 : 2.35;
  for (const [begin, end] of [...holes, [info.len, info.len] as const]) {
    if (begin > from) strip(car, BLACK, [1.3, 2.62], [place(car, from), place(car, begin)]);
    from = end;
  }
  for (const [begin, end] of info.wins) {
    const span: [number, number] = [place(car, begin), place(car, end)];
    strip(car, 0xffffff, [1.3, 2.62], span, { offset: -0.01, glass: true });
    strip(car, BLACK, [1.3, 1.38], span, { offset: 0.004 });
    strip(car, BLACK, [2.5, 2.62], span, { offset: 0.004 });
  }
}

/** Doors: two light grey leaves with high glass */
function doors(car: Car): void {
  if (!car.info.door) return;
  for (const shift of [-0.4, 0.4]) {
    const z = place(car, car.info.door) + shift;
    strip(car, GREY, [0.42, 0.62], [z - 0.385, z + 0.385], { offset: 0.012 });
    strip(car, GREY, [2.5, 2.6], [z - 0.385, z + 0.385], { offset: 0.012 });
    for (const side of [-0.33, 0.33])
      strip(car, GREY, [0.42, 2.6], [z + side - 0.06, z + side + 0.06], { offset: 0.012 });
    strip(car, 0xffffff, [0.62, 2.5], [z - 0.3, z + 0.3], { offset: 0.004, glass: true });
  }
}

/** Inside: floor, ceiling with light, seats */
function interior(car: Car, detailed: boolean): void {
  const { body, info, half, start } = car;
  body.block(0x5a5d60, 0, 0.4, (start + half) / 2, 2.2, 0.06, half - start);
  body.block(0xe9e6da, 0, 2.66, (start + half) / 2, 2, 0.05, half - start);
  if (!detailed) return;
  for (let distance = car.part ? 0.7 : 3.6; distance < info.len - 0.4; distance += 0.92) {
    if (info.door && Math.abs(distance - info.door) <= 1.25) continue;
    const z = place(car, distance);
    for (const side of [-1, 1]) {
      body.block(0x3f4a58, side * 0.72, 0.98, z, 0.78, 0.12, 0.46);
      body.block(0x3f4a58, side * 0.72, 1.36, z + 0.24, 0.78, 0.78, 0.1);
      body.block(0xb5232a, side * 0.72, 1.72, z + 0.24, 0.7, 0.12, 0.12);
    }
  }
}

/** Roof: equipment under light hoods */
function roof(car: Car): void {
  const { body, part } = car;
  if (part === 1) {
    body.block(0xc9cccc, 0, 3.58, 0, 1.5, 0.2, 2.4);
    return;
  }
  body.block(0xc9cccc, 0, 3.6, part ? -0.6 : 1.6, 1.6, 0.24, part ? 4.6 : 3.4);
  body.block(0x6e7476, 0, 3.66, part ? 3 : -1.2, 1.3, 0.3, 1.3);
  for (let i = 0; i < 4; i++)
    body.block(0x2c3033, 0, 3.73, (part ? -0.6 : 1.6) + (i - 1.5) * 0.7, 1.2, 0.02, 0.4);
}

/** Bogie and wheels, and the dark frame at the ends where the pieces join */
function underframe(car: Car): void {
  const { body, info, half } = car;
  const mid = ((info.axles[0] ?? 0) + (info.axles[1] ?? 0)) / 2;
  body.pair(0x23272a, 1.09, 0.42, mid, 0.24, 0.26, 2.5);
  body.block(0x23272a, 0, 0.36, mid, 1.7, 0.3, 2.3);
  body.wheels(0.66, 0.33, info.axles, 0.14);
  body.pair(DEEP, 1.19, 0.6, mid, 0.03, 0.1, 2.9);
  for (const z of car.part ? [-half, half] : [half])
    body.flat(BLACK, [-1.15, 0.4, z], [1.15, 0.4, z], [1.05, 3.3, z], [-1.05, 3.3, z]);
}

/** A point on the front, by its row (height) and column (across) */
function nosePoint(car: Car, row: number, column: number): Position {
  const height = NOSE[row]?.[0] ?? 0;
  const [share = 0, depth = 0] = NOSE_PLAN[column] ?? [];
  return [
    share * (widthAt(height) - (row < 1 ? 0.05 : 0)),
    height,
    -car.half + (NOSE[row]?.[1] ?? 0) + depth * (1 + row * 0.02),
  ];
}

/** Colour of a piece of the front */
function noseColor(height: number, column: number): number {
  const edge = column < 1 || column > 7;
  if (height < 0.98) return height < 0.5 ? DEEP : RED;
  if (height >= 3.2) return edge ? RED : BLACK;
  return height < 1.16 || edge || column < 2 || column > 6 ? BLACK : 0x2b3a43;
}

function noseFront(car: Car): void {
  const { body, start } = car;
  for (let row = 0; row < NOSE.length - 1; row++) {
    const height = NOSE[row]?.[0] ?? 0;
    for (let column = 0; column < NOSE_PLAN.length - 1; column++)
      body.flat(
        noseColor(height, column),
        nosePoint(car, row, column),
        nosePoint(car, row, column + 1),
        nosePoint(car, row + 1, column + 1),
        nosePoint(car, row + 1, column),
      );
    // Side between the front and the first window
    for (const [column, side] of [
      [0, 1],
      [9, -1],
    ] as const) {
      const near = nosePoint(car, row, column);
      const far = nosePoint(car, row + 1, column);
      let color = RED;
      if (height < 1.16) color = height < 0.5 ? DEEP : RED;
      else if (height < 2.78) color = BLACK;
      body.flat(
        color,
        near,
        far,
        [side * widthAt(far[1]), far[1], start],
        [side * widthAt(near[1]), near[1], start],
      );
    }
  }
  body.flat(
    RED,
    nosePoint(car, 8, 0),
    nosePoint(car, 8, 9),
    [-widthAt(3.42), 3.42, start],
    [widthAt(3.42), 3.42, start],
  );
  body.block(0x2c3033, 0, 0.3, -car.half + 0.55, 1.9, 0.16, 0.5);
}

/** Vents, wiper and lights of the front */
function noseLights(car: Car, options: CarOptions): void {
  const { body, half } = car;
  for (let i = 0; i < 4; i++)
    strip(car, 0x5a0d12, [2.9 + i * 0.08, 2.93 + i * 0.08], [place(car, 1.75), place(car, 2.6)], {
      offset: 0.006,
    });
  body.block(0x0a0c0d, 0.2, 1.5, -half + 0.33, 0.9, 0.03, 0.03, 0);
  for (const side of [-1, 1]) {
    const z = (height: number): number => -half + setBack(height) + 0.05;
    if (options.tail) {
      body.block(0xe01b12, side * 0.86, 1.08, z(1.08) + 0.08, 0.26, 0.1, 0.1);
      body.block(0xe01b12, side * 0.3, 3.06, z(3.06) - 0.06, 0.1, 0.06, 0.06);
    } else {
      body.block(options.lamp, side * 0.86, 1.08, z(1.08) + 0.08, 0.2, 0.1, 0.1);
      body.block(options.lamp, side * 0.6, 1.07, z(1.07), 0.14, 0.08, 0.08);
    }
  }
  if (!options.tail) body.block(options.lamp, 0, 3.3, -half + 1.2, 0.14, 0.08, 0.08);
}

/** One arm of the pantograph on both sides, from (height, along) to (height, along) */
function pantographArm(
  body: BodyBuilder,
  from: readonly [number, number],
  to: readonly [number, number],
): void {
  const [y, z] = from;
  const [high, far] = to;
  for (const side of [-1, 1]) {
    const wide = 0.035;
    body.flat(
      PANTOGRAPH,
      [side * 0.28 - wide, y, z],
      [side * 0.28 + wide, y, z],
      [side * 0.1 + wide, high, far],
      [side * 0.1 - wide, high, far],
    );
    body.flat(
      PANTOGRAPH,
      [side * 0.28, y - wide, z],
      [side * 0.28, y + wide, z],
      [side * 0.1, high + wide, far],
      [side * 0.1, high - wide, far],
    );
  }
}

/** Pantograph: raised at the front, folded at the back */
function pantograph(car: Car, tail: boolean): void {
  const { body } = car;
  const z0 = place(car, 3.3);
  body.block(0x3a3f42, 0, 3.62, z0, 1.2, 0.12, 1.1);
  if (tail) {
    pantographArm(body, [3.72, z0 + 0.5], [3.86, z0 - 1]);
    pantographArm(body, [3.86, z0 - 1], [3.92, z0 + 0.3]);
    body.block(PANTOGRAPH, 0, 3.95, z0 + 0.35, 1.5, 0.05, 0.3);
    return;
  }
  pantographArm(body, [3.7, z0 - 0.4], [4.6, z0 + 1]);
  pantographArm(body, [4.6, z0 + 1], [WIRE_HEIGHT - 0.06, z0 - 0.1]);
  body.block(PANTOGRAPH, 0, WIRE_HEIGHT - 0.05, z0 - 0.1, 1.5, 0.05, 0.07);
  body.block(PANTOGRAPH, 0, WIRE_HEIGHT - 0.05, z0 + 0.2, 1.5, 0.05, 0.07);
}

/** Draws one piece of the train: body and glass go into the two builders. */
export function drawCar(options: CarOptions, body: BodyBuilder, glass: BodyBuilder): void {
  const info = PARTS[options.part];
  if (!info) throw new Error('No such part of the train');
  const half = info.len / 2;
  const car: Car = { part: options.part, info, body, glass, half, start: options.part ? -half : 2.35 - half };
  paintSides(car, options.yellow);
  windows(car);
  doors(car);
  interior(car, options.detailed);
  roof(car);
  underframe(car);
  if (options.part) return;
  noseFront(car);
  noseLights(car, options);
  pantograph(car, options.tail);
}
