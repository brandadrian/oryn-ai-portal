import type { Color, Group, InstancedMesh, Mesh, MeshStandardMaterial, Texture } from 'three';
import type { CityTile, TileHouse } from '../../../domain/city/tile';
import type { Stage, WaterArea } from '../../../domain/city/water';

export interface HouseView extends TileHouse {
  /** Colour of its walls */
  color?: Color;
}

/** Quarter of a tile. Only the quarters near the player have windows, doors and shops. */
export interface Quarter {
  walls: Mesh | null;
  cx: number;
  cz: number;
  kit: Group | null;
}

/** Trees are drawn twice: simple ones for far away, and crowns with leaves and trunks */
export type TileTrees = Record<'far' | 'near' | 'stem', InstancedMesh>;

/** What is drawn of a tile */
export interface TileView extends CityTile {
  houses: HouseView[];
  group: Group;
  floor: Mesh;
  groundMat: MeshStandardMaterial;
  /** Picture of the ground for far away and for nearby */
  coarse: Texture;
  fine?: Texture | null;
  leaves?: TileTrees | null;
  quarters: Quarter[];
  water?: WaterArea[];
  /** Landing stages that can be walked on */
  decks?: Stage[];
  /** Rafts on the water, nobody can walk on them */
  rafts?: (readonly [x: number, z: number])[];
}
