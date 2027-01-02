/** Heights at regular distances, row by row from north to south */
export interface HeightGrid {
  heights: ArrayLike<number>;
  columns: number;
  rows: number;
  /** Distance between two heights in metres */
  step: number;
  /** North-west corner */
  x0: number;
  z0: number;
}

/** Keeps the place inside the last square of the grid. */
const clampToGrid = (place: number, count: number): number => Math.min(Math.max(place, 0), count - 1.001);

/** Height between the points of the grid, on the same two triangles per square that are drawn. */
export function heightInGrid(grid: HeightGrid, x: number, z: number): number {
  const { heights, columns, rows, step, x0, z0 } = grid;
  const alongRow = clampToGrid((x - x0) / step, columns);
  const alongColumn = clampToGrid((z - z0) / step, rows);
  const column = Math.floor(alongRow);
  const row = Math.floor(alongColumn);
  const [right, down] = [alongRow - column, alongColumn - row];
  const first = row * columns + column;
  const [here = 0, east = 0] = [heights[first], heights[first + 1]];
  const [south = 0, southEast = 0] = [heights[first + columns], heights[first + columns + 1]];
  return right + down <= 1
    ? here + (east - here) * right + (south - here) * down
    : southEast + (south - southEast) * (1 - right) + (east - southEast) * (1 - down);
}
