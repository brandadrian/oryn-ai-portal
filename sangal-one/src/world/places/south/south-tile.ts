import type { Object3D } from 'three';
import type { Random } from '../../../shared/random';
import type { Shore, WaterArea } from '../../../domain/city/water';
import type { TileView } from '../../city/district/tile-view';
import type { HouseLook } from '../place-kit/district-tile';

/** Corners of a flat area in metres: x, z */
export type Outline = readonly (readonly [x: number, z: number])[];

export type { Shore, WaterArea };

/** One tile of the measured city with what the south reads and adds */
export type SouthTile = TileView;

/** The water of the city, set up by the former script of the water */
export interface SouthWater {
  shoreNear: (tile: SouthTile, x: number, z: number, distance: number) => Shore | null;
  isInside: (water: WaterArea, x: number, z: number, margin: number) => boolean;
  /** A raft that swimmers keep away from */
  addRaft: (tile: SouthTile, middle: readonly [x: number, z: number]) => void;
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
export type QuarterHouses = Record<string, HouseLook>;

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
