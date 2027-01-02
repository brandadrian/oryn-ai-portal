/** The old town from above, one value for every quarter of a metre */
export interface Footprints {
  /** 1 where a house stands */
  grid: ArrayLike<number>;
  w: number;
  h: number;
  /** North-west corner */
  x0: number;
  z0: number;
}

const PER_METRE = 4;

export function isInHouse({ grid, w: width, h: height, x0, z0 }: Footprints, x: number, z: number): boolean {
  const column = Math.floor((x - x0) * PER_METRE);
  const row = Math.floor((z - z0) * PER_METRE);
  if (column < 0 || row < 0 || column >= width || row >= height) return false;
  return grid[row * width + column] === 1;
}
