import type { SoundsContent } from '../content/schemas/sounds';
import {
  crowdStepPause,
  easedCrowd,
  peopleShare,
  engineBands,
  murmurLevel,
  placeLevel,
  type Ground,
  type Place,
} from '../domain/audio/ambience';
import { playClink } from '../domain/audio/effects';
import { nearness } from '../domain/audio/loudness';
import { distanceBetween, type Point } from '../shared/geometry';
import { Loop } from './loop';
import { Recordings } from './recordings';
import type { Ride, TrafficVehicle } from './sound-world';
import type { Studio } from './studio';

/** What the recorded sounds need to know besides the shared sound world. */
export interface AmbienceWorld {
  ground: () => Ground;
  /** The player sits in a bus as a passenger */
  isBusPassenger: () => boolean;
  /** Moving trains near the player, without the one the player sits in */
  trains: () => readonly (Point & { speed: number })[];
  fountains: () => readonly Place[];
  sausageStands: () => readonly Place[];
  /** Restaurants with guests outside */
  beerGardens: () => readonly Place[];
  /** Figures that stand or walk in the city */
  people: () => Iterable<Point>;
  /** Those of them that walk */
  walkers: () => Iterable<Point>;
}

const CLINK_VOLUME = 0.07;
const CROWD_STEP_SHARE = 0.6;
/** Sounds with a place that come from people and follow how many are to be seen */
const OF_PEOPLE = new Set(['cityCrowd', 'terrace', 'gardenLaughter']);
const PLAN_AHEAD = 0.3;
const SILENT = { idle: 0, slow: 0, fast: 0, rate: 1 };
const CAR_RANGE = 55;
const PASS_RANGE = 12;
const PASS_SPEED = 4;
const PASS_PAUSE = 10;
const TRAIN_RANGE = 45;
const TRAIN_SPEED = 2;
const TRAIN_PAUSE = 14;
/** Sounds with a place that are played now and then instead of without end: shortest and longest pause */
const NOW_AND_THEN: Record<string, readonly [number, number] | undefined> = {
  stadium: [12, 30],
  splash: [3, 10],
  laughter: [9, 25],
  gardenLaughter: [12, 35],
};

/** The recordings: cars, bus, trains, steps and the sounds of places. */
export class RecordedSounds {
  readonly #content: SoundsContent;
  readonly #world: AmbienceWorld;
  readonly #recordings: Recordings;
  #loops = new Map<string, Loop>();
  /** Earliest time of the next single sound, by name */
  #next = new Map<string, number>();
  #heard = new Set<string>();
  #lastStep = 0;
  #nextCrowdStep = 0;
  #nextClink = 0;
  /** How busy it is around the player, 0 to 1 */
  #crowd = 0;

  constructor(content: SoundsContent, world: AmbienceWorld) {
    this.#content = content;
    this.#world = world;
    this.#recordings = new Recordings(content);
  }

  /** True while the recording of this name is playing, then the generated sound stays quiet. */
  isHeard(name: string): boolean {
    return this.#heard.has(name);
  }

  silence(): void {
    for (const loop of this.#loops.values()) loop.stop();
    this.#heard.clear();
  }

  updatePlaces(studio: Studio, listener: Point): void {
    const gardens = this.#world.beerGardens();
    const live: Record<string, readonly Place[]> = {
      terrace: [...(this.#content.recordings.terrace?.places ?? []), ...gardens],
      gardenLaughter: gardens,
      fountain: this.#world.fountains(),
      sausages: this.#world.sausageStands(),
    };
    this.#crowd = easedCrowd(this.#crowd, murmurLevel(listener, this.#world.people()));
    const share = peopleShare(this.#crowd);
    for (const [name, recording] of Object.entries(this.#content.recordings)) {
      const places = live[name] ?? recording.places;
      if (!places || !recording.range) continue;
      const near = placeLevel(listener, places, recording.range);
      const level = OF_PEOPLE.has(name) ? near * share : near;
      if (name === 'terrace') this.#clink(studio, level);
      const pause = NOW_AND_THEN[name];
      if (pause) {
        const [shortest, longest] = pause;
        if (level > 0) this.#once(studio, name, level, shortest + studio.random() * (longest - shortest));
      } else this.#loop(studio, name, level);
    }
    this.#loop(studio, 'murmur', this.#crowd);
    this.#crowdSteps(studio, listener);
  }

  /** Glasses in front of a bar, now and then */
  #clink(studio: Studio, level: number): void {
    if (level <= 0 || studio.now < this.#nextClink) return;
    this.#nextClink = studio.now + 1.5 + studio.random() * 5;
    playClink(studio.effects, CLINK_VOLUME * level, studio.now, studio.random);
  }

  /** The steps of many people who walk close by */
  #crowdSteps(studio: Studio, listener: Point): void {
    const pause = crowdStepPause(listener, this.#world.walkers());
    if (pause === null) return;
    const buffers = this.#recordings.get('stepPaving', studio.context, studio.now);
    if (!buffers) return;
    this.#nextCrowdStep = Math.max(this.#nextCrowdStep, studio.now);
    // Planned a little ahead, so the steps do not fall into the rhythm of the updates
    while (this.#nextCrowdStep < studio.now + PLAN_AHEAD) {
      const buffer = buffers[Math.floor(studio.random() * buffers.length)];
      const volume = this.#gain('stepPaving') * CROWD_STEP_SHARE;
      const rate = 0.85 + studio.random() * 0.3;
      if (buffer) this.#play(studio, buffer, volume, rate, this.#nextCrowdStep);
      this.#nextCrowdStep += pause * (0.6 + studio.random() * 0.8);
    }
  }

  /** Own car: idle, slow and fast cross-fade. False until the wanted ones are there. */
  updateOwnCar(studio: Studio, ride: Ride | null): boolean {
    const isCar = ride !== null && !ride.vehicle.hasOwnSounds && ride.vehicle.kind !== 'bus';
    const bands = isCar ? engineBands(ride.speed, ride.vehicle.topSpeed) : SILENT;
    const ready = [
      this.#band(studio, 'carIdle', bands.idle, 1, 'ownIdle'),
      this.#band(studio, 'carSlow', bands.slow, bands.rate),
      this.#band(studio, 'carFast', bands.fast, bands.rate),
    ];
    return isCar && ready.every(Boolean);
  }

  /** A share of 0 needs no file. */
  #band(studio: Studio, name: string, level: number, rate: number, key = name): boolean {
    return this.#loop(studio, name, level, rate, key) || level <= 0;
  }

  /** The closest other car from outside. False if its generated engine has to play. */
  updateOtherCar(studio: Studio, traffic: Iterable<TrafficVehicle>, listener: Point): boolean {
    let level = 0;
    let speed = 0;
    let distance = Infinity;
    for (const other of traffic) {
      if (other.vehicle.kind === 'bus') continue;
      const away = distanceBetween(other, listener);
      if (away < distance) {
        distance = away;
        speed = Math.abs(other.speed);
        level = nearness(away, CAR_RANGE);
      }
    }
    if (distance < PASS_RANGE && speed > PASS_SPEED) this.#once(studio, 'carPassing', 1, PASS_PAUSE);
    return this.#loop(studio, 'carIdle', level, 1 + Math.min(0.6, speed / 25), 'otherCar');
  }

  updateRides(studio: Studio, listener: Point): void {
    this.#loop(studio, 'busInside', this.#world.isBusPassenger() ? 1 : 0);
    let level = 0;
    for (const train of this.#world.trains())
      if (Math.abs(train.speed) > TRAIN_SPEED)
        level = Math.max(level, nearness(distanceBetween(train, listener), TRAIN_RANGE));
    if (level > 0) this.#once(studio, 'trainPassing', level, TRAIN_PAUSE);
  }

  /** False if there is no recording for this ground. */
  step(studio: Studio, strength: number): boolean {
    const ground = this.#world.ground();
    if (ground === 'grass') return false;
    const name = ground === 'gravel' ? 'stepGravel' : 'stepPaving';
    const buffers = this.#recordings.get(name, studio.context, studio.now);
    if (!buffers?.length) return false;
    // Never the same step twice in a row
    const skip = 1 + Math.floor(studio.random() * (buffers.length - 1));
    this.#lastStep = (this.#lastStep + skip) % buffers.length;
    const buffer = buffers[this.#lastStep];
    if (buffer) this.#play(studio, buffer, this.#gain(name) * strength, 0.93 + studio.random() * 0.14);
    return true;
  }

  /** False if the generated chime has to play. */
  busDoors(studio: Studio): boolean {
    return this.#once(studio, 'busDoors', 1, 2);
  }

  #gain(name: string): number {
    return this.#content.recordings[name]?.gain ?? 0;
  }

  /** Sets a loop; `key` keeps two uses of one recording apart. True while it plays. */
  #loop(studio: Studio, name: string, level: number, rate = 1, key = name): boolean {
    let loop = this.#loops.get(key);
    // A silent recording is not asked for, so it can be freed
    const buffers = level > 0 ? this.#recordings.get(name, studio.context, studio.now) : null;
    if (!buffers) {
      loop?.stop();
      this.#heard.delete(key);
      return false;
    }
    if (!loop) {
      loop = new Loop(studio);
      this.#loops.set(key, loop);
    }
    loop.set(buffers, this.#gain(name) * level, rate);
    this.#heard.add(key);
    return true;
  }

  /** A single sound, at most every `pause` seconds. False if its file is not there. */
  #once(studio: Studio, name: string, level: number, pause: number): boolean {
    const buffers = this.#recordings.get(name, studio.context, studio.now);
    const buffer = buffers?.[Math.floor(studio.random() * buffers.length)];
    if (!buffer) return false;
    if (studio.now < (this.#next.get(name) ?? 0)) return true;
    this.#next.set(name, studio.now + pause);
    this.#play(studio, buffer, this.#gain(name) * level);
    return true;
  }

  #play(studio: Studio, buffer: AudioBuffer, volume: number, rate = 1, at = 0): void {
    const source = new AudioBufferSourceNode(studio.context, { buffer, playbackRate: rate });
    const gain = studio.createGain(volume, studio.effectsBus);
    source.connect(gain);
    source.onended = () => {
      gain.disconnect();
    };
    source.start(at);
  }
}
