// Turns the lines, arrows and crossings of the streets into small flat shapes
import type { StadiumStreetsContent } from '../../../../content/schemas/stadium-streets';

export type Place = readonly [x: number, z: number];
export type MarkColor = StadiumStreetsContent['lines'][number]['color'];
/** Flat shape without dents */
export interface Mark {
  color: MarkColor;
  corners: readonly Place[];
}

/** Longer pieces would sink into the ground */
const LONGEST_PIECE_M = 2;
/** Along and across its direction, seen from the middle */
const ARROW = {
  shaft: { from: -3, to: 1, half: 0.13 },
  head: [
    [1, -0.55],
    [3, 0],
    [1, 0.55],
  ],
  turn: { from: [-1.2, 0], to: [-0.1, 0.75], half: 0.13 },
  turnHead: [
    [-0.45, 1.05],
    [0.75, 1.3],
    [0.25, 0.25],
  ],
} as const;

const between = (from: Place, to: Place, share: number): Place => [
  from[0] + (to[0] - from[0]) * share,
  from[1] + (to[1] - from[1]) * share,
];
const lengthOf = (from: Place, to: Place): number => Math.hypot(to[0] - from[0], to[1] - from[1]);

function stroke(color: MarkColor, from: Place, to: Place, width: number): Mark[] {
  const length = lengthOf(from, to);
  if (!length) return [];
  const side: Place = [
    (-(to[1] - from[1]) / length) * (width / 2),
    ((to[0] - from[0]) / length) * (width / 2),
  ];
  const count = Math.ceil(length / LONGEST_PIECE_M);
  return Array.from({ length: count }, (_, i) => {
    const [start, end] = [between(from, to, i / count), between(from, to, (i + 1) / count)];
    return {
      color,
      corners: [
        [start[0] - side[0], start[1] - side[1]],
        [end[0] - side[0], end[1] - side[1]],
        [end[0] + side[0], end[1] + side[1]],
        [start[0] + side[0], start[1] + side[1]],
      ],
    };
  });
}

/** Parts of a line that are painted, the dashes run on around its corners. */
export function* dashesOf(
  points: readonly Place[],
  dash?: readonly [number, number],
): Generator<[Place, Place]> {
  let at = 0;
  for (const [i, to] of points.slice(1).entries()) {
    const from = points[i] ?? to;
    const length = lengthOf(from, to);
    if (!dash) yield [from, to];
    else {
      const period = dash[0] + dash[1];
      for (let start = -(at % period); start < length; start += period) {
        const [first, last] = [Math.max(0, start), Math.min(length, start + dash[0])];
        if (last > first) yield [between(from, to, first / length), between(from, to, last / length)];
      }
    }
    at += length;
  }
}

function arrowMarks({ at, toward, turn }: StadiumStreetsContent['arrows'][number]): Mark[] {
  const size = Math.hypot(...toward);
  const [dx, dz] = [toward[0] / size, toward[1] / size];
  const side = turn === 'left' ? -1 : 1;
  const place = ([along, across]: Place): Place => [
    at[0] + dx * along - dz * across * side,
    at[1] + dz * along + dx * across * side,
  ];
  const { shaft, head, turn: bend, turnHead } = ARROW;
  const marks = [
    ...stroke('white', place([shaft.from, 0]), place([shaft.to, 0]), shaft.half * 2),
    { color: 'white' as const, corners: head.map(place) },
  ];
  if (!turn) return marks;
  return [
    ...marks,
    ...stroke('white', place(bend.from), place(bend.to), bend.half * 2),
    { color: 'white', corners: turnHead.map(place) },
  ];
}

function barMarks({ color, from, to, count, shape, width }: StadiumStreetsContent['bars'][number]): Mark[] {
  return Array.from({ length: count }, (_, i) => between(from, to, i / (count - 1))).flatMap(([x, z]) =>
    [...dashesOf(shape)].flatMap(([start, end]) =>
      stroke(color, [x + start[0], z + start[1]], [x + end[0], z + end[1]], width),
    ),
  );
}

export const marksOf = ({ lines, arrows, bars }: StadiumStreetsContent): Mark[] => [
  ...lines.flatMap(({ color, width, points, dash }) =>
    [...dashesOf(points, dash)].flatMap(([from, to]) => stroke(color, from, to, width)),
  ),
  ...arrows.flatMap(arrowMarks),
  ...bars.flatMap(barMarks),
];
