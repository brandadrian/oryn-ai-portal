// Types of the street net outside the old town, shared by the files that build it
import type { RoadTrafficContent } from '../../content/schemas/road-traffic';
import type { NetTools } from './district-curves';
import type { District } from './district-ground';
import type { Coordinate, Segment } from './segment';

export type DistrictRules = RoadTrafficContent['districts'];

export interface NetNode {
  x: number;
  z: number;
  id: number;
  e: Edge[];
  /** At the edge of the net, or inside the street net of the old town */
  rim: boolean;
  core: boolean;
}

export interface Edge {
  a: NetNode;
  b: NetNode;
  kind: string;
  one: unknown;
  deck: boolean;
  bus: boolean;
  /** Half width of the road */
  w: number;
}

/** A street from crossing to crossing */
export interface Chain {
  one: unknown;
  deck: boolean;
  lim: number;
  major: boolean;
  w: number;
  from: NetNode;
  to: NetNode;
  edges: Edge[];
  p: Coordinate[];
  len: number;
  busOnly?: boolean;
  round?: boolean;
  short?: boolean;
}

export interface DistrictNet {
  x: number;
  z: number;
  segs: Segment[];
  /** Curves from the lanes of the old town into this net: [lane of the old town, curve] */
  links: [Segment, Segment][];
  twins: Map<string, Segment>;
  lanes?: Segment[];
}

export interface NetWorld extends NetTools {
  rules: DistrictRules;
  /** Radius of the net around its middle */
  radius: number;
  tilesAround: (x: number, z: number, dist: number) => string[];
  tileAt: (key: string) => District | undefined;
  isInOldTownNet: (point: Coordinate) => boolean;
  isAtOldTownRim: (x: number, z: number) => boolean;
  /** Lanes of the old town */
  coreSegs: readonly Segment[];
  onBusLine: (x: number, z: number) => boolean;
  /** Height of a bridge deck above the ground, null without one */
  deckHeight: (x: number, z: number) => number;
  roadWidth: (kind: string) => number;
}

export interface DistrictLane {
  p: Coordinate[];
  c: Chain;
  cut: [number, number];
  from: NetNode;
  to: NetNode;
  first?: Segment;
  last?: Segment;
}
