import type { BufferGeometry, Group } from 'three';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';
import type { ColoredFaces } from '../place-kit/colored-faces';
import type { DistrictTile, DistrictTrees } from '../place-kit/district-tile';
import type { Bicycles } from './bicycles';
import type { SignPlace } from './university-materials';
import type { UniversityMaterials } from './university-materials';

/** What every part of the campus needs for drawing */
export interface UniversitySite {
  tools: PlaceTools;
  tile: DistrictTile;
  group: Group;
  batch: CityBatch;
  faces: ColoredFaces;
  materials: UniversityMaterials;
  trees: DistrictTrees;
  bicycles: Bicycles;
  /** One body of a wing sculpture, shared by all copies */
  wing: BufferGeometry;
  /** A sign of the picture with all signs */
  sign: (row: number, place: SignPlace) => void;
}
