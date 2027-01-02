import type { SoundsContent } from '../content/schemas/sounds';
import { HORN_BLASTS, playBump, playDoor, playFootstep, playHorn } from '../domain/audio/effects';
import { forVehicle, type VehicleSound } from '../domain/audio/engine-sound';
import { nearness } from '../domain/audio/loudness';
import { distanceBetween, type Point } from '../shared/geometry';
import { CityAmbience } from './city-ambience';
import type { FunicularMotion, FunicularSound } from './funicular-sound';
import type { PlaceMusic } from './place-music';
import type { Organ } from './organ';
import type { Mixer } from './mixer';
import type { RecordedSounds } from './recorded-sounds';
import type { Ride, SoundWorld } from './sound-world';
import type { Studio } from './studio';
import { VehicleSounds } from './vehicle-sounds';

const HORN_RANGE = 70;
/** A vehicle that scrapes along a wall reports a bump in every frame. */
const BUMP_PAUSE_MS = 350;

export interface Recorded {
  sounds: RecordedSounds;
  music: PlaceMusic;
  organ: Organ;
  funicular: FunicularSound;
  /** Null while the car stands */
  funicularMotion: () => FunicularMotion | null;
  /** How much the place of the player echoes */
  echo: () => number;
}

/** Sounds of the city, the vehicles and the player, generated or from recordings. */
export class GameSounds {
  #mixer: Mixer;
  #content: SoundsContent;
  #world: SoundWorld;
  #running: { vehicles: VehicleSounds; city: CityAmbience } | null = null;
  #lastBump = 0;
  #lastStep = 0;
  #recorded: Recorded | undefined;

  constructor(mixer: Mixer, content: SoundsContent, world: SoundWorld, recorded?: Recorded) {
    this.#recorded = recorded;
    this.#mixer = mixer;
    this.#content = content;
    this.#world = world;
    mixer.whenStarted((studio) => {
      const { isSmallSpeaker } = mixer;
      const city = new CityAmbience(studio, content.churchBells, isSmallSpeaker);
      this.#running = { vehicles: new VehicleSounds(studio, content.gears, isSmallSpeaker), city };
    });
  }

  /** `isOwn`: the vehicle of the player. */
  horn(vehicle: VehicleSound, place: Point, isOwn: boolean): void {
    const studio = this.#mixer.playing;
    if (!studio) return;
    if (vehicle.hasOwnSounds) {
      this.#world.ringOwnBell();
      return;
    }
    const near = isOwn ? 'own' : nearness(distanceBetween(place, this.#world.listener()), HORN_RANGE);
    const chord = forVehicle(this.#content.horns, vehicle.kind);
    playHorn(studio.effects, chord, studio.now, near, forVehicle(HORN_BLASTS, vehicle.kind));
  }

  door(): void {
    const studio = this.#mixer.playing;
    if (studio) playDoor(studio.effects, studio.now);
  }

  /** Signal and doors of the funicular, `level` is how near they are */
  funicularDoor(level: number): void {
    const studio = this.#mixer.playing;
    if (!studio || level <= 0) return;
    this.#recorded?.funicular.signal(studio, level);
    if (level > 0.5) playDoor(studio.effects, studio.now + 0.4);
  }

  busDoor(): void {
    const studio = this.#mixer.playing;
    if (studio && !this.#recorded?.sounds.busDoors(studio)) playDoor(studio.effects, studio.now);
  }

  bump(speed: number): void {
    const studio = this.#mixer.playing;
    const time = performance.now();
    if (!studio || time - this.#lastBump < BUMP_PAUSE_MS) return;
    this.#lastBump = time;
    playBump(studio.effects, speed, studio.now);
  }

  /** Several times per second while the sound is running. */
  update(): void {
    const { studio } = this.#mixer;
    if (!studio || !this.#running) return;
    const { vehicles, city } = this.#running;
    const isPaused = this.#world.isPaused();
    const listener = this.#world.listener();
    const ride = this.#world.ride();
    this.#world.humOwnSounds(!isPaused && Boolean(ride?.vehicle.hasOwnSounds));
    const recorded = this.#recorded;
    this.#updateMusicAndFunicular(studio, isPaused ? null : listener);
    if (isPaused) {
      this.#pause(vehicles, listener, ride !== null);
      return;
    }
    this.#updateVehicles(studio, vehicles, ride, listener);
    this.#updateSurroundings(studio, listener);
    if (!ride) this.#updateSteps(studio);
    city.update(listener, recorded?.sounds.isHeard('birds'));
  }

  /** Without a listener they fade out */
  #updateMusicAndFunicular(studio: Studio, listener: Point | null): void {
    if (!this.#recorded) return;
    const { music, organ, funicular, funicularMotion } = this.#recorded;
    music.update(studio, listener);
    organ.update(studio, listener);
    funicular.update(studio, listener && funicularMotion());
  }

  #updateSurroundings(studio: Studio, listener: Point): void {
    if (!this.#recorded) return;
    const { sounds, echo } = this.#recorded;
    studio.setEcho(echo());
    sounds.updateRides(studio, listener);
    sounds.updatePlaces(studio, listener);
  }

  #pause(vehicles: VehicleSounds, listener: Point, isDriving: boolean): void {
    this.#recorded?.sounds.silence();
    vehicles.updateOwn(null);
    vehicles.updateTraffic([], listener, isDriving);
  }

  /** Engines from recordings, the generated ones where there is none. */
  #updateVehicles(studio: Studio, vehicles: VehicleSounds, ride: Ride | null, listener: Point): void {
    const recorded = this.#recorded?.sounds;
    const hasOwn = recorded?.updateOwnCar(studio, ride) ?? false;
    vehicles.updateOwn(ride, hasOwn);
    const hasOther = recorded?.updateOtherCar(studio, this.#world.traffic(), listener) ?? false;
    vehicles.updateTraffic(this.#world.traffic(), listener, ride !== null, hasOther);
  }

  #updateSteps(studio: Studio): void {
    const { effects, now, random } = studio;
    const { stride, swing, isInAir } = this.#world.walk();
    if (isInAir || swing <= 0.2) return;
    const step = Math.floor(stride / Math.PI);
    if (step === this.#lastStep) return;
    this.#lastStep = step;
    if (!this.#recorded?.sounds.step(studio, swing)) playFootstep(effects, swing, now, random);
  }
}
