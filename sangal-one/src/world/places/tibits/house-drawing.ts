import type { Material, MeshStandardMaterial } from 'three';
import type { TibitsContent } from '../../../content/schemas/tibits';
import type { Random } from '../../../shared/random';
import type { CityBatch } from '../../building-kit/city-batch';

export interface TibitsMaterials {
  stone: Material;
  relief: Material;
  tiles: Material;
  metal: Material;
  awning: Material;
  /** Glass of the hall with the light of the restaurant behind it */
  hallGlass: Material;
  frontLetters: MeshStandardMaterial;
  towerLetters: MeshStandardMaterial;
  entranceLetters: MeshStandardMaterial;
}

/** Colours of the parts of the facade kit */
export type TibitsColors = Record<keyof TibitsContent['colors'], number>;

/** What all parts of the house are drawn with */
export interface HouseDrawing {
  /** Always visible */
  main: CityBatch;
  /** Glazing bars and small ornaments, only visible from nearby */
  near: CityBatch;
  materials: TibitsMaterials;
  colors: TibitsColors;
  content: TibitsContent;
  /** Own sequence of this house, for curtains and blinds */
  random: Random;
}
