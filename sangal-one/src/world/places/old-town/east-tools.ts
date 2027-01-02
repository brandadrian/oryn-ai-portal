import type { Material, Object3D } from 'three';
import type { BodyShapes } from '../../building-kit/body-collector';
import type { CityBatch } from '../../building-kit/city-batch';
import type { PlaceTools } from '../../building-kit/place-tools';

/** One measured wall: ends, foot, eave, ridge, whether it faces a street and whether it stands on a roof. */
export type SurveyedWall = readonly [
  x: number,
  z: number,
  u: number,
  v: number,
  base: number,
  eave: number,
  ridge: number,
  isAtStreet: number,
  isRaised: number,
  note: string,
  owner?: string,
];

/** One measured house: id, then the number of its roof and wall triangles, then its walls. */
export type SurveyedHouse = readonly [
  id: string,
  kind: number,
  x: number,
  z: number,
  roofCount: number,
  wallCount: number,
  walls: readonly SurveyedWall[],
];

/** Point of a road: east and south in metres */
export type RoadPoint = readonly [x: number, z: number];

/** The measured old town, as it was loaded. Fountains that a place draws itself are taken out of it. */
export interface OldTownSurvey {
  houses: readonly SurveyedHouse[];
  /** Index of the first wall triangle in `shapes` */
  roofs: number;
  /** Corners of all triangles, nine numbers per triangle in fiftieths of a metre */
  shapes: ArrayLike<number>;
  fountains: (readonly number[])[];
  /** Walls of Oberer Graben that are drawn by hand, by house */
  graben: Readonly<Record<string, readonly SurveyedWall[]>>;
  /** Roads from OpenStreetMap: id, points, bridge, kind, name */
  roads: readonly (readonly [string, readonly RoadPoint[], unknown, string, string])[];
}

/** What the places of the eastern old town need beside the building kit. */
export interface EastTools extends PlaceTools {
  /** For bodies that are drawn on their own, such as fountains and clock faces */
  scene: Object3D;
  bodies: BodyShapes;
  survey: OldTownSurvey;
  /** True inside the footprint of a measured house */
  isInsideHouse: (x: number, z: number) => boolean;
  /** Roof of the market houses */
  slate: Material;
  /** Roofs of the measured houses, the first is the most common one */
  roofTints: readonly Material[];
  flatRoof: Material;
  /** Cuts a road to the measured old town */
  clipToOldTown: (points: readonly RoadPoint[]) => RoadPoint[];
}

export interface EastSite {
  tools: EastTools;
  batch: CityBatch;
}
