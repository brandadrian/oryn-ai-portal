import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { DistrictTile, Districts } from '../place-kit/district-tile';
import type { HallMaterials } from './materials';
import type { SouthKit, SouthPlace } from './south-kit';

/** What every part of the valley station needs for drawing */
export interface Site {
  tools: PlaceTools;
  districts: Districts;
  tile: DistrictTile;
  batch: CityBatch;
  south: SouthKit;
  materials: HallMaterials;
}

/** The hall: the long side and, across, the front */
export interface Hall {
  site: Site;
  long: SouthPlace;
  front: SouthPlace;
}
