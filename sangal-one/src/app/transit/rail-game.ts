import type { Halt } from '../../domain/transit/timetable';
import type { SingleSection } from '../../domain/transit/track-pairs';
import type { ModelRun, TrainModel } from '../../world/vehicles/train-types';

/** A vehicle of the road traffic, as far as the railway cares */
export interface RoadCar {
  x: number;
  z: number;
  a: number;
  v: number;
  y?: number | null;
  type: { hl: number };
  /** Set for cars that drive by themselves */
  ai?: unknown;
  /** Set for pieces of a train that follow the first piece */
  front?: unknown;
  /** Set for pieces of a train */
  rail?: TrainModel;
  off?: boolean;
}

/** Who blocks the way of a train: the player on foot or a vehicle */
export type Obstacle = 'player' | RoadCar | null;

/** A train on its trip */
export interface Run extends ModelRun {
  key: string;
  k: number;
  /** Seconds into the trip */
  tau: number;
  /** Share of the timetable speed that is driven now */
  rate: number;
  halt: Halt | null;
  rest: number;
  hold: SingleSection | null;
  ringNext: number;
  block: number;
  foe: Obstacle;
  late: number;
  stops: { name: string; s: number }[];
}

/** The state of the player that the railway reads and changes */
export interface PlayerState {
  x: number;
  z: number;
  a: number;
  v: number;
  drive: boolean;
  ride: unknown;
  passenger: (RoadCar & { rail?: TrainModel }) | null;
  busInside: boolean;
  slide: number;
  steerNow: number;
  carLook: number;
  pitch: number;
  keys: Record<string, boolean | number>;
  cx: number;
  cz: number;
  ca: number;
  camDistance: number;
  camHeading: number;
}

/** Everything of the rest of the game that the railway uses, handed in as one object */
export interface RailGame {
  player: PlayerState;
  fleet: RoadCar[];
  ownCar: unknown;
  groundAt: (x: number, z: number) => number;
  /** Height of the feet of the player */
  feetHeight: () => number;
  rectDistance: (car: RoadCar, x: number, z: number) => number;
  isSeen: (car: RoadCar) => boolean;
  enterTraffic: (car: RoadCar, flag: boolean) => boolean;
  releaseTraffic: (car: RoadCar) => void;
  isPoseFree: (car: RoadCar, x: number, z: number, heading: number) => boolean;
  /** Clears people from the way of the lead piece; false if they are in the way */
  clearPeople: (car: RoadCar, x: number, z: number, heading: number) => boolean;
  isPersonNear: (x: number, z: number, radius: number) => boolean;
  now: () => number;
  ring: (run: Run, count: number) => void;
  doorSound: () => void;
}
