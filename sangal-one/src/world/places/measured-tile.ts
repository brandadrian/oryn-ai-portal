import type { WallLine } from '../building-kit/wall-frame';

/** Walls of a measured house in centimetres from the middle of its tile: x, z, u, v, foot, eave, ridge, flags */
export type MeasuredWall = readonly number[];

/** A house of a tile of the measured city, as the tile file describes it. */
export interface MeasuredHouse {
  id: number | string;
  /** Walls */
  p: readonly MeasuredWall[];
  /** Number of roof and wall triangles in the shapes of the tile */
  r: number;
  w: number;
}

/** One tile of 200 by 200 metres of the measured city. */
export interface MeasuredTile {
  key: string;
  i: number;
  j: number;
  x0: number;
  z0: number;
  cx: number;
  cz: number;
  houses: readonly MeasuredHouse[];
  /** Corners of all triangles in fiftieths of a metre from the middle of the tile */
  shapes: ArrayLike<number>;
  /** Trees in centimetres from the middle: x, z, height, width */
  trees: [x: number, z: number, height: number, width: number][];
  /** Round obstacles of the tile: x, z, radius */
  trunks: [number, number, number][];
}

/** A wall in metres and in the world, with the flags of the measurement. */
export interface PlacedWall extends WallLine {
  flags: number;
}

/** The wall is inside the house or against a neighbour */
export const HIDDEN_WALL = 2;

/** Walls of a house of the tile in metres */
export function wallsOfHouse(tile: MeasuredTile, id: string): PlacedWall[] {
  const house = tile.houses.find((candidate) => String(candidate.id) === id);
  return (house?.p ?? []).map(([x = 0, z = 0, toX = 0, toZ = 0, base = 0, eave = 0, , flags = 0]) => ({
    from: { x: x / 100 + tile.cx, z: z / 100 + tile.cz },
    to: { x: toX / 100 + tile.cx, z: toZ / 100 + tile.cz },
    base: base / 100,
    eave: eave / 100,
    flags,
  }));
}

/** A wall line in content files: from, to, foot and eave */
export interface WallLineContent {
  from: readonly [x: number, z: number];
  to: readonly [x: number, z: number];
  base: number;
  eave: number;
}

export const readWallLine = ({ from: [x, z], to: [toX, toZ], base, eave }: WallLineContent): WallLine => ({
  from: { x, z },
  to: { x: toX, z: toZ },
  base,
  eave,
});
