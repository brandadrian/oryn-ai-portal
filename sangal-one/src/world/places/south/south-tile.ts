import type { Object3D } from 'three';
import type { Random } from '../../../shared/random';
import type { MeasuredTile } from '../measured-tile';

/** Corners of a flat area in metres: x, z */
export type Outline = readonly (readonly [x: number, z: number])[];

/** A pond or pool of the tile with its level */
export interface WaterArea {
  outer: Outline;
  holes: readonly Outline[];
  level: number;
}

/** Nearest place on the shore, with the direction into the water (n) and along the shore (t) */
export interface Shore {
  x: number;
  z: number;
  nx: number;
  nz: number;
  tx: number;
  tz: number;
  level: number;
  w: WaterArea;
}

/** Outline that the player cannot walk through: smallest x, largest x, smallest z, largest z, corners */
export type Solid = [number, number, number, number, Float32Array];

/** A way of the tile: …, kind, bridge, …, corners in centimetres from the middle */
export type TileRoad = readonly [unknown, string, unknown, unknown, readonly number[]];

/** A painted area of the tile: kind and rings in centimetres from the middle */
export type TileArea = readonly [string, readonly (readonly number[])[]];

/** One tile of the measured city with what the south reads and adds */
export interface SouthTile extends MeasuredTile {
  water?: readonly WaterArea[];
  roads: readonly TileRoad[];
  areas: readonly TileArea[];
  solids: Solid[];
}

/** The water of the city, set up by the former script of the water */
export interface SouthWater {
  shoreNear: (tile: SouthTile, x: number, z: number, distance: number) => Shore | null;
  isInside: (water: WaterArea, x: number, z: number, margin: number) => boolean;
  /** Walkable rectangle over the water: middle, half length, half width, direction, height */
  addDeck: (
    tile: SouthTile,
    middle: readonly [x: number, z: number],
    half: readonly [number, number],
    turn: number,
    y: number,
  ) => void;
}

/** Looks of houses of the quarter by their number, as the quarter builder reads them */
export type QuarterHouses = Record<string, Record<string, unknown>>;

/** Tiles are built again and again, each time from the same numbers */
export type RandomFor = (id: number) => Random;

/** The group of the tile that takes round faces which are not collected */
export interface HandTile {
  tile: SouthTile;
  group: Object3D;
}

/** Adds an outline to the solids of the tile */
export function addSolid(tile: SouthTile, corners: Outline): void {
  const xs = corners.map((corner) => corner[0]);
  const zs = corners.map((corner) => corner[1]);
  tile.solids.push([
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...zs),
    Math.max(...zs),
    Float32Array.from(corners.flat()),
  ]);
}
