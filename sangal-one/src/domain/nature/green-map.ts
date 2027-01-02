// Where grass grows, read from the painted ground: everything that is painted over a meadow is left out by itself

/** One value per square of the picture, 1 is grass */
export interface GreenMap {
  /** North-west corner in metres */
  x0: number;
  z0: number;
  /** Squares per metre */
  scale: number;
  columns: number;
  cells: Uint8Array;
}

/** How much more green than red and blue a colour needs */
const MORE_THAN_RED = 1.12;
const MORE_THAN_BLUE = 1.5;

/** `pixels` are red, green, blue and opacity of every square, row by row from the north. */
export function readGreenMap(
  pixels: ArrayLike<number>,
  columns: number,
  { x0, z0, scale }: Pick<GreenMap, 'x0' | 'z0' | 'scale'>,
): GreenMap {
  const cells = new Uint8Array(pixels.length / 4);
  for (let i = 0; i < cells.length; i++) {
    const [red = 0, green = 0, blue = 0] = [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]];
    cells[i] = green > red * MORE_THAN_RED && green > blue * MORE_THAN_BLUE ? 1 : 0;
  }
  return { x0, z0, scale, columns, cells };
}

export function isGreen({ x0, z0, scale, columns, cells }: GreenMap, x: number, z: number): boolean {
  const [column, row] = [Math.floor((x - x0) * scale), Math.floor((z - z0) * scale)];
  return column >= 0 && column < columns && row >= 0 && cells[row * columns + column] === 1;
}
