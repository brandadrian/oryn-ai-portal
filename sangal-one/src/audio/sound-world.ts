import type { VehicleSound } from '../domain/audio/engine-sound';
import type { Point } from '../shared/geometry';

export interface Ride {
  vehicle: VehicleSound;
  speed: number;
  /** Speed sideways. */
  slide: number;
  isPedalPressed: boolean;
}

export interface TrafficVehicle extends Point {
  vehicle: VehicleSound;
  speed: number;
}

export interface Walk {
  /** Angle of the legs, one step is half a turn. */
  stride: number;
  /** How far the legs swing, from 0 to 1. */
  swing: number;
  isInAir: boolean;
}

/** What the sounds need from the rest of the game. */
export interface SoundWorld {
  listener: () => Point;
  /** True while a menu covers the game. */
  isPaused: () => boolean;
  /** The vehicle of the player, null on foot. */
  ride: () => Ride | null;
  /** Moving vehicles with an engine, without the one of the player. */
  traffic: () => Iterable<TrafficVehicle>;
  walk: () => Walk;
  /** For vehicles with `hasOwnSounds`. */
  humOwnSounds: (isOn: boolean) => void;
  ringOwnBell: () => void;
}
