import type { BufferGeometry, Group, Material } from 'three';
import type { CityBatch } from '../../building-kit/city-batch';
import type { HouseUse } from '../../../domain/city/tile';
import type { HouseView, TileView } from '../../city/district/tile-view';
import type { HouseChanges } from '../../city/invented-style';

/** A tile of the measured districts while it is being built */
export type DistrictTile = TileView;
export type DistrictHouse = HouseView;
export type { Solid } from '../../../domain/city/tile';

/** Look of a measured house that a place changes before its tile is built */
export interface HouseLook extends Omit<HouseChanges, 'wall' | 'base' | 'random'> {
  /** Is not drawn, because a place draws it by hand */
  hide?: boolean;
  /** Colours */
  wall?: number | undefined;
  roof?: number | undefined;
  /** Walls with wooden shingles */
  shingle?: boolean | undefined;
  /** Kind of house that the invented parts follow */
  looksLike?: HouseUse | undefined;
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
