import type { Texture } from 'three';
import type { ServedTable } from '../../domain/people/beer-garden';
import type { Point } from '../../shared/geometry';
import type { Random } from '../../shared/random';
import type { SurfaceMaterials } from '../rendering/surface-materials';
import type { GroundHeight } from './batch-meshes';
import type { BuildingKit } from './building-kit';
import type { CommonShapes } from './common-shapes';
import type { ShopFrontBuilder } from './shop-front/shop-front-builder';

/** Everything that a place gets from the city. What it draws goes into the CityBatch that is handed in beside it. */
export interface PlaceTools {
  kit: BuildingKit;
  shopFronts: ShopFrontBuilder;
  shapes: CommonShapes;
  surfaces: SurfaceMaterials;
  /** The sequence that all painted surfaces share. The order of its calls must not change. */
  random: Random;
  /** False on weak devices, for smaller pictures */
  hasLargePictures: boolean;
  /** For the foot of walls. Only boxes are lifted onto the ground by themselves. */
  groundAt: GroundHeight;
  /** Picture file of the game by its name, already with repetition */
  loadPicture: (name: string) => Texture;
  /** A table of a restaurant outside: guests may sit there (FR-128) */
  addServedTable: (table: ServedTable) => void;
  /** Round obstacle for the player and the traffic */
  addObstacle: (place: Point, radius: number) => void;
}
