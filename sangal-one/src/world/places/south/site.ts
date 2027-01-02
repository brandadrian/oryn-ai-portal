import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import { HandPlace } from './hand-place';
import type { Labels } from './labels';
import type { SouthMaterials } from './materials';
import type { SouthTile, SouthWater } from './south-tile';

/** What every part of the south needs for drawing on one tile */
export interface SouthSite {
  tools: PlaceTools;
  batch: CityBatch;
  tile: SouthTile;
  water: SouthWater;
  materials: SouthMaterials;
  labels: Labels;
}

export const placeAt = (site: SouthSite, x: number, z: number, turn: number): HandPlace =>
  new HandPlace(site.batch, x, z, turn);
