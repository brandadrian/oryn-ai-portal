import type { BufferGeometry, Group, Material } from 'three';
import type { CityBatch } from '../../building-kit/city-batch';

/** A measured house of a tile, as the tile file describes it */
export interface DistrictHouse {
  id: string | number;
  /** Kind of house, it decides the colours of the walls */
  s: string;
  /** Number of roof triangles in the shapes of the tile */
  r: number;
  /** Walls: from x, z, to x, z in centimetres from the middle of the tile, base, eave, ridge in centimetres, marks */
  p: number[][];
}

/** Rectangle around an obstacle and its outline: min x, max x, min z, max z, outline x, z, … */
export type Solid = [number, number, number, number, ArrayLike<number>];

/** A tile of the measured districts while it is being built */
export interface DistrictTile {
  key: string;
  /** West edge of the tile */
  x0: number;
  cx: number;
  cz: number;
  houses: DistrictHouse[];
  /** Roof triangles, three corners of x, y, z in 2 cm steps from the middle of the tile */
  shapes: ArrayLike<number>;
  /** Column and row of the tile */
  i: number;
  j: number;
  /** Brooks: name, line x, z, … in centimetres from the middle of the tile */
  streams: [unknown, number[]][];
  solids: Solid[];
  /** Round obstacles: x, z, radius */
  trunks: [number, number, number][];
  /** Streets and ways: name, kind, …, line x, z, … in centimetres from the middle of the tile */
  roads: [string, string, unknown, unknown, number[]][];
  group: Group;
}

/** Look of a measured house that a place changes before its tile is built */
export interface HouseLook {
  hide?: boolean;
  wall?: number;
  roof?: number;
}

/** Draws the hand-built part of a place onto its tile */
export type DrawOnTile = (tile: DistrictTile, group: Group, batch: CityBatch) => void;
/** Paints onto the ground picture of a tile, first below the streets (phase 0), then above them (phase 1) */
export type PaintOnGround = (tile: DistrictTile, context: CanvasRenderingContext2D, phase: 0 | 1) => void;

/** What the measured districts offer to the hand-built places */
export interface Districts {
  /** Draws with the tile of this key, whenever it is built */
  onTile: (key: string, draw: DrawOnTile) => void;
  onGround: (paint: PaintOnGround) => void;
  /** Look of the measured houses by their id */
  houseLooks: Record<string, HouseLook>;
  /** True where a house or wall of the districts stands, or before the tile is built */
  isSolid: (x: number, z: number) => boolean;
  /** Height of the ground of a tile, also outside the old town */
  tileHeight: (tile: DistrictTile, x: number, z: number) => number;
  /** Shapes and material of the trees of the districts */
  trees: () => DistrictTrees;
}

export interface DistrictTrees {
  crown: BufferGeometry;
  stem: BufferGeometry;
  leaves: Material;
}
