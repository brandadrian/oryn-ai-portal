import type { PlaceTools } from '../../building-kit/place-tools';
import type { DistrictTile, Districts } from '../place-kit/district-tile';
import { measuredWallsOf } from '../place-kit/measured-walls';
import { Facade, type Pens } from './facade';
import type { LandmarkMaterials } from './materials';

/** What a landmark needs for drawing onto its tile */
export interface CitySite extends Pens {
  tools: PlaceTools;
  materials: LandmarkMaterials;
}

/** The same on a tile of the districts */
export interface Site extends CitySite {
  districts: Districts;
  tile: DistrictTile;
}

/** The measured walls of a house, ready to be drawn on */
export const facadesOf = (site: Site, house: string): Facade[] =>
  measuredWallsOf(site.tile, house).map((wall) => new Facade(wall, site));
