import { easeLook } from './ease-look';
import type { RailContent } from '../../content/schemas/rail';
import { boardingRefusal, isLastStop, platformSide } from '../../domain/transit/rail-rules';
import { trackAlong, trackBeside, trackSpot, TRACK_KIND, type Track } from '../../domain/transit/track';
import type { TrainModel } from '../../world/vehicles/train-types';
import type { PlayerState, RailGame, RoadCar, Run } from './rail-game';

type Service = RailContent['service'];

/** What the ride needs of the screen and the surroundings of the player */
export interface RideWorld {
  say: (text: string) => void;
  /** A person or thing of the player's size at this place blocks it */
  isBlocked: (x: number, z: number) => boolean;
  /** A fixed obstacle with its radius nearer than `margin` to this place */
  isObstacleNear: (x: number, z: number, margin: number) => boolean;
  resetLevel: () => void;
  doorSound: () => void;
  /** Puts the camera at a place and turns it: pitch, yaw, and the tilt of the lead piece */
  placeCamera: (place: readonly [number, number, number], pitch: number, yaw: number) => void;
  /** Changes that go with the view from the train: the tunnel tube, the leaves, the hero */
  setView: (view: { isDeep: boolean; isInside: boolean }) => void;
  /** Milliseconds since the player last looked around with the mouse */
  lastLook: () => number;
  now: () => number;
  /** The height of the ground */
  groundAt: (x: number, z: number) => number;
}

/** Places in front of the doors to step off at: distances behind the front of the train */
const DOOR_SPOTS = [7.43, 19.3, 33.3, 45.2, 13, 26.3] as const;
const DOOR_OFFSETS = [1.95, 2.6] as const;
const BODY_SIZE = 0.3;
const LOOK_LIMIT_INSIDE = 1.5;
const OUTSIDE_DISTANCE = 15;
const EYE_HEIGHT = 2.35;
const CALM_AFTER_LOOK = 1800;
const TUNNEL_LOOKBACK = 16;

/** The train is in a tunnel or just left one: the view stays at the front */
const isInTunnel = (track: Track, index: number): boolean =>
  track.kind[index] === TRACK_KIND.tunnel ||
  track.kind[Math.max(0, index - TUNNEL_LOOKBACK)] === TRACK_KIND.tunnel;

/** Getting on and off a train and the view while riding */
export class TrainRide {
  readonly #service: Service;
  readonly #tracks: readonly Track[];
  readonly #game: RailGame;
  readonly #world: RideWorld;
  /** The player looks out of the front window */
  isInside = false;

  constructor(service: Service, tracks: readonly Track[], game: RailGame, world: RideWorld) {
    this.#service = service;
    this.#tracks = tracks;
    this.#game = game;
    this.#world = world;
  }

  get #player(): PlayerState {
    return this.#game.player;
  }

  /** Text for a train as seen on the help line */
  help(isNearTrain: boolean): string | null {
    const texts = this.#service.texts;
    if (this.#player.passenger?.rail)
      return texts.helpRiding.replace('{view}', this.isInside ? texts.viewOutside : texts.viewFront);
    return isNearTrain ? texts.helpBoard : null;
  }

  board(car: RoadCar, rideText: (run: Run) => string): void {
    const model = car.rail;
    const run = model?.run as Run | null | undefined;
    if (!run) return;
    const refusal = boardingRefusal(this.#service, {
      speed: run.v,
      direction: run.dir,
      stopName: run.halt?.stop.name,
    });
    if (refusal) {
      this.#world.say(this.#service.texts[refusal === 'moving' ? 'moving' : 'lastStop']);
      return;
    }
    const player = this.#player;
    player.passenger = player.ride = car;
    Object.assign(player, {
      drive: true,
      busInside: true,
      v: 0,
      slide: 0,
      steerNow: 0,
      carLook: 0,
      pitch: -0.3,
    });
    this.isInside = false;
    car.off = false;
    this.carry();
    this.#world.say(rideText(run));
    this.#world.doorSound();
  }

  /** The key to get off: at once if the train stands, else ask it to stop at the next halt */
  askOff(): void {
    const car = this.#player.passenger;
    const run = car?.rail?.run as Run | null | undefined;
    if (!car || !run) return;
    if (run.v < 0.2 && (run.halt || run.block > 3)) this.stepOff();
    else {
      car.off = !car.off;
      this.#world.say(car.off ? this.#service.texts.offNext : this.#service.texts.carryOn);
    }
  }

  /** Switches between the view from above and the view from the front window */
  toggleView(): void {
    this.isInside = !this.isInside;
    this.#player.pitch = this.isInside ? -0.1 : -0.3;
    this.#player.carLook = 0;
  }

  /** The player goes with the train; at the last stop or when asked they get off */
  carry(): void {
    const player = this.#player;
    const car = player.passenger;
    const model = car?.rail;
    const run = model?.run as Run | null | undefined;
    if (!car || !model || !run) {
      player.passenger = player.ride = null;
      player.drive = false;
      return;
    }
    const place = model.cars[0]?.g.position;
    if (place) Object.assign(player, { x: place.x, z: place.z });
    player.a = car.a;
    player.v = run.v;
    if (run.halt && (car.off || isLastStop(this.#service, run.dir, run.halt.stop.name))) this.stepOff();
  }

  #isFree(x: number, z: number): boolean {
    const { world } = { world: this.#world };
    const clear = ![-BODY_SIZE, BODY_SIZE].some(
      (shift) => world.isBlocked(x + shift, z - BODY_SIZE) || world.isBlocked(x + shift, z + BODY_SIZE),
    );
    return (
      clear &&
      !world.isObstacleNear(x, z, BODY_SIZE) &&
      !this.#game.fleet.some((car) => this.#game.rectDistance(car, x, z) < BODY_SIZE)
    );
  }

  /** Steps in front of the doors one after the other, the platform side first */
  #findExit(run: Run, side: number): [number, number, number] | null {
    const track = this.#tracks[run.dir];
    if (!track) return null;
    for (const way of [side, -side])
      for (const offset of DOOR_OFFSETS)
        for (const behind of DOOR_SPOTS) {
          const [x, , z] = trackBeside(track, Math.round(run.s - behind), offset * way);
          if (this.#isFree(x, z)) return [x, z, way];
        }
    return null;
  }

  /** The place to step out at, with the side; at the last stop there is always one */
  #exitFor(run: Run, track: Track): [number, number, number] | null {
    const stop = run.halt?.stop.name;
    const side = platformSide(this.#service, stop, run.dir);
    const found = this.#findExit(run, side);
    if (found || !isLastStop(this.#service, run.dir, stop)) return found;
    const [x, , z] = trackBeside(track, Math.round(run.s - 7.43), side * 1.95);
    return [x, z, side];
  }

  stepOff(): void {
    const player = this.#player;
    const car = player.passenger;
    const run = car?.rail?.run as Run | null | undefined;
    const track = run ? this.#tracks[run.dir] : undefined;
    if (!car || !run || !track) return;
    const last = isLastStop(this.#service, run.dir, run.halt?.stop.name);
    const out = this.#exitFor(run, track);
    if (!out) {
      this.#world.say(this.#service.texts.noRoom);
      car.off = true;
      return;
    }
    player.passenger = player.ride = null;
    car.off = false;
    [player.x, player.z] = out;
    this.#world.resetLevel();
    Object.assign(player, {
      drive: false,
      a: car.a + (out[2] * Math.PI) / 2,
      slide: 0,
      steerNow: 0,
      v: 0,
      pitch: 0,
      busInside: false,
      keys: {},
    });
    this.#world.say(last ? this.#service.texts.mapEnd : this.#service.texts.left);
    this.#world.doorSound();
  }

  /** The camera of a ride: above the train or at the front window; in a tunnel always in front */
  placeView(model: TrainModel, run: Run, dt: number): void {
    const track = this.#tracks[run.dir];
    if (!track) return;
    const player = this.#player;
    const index = Math.max(0, Math.min(track.count - 1, Math.round(run.s)));
    const isDeep = isInTunnel(track, index);
    const front = this.isInside || isDeep;
    this.#limitLook(run, front, dt);
    const body = model.cars[0]?.g;
    if (front) this.#placeFront(track, run, index, body?.rotation.x ?? 0);
    else this.#placeAbove(body?.position.y ?? 0);
    this.#world.setView({ isDeep, isInside: this.isInside });
    player.camDistance = 0;
    player.camHeading = player.a;
  }

  /** Looking around is limited at the front window and slowly comes back to the front */
  #limitLook(run: Run, front: boolean, dt: number): void {
    const player = this.#player;
    const limit = front ? LOOK_LIMIT_INSIDE : Math.PI;
    player.carLook = Math.max(-limit, Math.min(limit, player.carLook));
    const calm = this.#world.now() - this.#world.lastLook() > CALM_AFTER_LOOK;
    if (run.v > 1 && calm && front) player.carLook = easeLook(player.carLook, dt);
  }

  #placeFront(track: Track, run: Run, index: number, tilt: number): void {
    const player = this.#player;
    const [x, y, z] = trackSpot(track, run.s + 0.15);
    const [dx, dz] = trackAlong(track, Math.min(track.count - 2, index + 3));
    const pitch = Math.max(-0.7, Math.min(0.5, player.pitch + (this.isInside ? 0.1 : 0.3))) + tilt;
    this.#world.placeCamera([x, y + EYE_HEIGHT, z], pitch, -(Math.atan2(dx, -dz) + player.carLook));
  }

  #placeAbove(trainHeight: number): void {
    const player = this.#player;
    const yaw = player.a + player.carLook;
    const x = player.x - Math.sin(yaw) * OUTSIDE_DISTANCE;
    const z = player.z + Math.cos(yaw) * OUTSIDE_DISTANCE;
    const height = Math.max(trainHeight + 7.4 - player.pitch * 3, this.#world.groundAt(x, z) + 1.5);
    this.#world.placeCamera([x, height, z], player.pitch, -yaw);
  }
}
