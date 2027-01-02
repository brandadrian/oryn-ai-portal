import type { Position } from '../../shared/geometry';

/** Place (x, y, z), size (width, height, depth) and optionally the tilt of a box */
export type BoxArgs = [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  tilt?: number,
];

/** What a train body builder can do. The body builder of the vehicles is handed in. */
export interface BodyBuilder {
  /** Area on both sides (or one: -1 or 1) from corners [along, height, half width] */
  side: (color: number, corners: readonly Position[], only?: number) => void;
  /** Area from corners [x, y, z] */
  flat: (color: number, ...corners: Position[]) => void;
  block: (color: number, ...box: BoxArgs) => void;
  pair: (color: number, ...box: BoxArgs) => void;
  wheels: (halfWidth: number, radius: number, axles: readonly number[], width?: number) => void;
  done: () => unknown;
}

/** Half the width of the train body in metres */
export const HALF_WIDTH = 1.2;
/** Height of the overhead wire in metres */
export const WIRE_HEIGHT = 5.5;

export const RED = 0xdb1f26;
export const DEEP = 0xb5161d;
export const BLACK = 0x14191d;
export const GREY = 0xd9dddd;
export const YELLOW = 0xf4c316;

/** Cross section of the body: [height, half width] */
const SECTION: readonly (readonly [number, number])[] = [
  [0.34, 1.12],
  [0.5, 1.19],
  [1.3, HALF_WIDTH],
  [2.62, HALF_WIDTH],
  [2.78, 1.19],
  [3.2, 1.09],
  [3.42, 0.86],
  [3.5, 0.3],
];

/** Front: set back of the windscreen by height, and the rounding in the plan view */
export const NOSE: readonly (readonly [number, number])[] = [
  [0.34, 0.3],
  [0.55, 0.08],
  [0.98, 0],
  [1.16, 0.22],
  [1.6, 0.42],
  [2.2, 0.68],
  [2.78, 0.95],
  [3.2, 1.16],
  [3.42, 1.4],
];
export const NOSE_PLAN: readonly (readonly [number, number])[] = [
  [1, 1.15],
  [0.985, 0.62],
  [0.9, 0.24],
  [0.6, 0.05],
  [0.25, 0],
  [-0.25, 0],
  [-0.6, 0.05],
  [-0.9, 0.24],
  [-0.985, 0.62],
  [-1, 1.15],
];

/** A piece of the train between two joints, seen from the front: length, axles from the middle of the piece, doors and windows [from, to] */
export interface CarPart {
  len: number;
  axles: readonly number[];
  door?: number;
  wins: readonly (readonly [number, number])[];
}

/** The parts: 0 head, 1 short middle part, 2 part before the middle of the train */
export const PARTS: readonly CarPart[] = [
  {
    len: 11.28,
    axles: [-2.75, -0.85],
    door: 7.43,
    wins: [
      [2.5, 3.5],
      [3.65, 5.05],
      [5.15, 6.5],
      [8.4, 9.75],
      [9.85, 11.1],
    ],
  },
  {
    len: 3.77,
    axles: [-0.95, 0.95],
    wins: [
      [0.12, 1.85],
      [1.95, 3.65],
    ],
  },
  {
    len: 9.36,
    axles: [1.49, 3.39],
    door: 3.05,
    wins: [
      [0.15, 2.1],
      [4, 5.6],
      [5.7, 7.3],
      [7.4, 9.2],
    ],
  },
];

/** The two rows of a table that hold a key, the last pair if the key is beyond the table */
function rowsAround(
  table: readonly (readonly [number, number])[],
  key: number,
): [from: number, low: number, to: number, high: number] {
  let i = 1;
  while (i < table.length - 1 && (table[i]?.[0] ?? 0) < key) i++;
  const [from = 0, low = 0] = table[i - 1] ?? [];
  const [to = 0, high = 0] = table[i] ?? [];
  return [from, low, to, high];
}

/** Half width of the body at a height */
export function widthAt(height: number): number {
  const [from, low, to, high] = rowsAround(SECTION, height);
  return low + (high - low) * Math.max(0, Math.min(1, (height - from) / (to - from)));
}

/** How far the windscreen is set back at a height */
export function setBack(height: number, nose: readonly (readonly [number, number])[] = NOSE): number {
  const [from, low, to, high] = rowsAround(nose, height);
  return low + ((high - low) * (height - from)) / (to - from);
}
