// Where shutters fit beside the windows of a front

/** Middle and size of a window on its wall, in metres */
export interface Opening {
  along: number;
  up: number;
  width: number;
  height: number;
}

export interface Leaf {
  along: number;
  width: number;
}

/** Between the window and its shutter, for the frame */
const FRAME_M = 0.06;
/** Between two shutters, or a shutter and the end of the wall */
const APART_M = 0.03;
/** A narrower shutter would look like a board */
const NARROWEST_M = 0.2;

/** Free wall on one side of a window. Two windows share the wall between them. */
function roomBeside(opening: Opening, row: readonly Opening[], wall: number, side: 1 | -1): number {
  const edge = side * opening.along + opening.width / 2;
  const gaps = row
    .filter((other) => side * (other.along - opening.along) > 0)
    .map((other) => (side * other.along - other.width / 2 - edge) / 2);
  return Math.min(wall / 2 - edge, ...gaps);
}

/** Both shutters of a window, as wide as half the window or as the wall allows. None where the wall is too narrow. */
export function shuttersBeside(opening: Opening, row: readonly Opening[], wall: number): Leaf[] {
  const sides = [-1, 1] as const;
  const room = Math.min(...sides.map((side) => roomBeside(opening, row, wall, side)));
  const width = Math.min(opening.width / 2, room - FRAME_M - APART_M);
  if (width < NARROWEST_M) return [];
  return sides.map((side) => ({
    along: opening.along + side * (opening.width / 2 + FRAME_M + width / 2),
    width,
  }));
}
