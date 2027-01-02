import type { SoundsContent } from '../content/schemas/sounds';
import { engineSound, forVehicle, rollingVolume, squealVolume } from '../domain/audio/engine-sound';
import { nearness } from '../domain/audio/loudness';
import { distanceBetween, type Point } from '../shared/geometry';
import { Engine } from './engine';
import type { Ride, TrafficVehicle } from './sound-world';
import type { NoiseLoop, Studio } from './studio';

const ENGINE_RANGE = 55;

/** Engine and tyres of the player's vehicle and the engine of the closest other one. */
export class VehicleSounds {
  #studio: Studio;
  #gears: SoundsContent['gears'];
  #own: Engine;
  #other: Engine;
  #squeal: NoiseLoop;
  #rolling: NoiseLoop;

  constructor(studio: Studio, gears: SoundsContent['gears'], isSmallSpeaker: boolean) {
    this.#studio = studio;
    this.#gears = gears;
    this.#own = new Engine(studio, isSmallSpeaker);
    this.#other = new Engine(studio, isSmallSpeaker);
    this.#squeal = studio.createNoiseLoop('bandpass', 1150, 5);
    this.#rolling = studio.createNoiseLoop('lowpass', 500, 0.3);
  }

  /** `isRecorded`: a recording plays instead of the generated engine. */
  updateOwn(ride: Ride | null, isRecorded = false): void {
    if (ride && !ride.vehicle.hasOwnSounds && !isRecorded) {
      const gears = forVehicle(this.#gears, ride.vehicle.kind);
      this.#own.set(engineSound(ride.vehicle, gears, ride.speed, ride.isPedalPressed ? 1 : 0, 1));
    } else this.#own.silence();
    this.#studio.glide(this.#squeal.gain.gain, ride ? squealVolume(ride.slide) : 0, 0.06);
    this.#studio.glide(this.#rolling.gain.gain, ride ? rollingVolume(ride.speed) : 0, 0.1);
  }

  updateTraffic(
    traffic: Iterable<TrafficVehicle>,
    listener: Point,
    isDriving: boolean,
    isRecorded = false,
  ): void {
    let closest: TrafficVehicle | null = null;
    let loudest = 0;
    for (const other of traffic) {
      const loudness = nearness(distanceBetween(other, listener), ENGINE_RANGE);
      if (loudness > loudest) {
        loudest = loudness;
        closest = other;
      }
    }
    // Buses keep their generated engine, the recording is one of a car
    if (!closest || (isRecorded && closest.vehicle.kind !== 'bus')) {
      this.#other.silence();
      return;
    }
    const { vehicle, speed } = closest;
    const gears = forVehicle(this.#gears, vehicle.kind);
    this.#other.set(engineSound(vehicle, gears, speed * 1.3, 0, loudest * (isDriving ? 0.4 : 0.85)));
  }
}
