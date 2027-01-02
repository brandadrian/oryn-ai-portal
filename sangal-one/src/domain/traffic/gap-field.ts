// Grid with the distance to the next obstacle (houses, trees, stands, lamps), used by lanes and vehicles

export interface GapGrid {
  /** West and north edge in metres */
  x: number;
  z: number;
  /** Size of a cell in metres */
  s: number;
  /** Cells across and down */
  w: number;
  h: number;
  d: Float32Array | null;
}

/**
 * Turns blocked cells into distances in metres: two passes of a chamfer distance, forwards and backwards.
 * `isBlocked(n, x, z)` gets the cell index and a point inside the cell.
 */
export function fillGaps(
  grid: GapGrid,
  isBlocked: (index: number, x: number, z: number) => boolean,
): Float32Array {
  const { w: width, h: height, s: side } = grid;
  const dist = new Float32Array(width * height);
  for (let j = 0, index = 0; j < height; j++)
    for (let i = 0; i < width; i++, index++)
      dist[index] = isBlocked(index, grid.x + (i + 0.25) * side, grid.z + (j + 0.25) * side) ? 0 : 1e4;
  chamferPass(dist, width, 1);
  chamferPass(dist, width, -1);
  for (let index = 0; index < dist.length; index++)
    dist[index] = Math.max(0, valueOf(dist, index) * side - 0.25);
  return dist;
}

const valueOf = (dist: Float32Array, index: number) => dist[index] ?? 0;

/** One pass over all cells, forwards (1) or backwards (-1); the outer columns stay as they are */
function chamferPass(dist: Float32Array, width: number, pass: number): void {
  const from = pass > 0 ? 0 : dist.length - 1;
  for (let index = from; index >= 0 && index < dist.length; index += pass) {
    const i = index % width;
    if (i === 0 || i === width - 1) continue;
    let best = valueOf(dist, index);
    const above = index - pass * width;
    if (above >= 0 && above < dist.length)
      best = Math.min(
        best,
        valueOf(dist, above) + 1,
        valueOf(dist, above - 1) + Math.SQRT2,
        valueOf(dist, above + 1) + Math.SQRT2,
      );
    dist[index] = Math.min(best, valueOf(dist, index - pass) + 1);
  }
}

/** Free space at a point; outside the grid `beyond` answers. */
export function gapIn(grid: GapGrid, x: number, z: number, beyond: (x: number, z: number) => number): number {
  const i = Math.floor((x - grid.x) / grid.s);
  const j = Math.floor((z - grid.z) / grid.s);
  return i < 0 || j < 0 || i >= grid.w || j >= grid.h || !grid.d
    ? beyond(x, z)
    : (grid.d[j * grid.w + i] ?? 0);
}
