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
  isBlocked: (n: number, x: number, z: number) => boolean,
): Float32Array {
  const { w, h, s } = grid;
  const d = new Float32Array(w * h);
  for (let j = 0, n = 0; j < h; j++)
    for (let i = 0; i < w; i++, n++)
      d[n] = isBlocked(n, grid.x + (i + 0.25) * s, grid.z + (j + 0.25) * s) ? 0 : 1e4;
  const diagonal = Math.SQRT2;
  for (const pass of [1, -1]) {
    const from = pass > 0 ? 0 : w * h - 1;
    for (let n = from; n >= 0 && n < w * h; n += pass) {
      const i = n % w;
      let best = d[n] ?? 0;
      if (i > 0 && i < w - 1) {
        const m = n - pass * w;
        if (m >= 0 && m < w * h)
          best = Math.min(best, (d[m] ?? 0) + 1, (d[m - 1] ?? 0) + diagonal, (d[m + 1] ?? 0) + diagonal);
        best = Math.min(best, (d[n - pass] ?? 0) + 1);
      }
      d[n] = best;
    }
  }
  for (let n = 0; n < d.length; n++) d[n] = Math.max(0, (d[n] ?? 0) * s - 0.25);
  return d;
}

/** Free space at a point; outside the grid `beyond` answers. */
export function gapIn(grid: GapGrid, x: number, z: number, beyond: (x: number, z: number) => number): number {
  const i = Math.floor((x - grid.x) / grid.s);
  const j = Math.floor((z - grid.z) / grid.s);
  return i < 0 || j < 0 || i >= grid.w || j >= grid.h || !grid.d
    ? beyond(x, z)
    : (grid.d[j * grid.w + i] ?? 0);
}
