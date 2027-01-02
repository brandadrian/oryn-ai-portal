// What the traffic needs from the running game. The former scripts hand it in, see legacy/traffic/traffic.js
import type { Point } from '../../shared/geometry';
import type { Random } from '../../shared/random';
import type { Vehicle } from './fleet';
import type { Segment } from './segment';

/** How a vehicle drives along its path */
export interface Ai {
  /** Segments ahead, the first one is the one it is on */
  path: Segment[];
  /** Distance of the middle of the front part from the start of the first segment */
  s: number;
  stuck: number;
  wait: number;
  /** Curves across crossings that the vehicle holds */
  hold: Segment[];
  /** Offset to the left while passing: from `from` to `to`, starting at `at` */
  from: number;
  to: number;
  at: number;
  honk: number;
  /** Metres still to reverse */
  back: number;
  /** Seconds that the player still counts as obstacle after the back nearly touched them */
  rub: number;
  /** Share of the speed limit this driver likes */
  cruise: number;
}

export interface TrafficVehicle extends Vehicle {
  ai: Ai | null;
  /** Bus line, for buses only */
  line?: unknown;
  /** Figures have limbs, vehicles have a type */
  limbs?: unknown;
  probe?: TrafficVehicle;
}

export interface Player extends Point {
  /** Vehicle the player drives or rides in */
  ride: TrafficVehicle | null;
  drive: boolean;
}

export interface TrafficWorld {
  player: Player;
  ownCar: () => TrafficVehicle;
  fleet: TrafficVehicle[];
  /** Lanes where vehicles may enter; district life changes this list */
  segs: Segment[];
  /** Vehicles enter between these distances from the player */
  ring: [number, number];
  random: Random;
  gapAt: (x: number, z: number) => number;
  isSeen: (x: number, z: number, radius?: number) => boolean;
  /** Passers-by that are shown */
  nearPeople: () => readonly { group: { position: Point } }[];
  railAhead: (vehicle: TrafficVehicle, x: number, z: number) => boolean;
  clearPeople: (vehicle: TrafficVehicle, x: number, z: number, angle: number) => boolean;
  honk: (vehicle: TrafficVehicle) => void;
  /** Buses only: takes the line that passes here, false if none does */
  boardLine: (vehicle: TrafficVehicle, x: number, z: number, angle: number, isLate: boolean) => boolean;
  followLine: (vehicle: TrafficVehicle, options: Segment[]) => Segment;
  busStops: (vehicle: TrafficVehicle, limit: (dist: number, other?: number) => void, dt: number) => void;
}

/** Metres of path that a vehicle plans ahead */
export const AHEAD = 34;
