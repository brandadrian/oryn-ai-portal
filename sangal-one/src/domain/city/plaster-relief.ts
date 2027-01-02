import type { Random } from '../../shared/random';

/** Waves of the plaster: how many bumps fit on one side of the picture, and how high they are */
const WAVES = [
  [8, 0.5],
  [32, 0.7],
  [128, 1],
] as const;

const smooth = (value: number): number => value * value * (3 - 2 * value);

/** Heights from -1 to 1 that fit together at the edges */
function addWave(
  heights: Float32Array,
  side: number,
  [bumps, strength]: readonly [number, number],
  random: Random,
): void {
  const knots = Float32Array.from({ length: bumps * bumps }, () => (random() * 2 - 1) * strength);
  const knot = (x: number, y: number): number => knots[(y % bumps) * bumps + (x % bumps)] ?? 0;
  for (let y = 0; y < side; y++) {
    const down = (y / side) * bumps;
    const row = Math.floor(down);
    const lower = smooth(down - row);
    for (let x = 0; x < side; x++) {
      const across = (x / side) * bumps;
      const column = Math.floor(across);
      const right = smooth(across - column);
      const top = knot(column, row) * (1 - right) + knot(column + 1, row) * right;
      const bottom = knot(column, row + 1) * (1 - right) + knot(column + 1, row + 1) * right;
      const index = y * side + x;
      heights[index] = (heights[index] ?? 0) + top * (1 - lower) + bottom * lower;
    }
  }
}

/** Light on rough plaster, lit from the top left: above 0 a pixel faces the light, below 0 it lies in the shade. */
export function plasterRelief(side: number, random: Random): Float32Array {
  const heights = new Float32Array(side * side);
  for (const wave of WAVES) addWave(heights, side, wave, random);
  return heights.map((height, index) => {
    const x = (index + 1) % side;
    const y = (Math.floor(index / side) + 1) % side;
    return height - (heights[y * side + x] ?? 0);
  });
}
