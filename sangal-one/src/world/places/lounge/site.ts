import type { BufferGeometry, Material, Object3D } from 'three';
import type { LoungeContent } from '../../../content/schemas/lounge';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { MeasuredTile } from '../measured-tile';
import type { MeasuredCity } from '../measured-walls';
import type { LoungeSurfaces } from './surfaces';
import type { SoftMesh } from './soft-mesh';

/** Lays triangles onto the terrain: corners and picture places in, the finer ones out */
export type Drape = (positions: number[], uvs: number[], split: boolean) => [number[], number[]];

/** What the lounge needs from the city around it */
export interface LoungeSurroundings {
  city: MeasuredCity;
  drape: Drape;
  isInCore: (x: number, z: number) => boolean;
  /** True inside a house of the old town */
  isInOldTownHouse: (x: number, z: number) => boolean;
  crown: BufferGeometry;
  leaves: Material;
  stem: BufferGeometry;
  bark: Material;
  umbrella: BufferGeometry;
}

/** A tile with its trees, which the red floor replaces */
export interface LoungeTile extends MeasuredTile {
  leaves?: Record<string, { setMatrixAt: (index: number, matrix: import('three').Matrix4) => void }>;
  solids: readonly [number, number, number, number, ArrayLike<number>][];
}

/** Everything that drawing one part of the lounge uses */
export interface LoungeSite {
  tools: PlaceTools;
  batch: CityBatch;
  group: Object3D;
  tile: LoungeTile;
  place: LoungeContent;
  surroundings: LoungeSurroundings;
  surfaces: LoungeSurfaces;
  mesh: SoftMesh;
  addObstacle: (x: number, z: number, radius: number) => void;
}
