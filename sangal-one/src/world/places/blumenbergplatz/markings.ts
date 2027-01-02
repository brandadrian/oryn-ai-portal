import type { Marking } from '../../../content/schemas/blumenbergplatz';
import type { ArrowKind, GroundPainter } from './ground-painter';
import type { Pair } from './levels';

type Of<Kind extends Marking['kind']> = Extract<Marking, { kind: Kind }>;

const ARROWS: Record<NonNullable<Of<'arrow'>['turns']>, ArrowKind> = { left: 'l', 'straight-right': 'gr' };
const CHECKER = { rows: 14, columns: 3, square: 0.47, slope: [-0.24, 0.97], step: [0.48, 0.1] } as const;
const LADDER = { width: 2, drift: -0.1, line: 0.13, rung: 0.12 };
const CROSS = { slope: 0.05, arm: 0.45 };

function drawLine(painter: GroundPainter, { points, width, paint, dash, twin }: Of<'line'>): void {
  const material = painter.materials[paint];
  if (!twin) {
    painter.line(points, { width, material, ...(dash ? { dash } : {}) });
    return;
  }
  const [acrossX, acrossZ] = twin.across;
  for (const offset of twin.offsets)
    painter.line(
      points.map(([x, z]): Pair => [x + offset * acrossX, z + offset * acrossZ]),
      { width, material, ...(dash ? { dash } : {}) },
    );
}

/** Blue and white squares across the Zwinglistrasse */
function drawCheckerboard(painter: GroundPainter, [startX, startZ]: Pair): void {
  const { blue, white } = painter.materials;
  for (let i = 0; i < CHECKER.rows; i++)
    for (let j = 0; j < CHECKER.columns; j++) {
      const along = i * CHECKER.square;
      const x = startX + along * CHECKER.slope[0] + j * CHECKER.step[0];
      const z = startZ + along * CHECKER.slope[1] + j * CHECKER.step[1];
      painter.line(
        [
          [x, z],
          [x, z + 0.46],
        ],
        { width: CHECKER.square, material: (i + j) % 2 ? blue : white },
      );
    }
}

/** Zigzag line along the bus bay */
function drawZigzag(painter: GroundPainter, { start, span, count, width, paint }: Of<'zigzag'>): void {
  const points: Pair[] = [];
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1);
    const [x, z] = [start[0] + span[0] * share, start[1] + span[1] * share];
    points.push(i % 2 ? [x + 1.5 - share * 0.2, z] : [x - 0.6, z + 0.5]);
  }
  painter.line(points, { width, material: painter.materials[paint] });
}

/** Parallel strokes from `start` over `span`, the first and the last on its ends */
function drawBays(painter: GroundPainter, { start, span, count, stroke, width, paint }: Of<'bays'>): void {
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1);
    const [x, z] = [start[0] + span[0] * share, start[1] + span[1] * share];
    painter.line(
      [
        [x, z],
        [x + stroke[0], z + stroke[1]],
      ],
      { width, material: painter.materials[paint] },
    );
  }
}

/** Parking places for motorcycles: two side lines and `count` fields between them */
function drawLadder(painter: GroundPainter, { from: [x, z], to: [toX, toZ], count }: Of<'ladder'>): void {
  const white = painter.materials.white;
  const { width, drift } = LADDER;
  painter.line(
    [
      [x, z],
      [toX, toZ],
    ],
    { width: LADDER.line, material: white },
  );
  painter.line(
    [
      [x + width, z + drift],
      [toX + width, toZ + drift],
    ],
    { width: LADDER.line, material: white },
  );
  for (let i = 0; i <= count; i++) {
    const share = i / count;
    const [rungX, rungZ] = [x + (toX - x) * share, z + (toZ - z) * share];
    painter.line(
      [
        [rungX, rungZ],
        [rungX + width, rungZ + drift],
      ],
      { width: LADDER.rung, material: white },
    );
  }
}

/** Crosses where parking is forbidden */
function drawCrosses(painter: GroundPainter, { x, rows, width, paint }: Of<'crosses'>): void {
  for (const z of rows)
    for (const side of [-1, 1]) {
      const middle = x + (z + 200) * CROSS.slope;
      painter.line(
        [
          [middle - CROSS.arm, z - CROSS.arm * side],
          [middle + CROSS.arm, z + CROSS.arm * side],
        ],
        { width, material: painter.materials[paint] },
      );
    }
}

/** Parking places beside the lane to the Grabenhalle */
function drawFields(
  painter: GroundPainter,
  { from: [x, z], to: [toX, toZ], count, stroke }: Of<'fields'>,
): void {
  for (let i = 0; i <= count; i++) {
    const share = i / count;
    const [startX, startZ] = [x + (toX - x) * share, z + (toZ - z) * share];
    painter.line(
      [
        [startX, startZ],
        [startX + stroke[0], startZ + stroke[1]],
      ],
      { width: 0.11, material: painter.materials.white },
    );
  }
}

const DRAW: { [Kind in Marking['kind']]: (painter: GroundPainter, marking: Of<Kind>) => void } = {
  line: drawLine,
  crossing: (painter, { from, to, count, direction, length }) => {
    painter.crossing([from, to], count, direction, length);
  },
  teeth: (painter, { from, to, count, paint, side }) => {
    painter.teeth([from, to], count, painter.materials[paint], side);
  },
  arrow: (painter, { tail, tip, turns }) => {
    painter.arrow(tail, tip, turns ? ARROWS[turns] : 'g');
  },
  hatch: (painter, { left, right, count }) => {
    painter.hatch(left, right, count);
  },
  word: (painter, { word, at, direction, size }) => {
    painter.word(word, at, direction, size);
  },
  checkerboard: (painter, { at }) => {
    drawCheckerboard(painter, at);
  },
  zigzag: drawZigzag,
  bays: drawBays,
  ladder: drawLadder,
  crosses: drawCrosses,
  fields: drawFields,
};

/** Lines, crossings, arrows and words on the streets, in the order of the content */
export function drawMarkings(painter: GroundPainter, markings: readonly Marking[]): void {
  for (const marking of markings)
    (DRAW[marking.kind] as (painter: GroundPainter, marking: Marking) => void)(painter, marking);
}
