import type { Point } from '../../shared/geometry';

export interface CellGrid {
  west: number;
  north: number;
  columns: number;
  rows: number;
  /** Width of a cell in metres */
  size: number;
}

export const isInGrid = ({ west, north, columns, rows, size }: CellGrid, { x, z }: Point): boolean =>
  x > west && x < west + columns * size && z > north && z < north + rows * size;

/** All cells that can be reached on foot from the starts. Closed courtyards are not among them. */
export class WalkableCells {
  readonly #grid: CellGrid;
  readonly #isReachable: Uint8Array;

  /** `isBlocked` gets the number of the cell, counted row by row. */
  constructor(grid: CellGrid, isBlocked: (cell: number) => boolean, starts: readonly Point[]) {
    this.#grid = grid;
    this.#isReachable = new Uint8Array(grid.columns * grid.rows);
    this.#spread(isBlocked, starts);
  }

  /** The closest place that is free, or null. A cell that turns out not to be free is not offered again. */
  nearest(target: Point, isFree: (x: number, z: number) => boolean): Point | null {
    for (;;) {
      const cell = this.#nearestCell(target);
      if (cell === null) return null;
      const place = this.#placeOf(cell);
      if (isFree(place.x, place.z)) return place;
      this.#isReachable[cell] = 0;
    }
  }

  #spread(isBlocked: (cell: number) => boolean, starts: readonly Point[]): void {
    const { west, north, columns, rows, size } = this.#grid;
    const queue: number[] = [];
    const add = (i: number, j: number): void => {
      if (i <= 0 || j <= 0 || i >= columns - 1 || j >= rows - 1) return;
      const cell = j * columns + i;
      if (this.#isReachable[cell] || isBlocked(cell)) return;
      this.#isReachable[cell] = 1;
      queue.push(cell);
    };
    for (const { x, z } of starts) add(Math.round((x - west) / size), Math.round((z - north) / size));
    for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
      const i = cell % columns;
      const j = (cell - i) / columns;
      add(i + 1, j);
      add(i - 1, j);
      add(i, j + 1);
      add(i, j - 1);
    }
  }

  #nearestCell({ x, z }: Point): number | null {
    const { west, north, columns, rows, size } = this.#grid;
    const column = (x - west) / size;
    const row = (z - north) / size;
    let best: number | null = null;
    let shortest = Infinity;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < columns; i++) {
        if (!this.#isReachable[j * columns + i]) continue;
        const distance = (i - column) ** 2 + (j - row) ** 2;
        if (distance < shortest) [best, shortest] = [j * columns + i, distance];
      }
    return best;
  }

  #placeOf(cell: number): Point {
    const { west, north, columns, size } = this.#grid;
    return { x: (cell % columns) * size + west, z: Math.floor(cell / columns) * size + north };
  }
}
