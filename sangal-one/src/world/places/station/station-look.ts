import type { StationContent } from '../../../content/schemas/station';
import type { StationMaterials } from './station-materials';
import type { StationSite } from './station-site';

/** What every part of the station draws with, the same on all tiles */
export interface StationLook {
  materials: StationMaterials;
  place: StationContent;
}

/** Draws one part of the station on the tile of the site */
export type DrawStationPart = (site: StationSite, look: StationLook) => void;
