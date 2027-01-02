import { nearestIndex, trackAlong, trackSpot, TRACK_KIND, type Track } from '../../domain/transit/track';
import type { Obstacle, RailGame, Run, RoadCar } from './rail-game';

const STEP = 1.1;
const START = 0.4;
/** Margin at the side of the train body in which something counts as in the way */
const SIDE_MARGIN = 0.08;
const PLAYER_MARGIN = 0.5;
const CAR_BRAKE_SPACE = 1.9;
const PLAYER_BRAKE_SPACE = 1.6;
const SEEN_BLOCK_SECONDS = 11;
const PARK_BLOCK_SECONDS = 18;
/** Levels further apart than this do not block each other */
const LEVEL_GAP = 2.5;

/** What the track must stay free of, and how to clear it */
export class TrackClearance {
  readonly #tracks: readonly Track[];
  readonly #game: RailGame;
  readonly #halfWidth: number;
  readonly #isOnRails: (x: number, z: number) => boolean;

  constructor(
    tracks: readonly Track[],
    game: RailGame,
    halfWidth: number,
    isOnRails: (x: number, z: number) => boolean,
  ) {
    this.#tracks = tracks;
    this.#game = game;
    this.#halfWidth = halfWidth;
    this.#isOnRails = isOnRails;
  }

  #carsNear(x: number, z: number, y: number, reach: number): RoadCar[] {
    const { player, fleet } = this.#game;
    return fleet.filter(
      (car) =>
        !car.rail &&
        !(car === player.ride && player.passenger) &&
        Math.abs(car.x - x) < reach + 16 &&
        Math.abs(car.z - z) < reach + 16 &&
        !(Math.abs((car.y ?? this.#game.groundAt(car.x, car.z)) - y) > LEVEL_GAP),
    );
  }

  /** Free track before the front of the train: cars, the player on foot. Sets `run.foe`. */
  ahead(run: Run, reach: number): number {
    const track = this.#tracks[run.dir];
    if (!track) return reach;
    const [x, y, z] = trackSpot(track, run.s);
    const { player } = this.#game;
    run.foe = null;
    const cars = this.#carsNear(x, z, y, reach);
    const onFoot =
      !player.drive &&
      Math.hypot(player.x - x, player.z - z) < reach + 3 &&
      Math.abs(this.#game.feetHeight() - y) < LEVEL_GAP;
    if (!cars.length && !onFoot) return reach;
    for (let gap = START; gap < reach; gap += STEP) {
      const [px, , pz] = trackSpot(track, run.s + gap);
      if (onFoot && Math.hypot(player.x - px, player.z - pz) < this.#halfWidth + PLAYER_MARGIN) {
        run.foe = 'player';
        return Math.max(0, gap - PLAYER_BRAKE_SPACE);
      }
      for (const car of cars)
        if (this.#game.rectDistance(car, px, pz) < this.#halfWidth + SIDE_MARGIN) {
          run.foe = car;
          return Math.max(0, gap - CAR_BRAKE_SPACE) + this.#speedAlong(track, run, car, gap) * STEP;
        }
    }
    return reach;
  }

  /** The speed of a car in the direction of the train, zero if it drives against it */
  #speedAlong(track: Track, run: Run, car: RoadCar, gap: number): number {
    const index = Math.min(track.count - 2, Math.round(run.s + gap));
    const [dx, dz] = trackAlong(track, index);
    return Math.max(0, car.v * (dx * Math.sin(car.a) - dz * Math.cos(car.a)));
  }

  /** Whoever blocks the track: traffic is set elsewhere, a parked car is pushed next to the track after a while. */
  unblock(run: Run): void {
    const car: Obstacle = run.foe;
    if (!car || car === 'player' || car === this.#game.player.ride || car.front) return;
    if (car.ai) {
      this.#moveTraffic(run, car);
      return;
    }
    if (run.block < PARK_BLOCK_SECONDS) return;
    this.#pushAside(run, car);
    run.block = 0;
  }

  #moveTraffic(run: Run, car: RoadCar): void {
    if (this.#game.isSeen(car) && run.block <= SEEN_BLOCK_SECONDS) return;
    run.block = 0;
    if (this.#game.enterTraffic(car, false)) return;
    this.#game.releaseTraffic(car);
    car.x = 9e4;
    car.z = 9e4;
  }

  #pushAside(run: Run, car: RoadCar): void {
    const track = this.#tracks[run.dir];
    if (!track) return;
    const index = nearestIndex(track, { x: car.x, z: car.z });
    const [dx, dz] = trackAlong(track, index);
    const heading = Math.atan2(dx, -dz);
    for (let off = 2.6; off < 9; off += 0.4)
      for (const side of [1, -1]) {
        const x = (track.x[index] ?? 0) - dz * off * side;
        const z = (track.z[index] ?? 0) + dx * off * side;
        if (this.#isOnRails(x, z) || !this.#game.isPoseFree(car, x, z, heading)) continue;
        Object.assign(car, { x, z, a: heading });
        if (car === this.#game.ownCar) Object.assign(this.#game.player, { cx: x, cz: z, ca: heading });
        return;
      }
  }

  /** Tells whether the track at a point of the run is on a bridge or in a tunnel */
  isDeck(run: Run): boolean {
    return (this.#tracks[run.dir]?.kind[Math.round(run.s)] ?? 0) > TRACK_KIND.roadbed;
  }
}
