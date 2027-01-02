import type { BusLine, LineStop } from '../../domain/transit/bus-route';
import type { RoadPiece } from '../../domain/transit/bus-turn';

/** A bus line as the riding keeps it: the line with the name of its goal and the stops with their place */
export interface RideLine extends BusLine {
  dest: string;
  stops: (LineStop & { s: number })[];
}

/** The state of a bus on its line */
export interface LineState {
  L: RideLine;
  ref: string;
  dest: string;
  /** Distance along the line */
  s: number;
  served: LineStop | null;
  /** Seconds the bus waits at a stop */
  wait: number;
  /** Seconds until it looks at the line again */
  look: number;
  /** Metres until the next stop, null if there is none in view */
  rem: number | null;
  /** Seconds the bus has been far from its line */
  lost: number;
  astray: boolean;
  stop?: LineStop;
}

/** The road the traffic drives a bus along */
export interface BusAi {
  path: PathPiece[];
  s: number;
  stuck: number;
  [key: string]: unknown;
}

/** A bus with the state that riding and stopping need */
export interface BusCar {
  x: number;
  z: number;
  a: number;
  v: number;
  type: { hl: number; hw: number; wb: number; kind: string; name: string; bit?: number };
  ai?: BusAi;
  line: LineState | null;
  /** The passenger asked to get off */
  off?: boolean;
  /** Metres still to drive before the passenger gets off again after there was no room */
  skip?: number;
  /** Seconds until a bus without a line looks for one */
  seek?: number;
  /** Seconds the bus stood at the end of the road network */
  edge?: number;
  left?: number;
}

/** What the game lets the buses know about the player */
export interface BusPlayer {
  x: number;
  z: number;
  a: number;
  v: number;
  drive: boolean;
  ride: unknown;
  passenger: BusCar | null;
  busInside: boolean;
  slide: number;
  steerNow: number;
  pitch: number;
  carLook: number;
  keys: Record<string, boolean>;
  camDistance: number;
  camHeading: number;
}

/** A road piece with a length, as the bus path is made of */
export interface PathPiece extends RoadPiece {
  len: number;
  lane: boolean;
}
