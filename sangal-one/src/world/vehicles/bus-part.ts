// A part of a bus body while it is built, shared by the files that build it
import type * as THREE from 'three';
import type { BusLookContent, RoadVehiclesContent } from '../../content/schemas/road-vehicles';
import type { VehicleType } from '../../domain/traffic/vehicle';
import type { Bodywork, Corner } from './bodywork';

export type BusLookName = 'hess' | 'man' | 'post';
export type BusType = Pick<VehicleType, 'hl' | 'kind' | 'tails'>;

export interface BusStyle {
  look: BusLookContent;
  name: BusLookName;
  colors: RoadVehiclesContent['busColors'];
}

export interface BusPart {
  b: Bodywork;
  style: BusStyle;
  hl: number;
  part: number;
  /** Start of the body: behind the front for the front part */
  start: number;
  quad: (angle: Corner, other: Corner, cell: Corner, dist: Corner, color: THREE.ColorRepresentation) => void;
}
