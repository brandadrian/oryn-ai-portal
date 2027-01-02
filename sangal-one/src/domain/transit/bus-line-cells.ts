import type { BusLine } from './bus-route';

/** Width of the cells in metres; the cells next to one with a line count too */
const CELL = 6;
const STEP = 3;

const cellOf = (i: number, j: number): string => `${i},${j}`;

function cellsOf(lines: Iterable<Pick<BusLine, 'x' | 'z' | 'at'>>): Set<string> {
  const cells = new Set<string>();
  for (const { x, z, at } of lines)
    for (let i = 1; i < x.length; i++) {
      const [fromX, fromZ] = [x[i - 1] ?? 0, z[i - 1] ?? 0];
      const [alongX, alongZ] = [(x[i] ?? 0) - fromX, (z[i] ?? 0) - fromZ];
      const steps = Math.ceil(((at[i] ?? 0) - (at[i - 1] ?? 0)) / STEP) || 1;
      for (let step = 0; step <= steps; step++)
        cells.add(
          cellOf(
            Math.round((fromX + (alongX * step) / steps) / CELL),
            Math.round((fromZ + (alongZ * step) / steps) / CELL),
          ),
        );
    }
  return cells;
}

/**
 * Tells whether a bus line runs near a place. There buses may use narrow streets too.
 * `linesOf` is asked at the first question, as the lines are set up later than the streets.
 */
export function createLineCheck(
  linesOf: () => Iterable<Pick<BusLine, 'x' | 'z' | 'at'>>,
): (x: number, z: number) => boolean {
  let cells: Set<string> | null = null;
  return (x, z) => {
    cells ??= cellsOf(linesOf());
    const middleI = Math.round(x / CELL);
    const middleJ = Math.round(z / CELL);
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) if (cells.has(cellOf(middleI + i, middleJ + j))) return true;
    return false;
  };
}
