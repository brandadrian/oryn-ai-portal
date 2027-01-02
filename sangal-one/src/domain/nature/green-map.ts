// Where grass grows, read from the painted ground: everything that is painted over a meadow is left out by itself

/** One value per square of the picture: 1 is grass that somebody cuts, 2 is open land */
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

/** Largest difference of a colour, pictures are not exact at the edges */
const SAME_COLOR = 4;

/** `pixels` are red, green, blue and opacity of every square, row by row from the north. `open` is the colour of open land. */
export function readGreenMap(
  pixels: ArrayLike<number>,
  columns: number,
  { x0, z0, scale }: Pick<GreenMap, 'x0' | 'z0' | 'scale'>,
  open?: readonly [red: number, green: number, blue: number],
): GreenMap {
  const cells = new Uint8Array(pixels.length / 4);
  for (let i = 0; i < cells.length; i++) {
    const [red = 0, green = 0, blue = 0] = [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]];
    const isGrass = green > red * MORE_THAN_RED && green > blue * MORE_THAN_BLUE;
    const isOpen = open?.every(
      (value, part) => Math.abs(value - ([red, green, blue][part] ?? 0)) <= SAME_COLOR,
    );
    cells[i] = isGrass ? (isOpen ? 2 : 1) : 0;
  }
  return { x0, z0, scale, columns, cells };
}

function valueAt({ x0, z0, scale, columns, cells }: GreenMap, x: number, z: number): number {
  const [column, row] = [Math.floor((x - x0) * scale), Math.floor((z - z0) * scale)];
  return column >= 0 && column < columns && row >= 0 ? (cells[row * columns + column] ?? 0) : 0;
}

export const isGreen = (map: GreenMap, x: number, z: number): boolean => valueAt(map, x, z) > 0;
/** Land that is neither park nor garden nor pitch */
export const isOpenLand = (map: GreenMap, x: number, z: number): boolean => valueAt(map, x, z) === 2;
