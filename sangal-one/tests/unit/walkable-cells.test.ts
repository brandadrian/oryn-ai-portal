import { describe, expect, it } from 'vitest';
import { isInGrid, WalkableCells } from '../../src/domain/map/walkable-cells';

const GRID = { west: -5, north: -5, columns: 20, rows: 20, size: 0.5 };
const START = { x: -4, z: -4 };
const free = () => true;

/** A wall from north to south in column 10 */
const isWall = (cell: number) => cell % GRID.columns === 10;

describe('WalkableCells', () => {
  it('finds the closest cell', () => {
    const cells = new WalkableCells(GRID, () => false, [START]);
    expect(cells.nearest({ x: 1.1, z: 2.2 }, free)).toEqual({ x: 1, z: 2 });
  });

  it('does not land behind a wall without a way around it', () => {
    const cells = new WalkableCells(GRID, isWall, [START]);
    expect(cells.nearest({ x: 3, z: 1 }, free)).toEqual({ x: -0.5, z: 1 });
  });

  it('takes the next cell if the first one is not free', () => {
    const cells = new WalkableCells(GRID, isWall, [START]);
    expect(cells.nearest({ x: 3, z: 1 }, (x) => x < -0.5)).toEqual({ x: -1, z: 1 });
  });

  it('knows when nothing is left', () => {
    expect(new WalkableCells(GRID, () => true, [START]).nearest(START, free)).toBeNull();
    expect(new WalkableCells(GRID, () => false, [START]).nearest(START, () => false)).toBeNull();
  });

  it('ends at the edges of the grid', () => {
    expect(isInGrid(GRID, { x: 4.9, z: 0 })).toBe(true);
    expect(isInGrid(GRID, { x: 5, z: 0 })).toBe(false);
    expect(isInGrid(GRID, { x: NaN, z: 0 })).toBe(false);
  });
});
