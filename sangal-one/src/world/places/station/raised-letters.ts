import type { WallPlane } from './wall-plane';

/** A stroke in a field of 1 by 1: middle, width and height */
type Stroke = readonly [x: number, y: number, width: number, height: number];

const THICK = 0.2;
const LOW = THICK / 2;
const HIGH = 1 - LOW;
const LEFT: Stroke = [LOW, 0.5, THICK, 1];
const RIGHT: Stroke = [HIGH, 0.5, THICK, 1];
const UPPER_RIGHT: Stroke = [HIGH, 0.72, THICK, 0.4];
const LOWER_RIGHT: Stroke = [HIGH, 0.28, THICK, 0.4];
const UPPER_LEFT: Stroke = [LOW, 0.72, THICK, 0.5];
const bar = (y: number, width = 1): Stroke => [width / 2, y, width, THICK * 0.72];
const TOP = bar(0.928);
const MIDDLE = bar(0.5);
const BOTTOM = bar(0.072);

/** Capitals made of straight strokes, as they are cut from sheet metal */
const GLYPHS: Readonly<Record<string, readonly Stroke[]>> = {
  A: [LEFT, RIGHT, TOP, bar(0.42)],
  B: [LEFT, bar(0.928, 0.88), bar(0.5, 0.88), bar(0.072, 0.88), UPPER_RIGHT, LOWER_RIGHT],
  C: [LEFT, TOP, BOTTOM],
  F: [LEFT, TOP, bar(0.5, 0.82)],
  H: [LEFT, RIGHT, MIDDLE],
  R: [LEFT, TOP, MIDDLE, UPPER_RIGHT, [0.8, 0.22, THICK, 0.46]],
  S: [TOP, MIDDLE, BOTTOM, UPPER_LEFT, LOWER_RIGHT],
  T: [TOP, [0.5, 0.5, THICK, 1]],
  U: [LEFT, RIGHT, BOTTOM],
};
const WIDTH = 0.66;
const STEP = 0.86;

/** True when every letter of the text can be drawn */
export const canWrite = (text: string): boolean =>
  Array.from(text).every((letter) => letter === ' ' || GLYPHS[letter]);

/** Length of a text on the wall for letters of this height */
export const textLength = (text: string, height: number): number =>
  ((text.length - 1) * STEP + WIDTH) * height;

/** Letters that stand out of a wall. They need no picture, so they cost no memory of the graphics card. */
export function drawRaisedLetters(
  plane: WallPlane,
  text: string,
  [along, y, out]: [number, number, number],
  { height, color }: { height: number; color: number },
): void {
  const start = along - textLength(text, height) / 2;
  Array.from(text).forEach((letter, index) => {
    for (const [x, up, width, tall] of GLYPHS[letter] ?? [])
      plane.add(
        'trim',
        [start + (index * STEP + x * WIDTH) * height, y + (up - 0.5) * height, out],
        [width * WIDTH * height, tall * height, 0.08],
        color,
      );
  });
}
