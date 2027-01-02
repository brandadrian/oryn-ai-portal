import type { BusesContent } from '../../content/schemas/buses';
import type { BusLines } from './bus-lines';
import type { BusCar, BusPlayer, LineState, PathPiece } from './bus-types';

/** What stopping needs of the road traffic and the game */
export interface StopWorld {
  player: BusPlayer;
  /** How far ahead of a bus the traffic looks, in metres */
  lookAhead: number;
  /** The place at a distance along a path */
  pointOnPath: (path: PathPiece[], at: number) => { x: number; z: number };
  rectDistance: (bus: BusCar, x: number, z: number) => number;
  say: (text: string) => void;
  chime: () => void;
  random: () => number;
}

const LOOK_EVERY = 0.35;
const NEAR_LINE = 30;
const ON_LINE = 12;
const LOST_GAP = 14;
const LOST_SECONDS = 6;
const STOP_RANGE = 13;
const STILL_SPEED = 0.2;
const AT_STOP = 1.2;

/** Buses brake before their stops, wait there, and find a line if they have none */
export class BusStops {
  readonly #world: StopWorld;
  readonly #lines: BusLines;
  readonly #texts: BusesContent['texts'];
  readonly #said: (text: string, line: LineState) => string;

  constructor(
    world: StopWorld,
    lines: BusLines,
    texts: BusesContent['texts'],
    said: (text: string, line: LineState) => string,
  ) {
    this.#world = world;
    this.#lines = lines;
    this.#texts = texts;
    this.#said = said;
  }

  /** Is the bus on a lane, and not in the middle of a crossing? */
  #isOnLane(bus: BusCar): boolean {
    let distance = -(bus.ai?.s ?? 0);
    for (const piece of bus.ai?.path ?? []) {
      distance += piece.len;
      if (distance > 0) return piece.lane;
    }
    return true;
  }

  /** A bus that waits or has no line does nothing more in this step; true if it did */
  #isHeld(bus: BusCar, limit: (room: number) => void, seconds: number): boolean {
    const { player } = this.#world;
    const state = bus.line;
    if (bus === player.passenger && bus.off && !((bus.skip ?? 0) > 0) && this.#isOnLane(bus)) {
      limit(0);
      return true;
    }
    if (!state) {
      bus.seek = (bus.seek ?? 0) - seconds;
      if (bus.seek < 0) {
        bus.seek = 3;
        this.#lines.board(bus, { x: bus.x, z: bus.z, heading: bus.a }, false);
      }
      return true;
    }
    if (state.wait <= 0) return false;
    state.wait -= seconds;
    if (bus.ai) bus.ai.stuck = 0;
    limit(0);
    return true;
  }

  /** Brakes before stops and waits there. `limit` is the brake of the traffic. */
  update(bus: BusCar, limit: (room: number) => void, seconds: number): void {
    if (this.#isHeld(bus, limit, seconds)) return;
    const state = bus.line;
    if (!state) return;
    state.look -= seconds;
    if (state.rem !== null) state.rem -= bus.v * seconds;
    if (state.look <= 0 && !this.#look(bus, state)) return;
    if (state.rem === null || state.rem < -4) return;
    limit(state.rem);
    this.#serve(bus, state);
  }

  /** Looks at the line again. False if the bus changed to another line. */
  #look(bus: BusCar, state: LineState): boolean {
    state.look = LOOK_EVERY;
    let spot = this.#lines.spotOn(state.L, bus.x, bus.z, { heading: bus.a, from: state.s - 40, reach: 300 });
    if (spot.d < NEAR_LINE) state.s = spot.s;
    else {
      spot = this.#lines.spotOn(state.L, bus.x, bus.z, { heading: bus.a });
      if (spot.d < ON_LINE) state.s = spot.s;
    }
    // At the end of the line or after a detour the bus goes on as another line that runs here
    state.lost = spot.d > LOST_GAP ? state.lost + LOOK_EVERY : 0;
    const end = state.L.at.at(-1) ?? 0;
    if (state.lost > LOST_SECONDS || end - state.s < bus.type.hl + 6) {
      if (this.#changeLine(bus, state)) return false;
      // Far from the line: a passenger calls it a detour, otherwise the bus is put in again out of sight
      state.astray = state.lost > LOST_SECONDS;
      state.lost = 0;
    } else if (spot.d <= LOST_GAP) state.astray = false;
    if (state.astray && bus !== this.#world.player.passenger && bus.ai)
      bus.ai.stuck = Math.max(bus.ai.stuck, 13);
    this.#findStop(bus, state);
    return true;
  }

  #changeLine(bus: BusCar, state: LineState): boolean {
    const was = state.L;
    const joined = this.#lines.board(bus, { x: bus.x, z: bus.z, heading: bus.a }, false);
    if (!joined || !bus.line || bus.line.L === was) return false;
    if (bus === this.#world.player.passenger) this.#world.say(this.#said(this.#texts.continuesAs, bus.line));
    return true;
  }

  /** Finds the next stop within sight and how far the bus still drives to it */
  #findStop(bus: BusCar, state: LineState): void {
    const { lookAhead, pointOnPath } = this.#world;
    const { hl } = bus.type;
    const stop = this.#lines.nextStop(bus);
    state.rem = null;
    if (!stop || !bus.ai || Math.hypot(stop.x - bus.x, stop.z - bus.z) >= lookAhead + hl) return;
    let least = STOP_RANGE;
    for (let ahead = hl - 4; ahead < lookAhead; ahead += 1) {
      const place = pointOnPath(bus.ai.path, bus.ai.s + ahead);
      const gap = Math.hypot(stop.x - place.x, stop.z - place.z);
      if (gap < least) {
        least = gap;
        state.rem = ahead - hl;
      }
    }
    state.stop = stop;
  }

  /** Close to the stop (even behind another vehicle) the bus opens its doors */
  #serve(bus: BusCar, state: LineState): void {
    const { player, random, rectDistance, chime } = this.#world;
    const rem = state.rem ?? 0;
    const stuck = bus.ai?.stuck ?? 0;
    if (!(bus.v < STILL_SPEED && (rem < AT_STOP || (rem < 11 && stuck > 2)))) return;
    state.served = state.stop ?? null;
    state.rem = null;
    state.wait = 5 + random() * 2;
    if (!player.drive && rectDistance(bus, player.x, player.z) < 14) state.wait += 5;
    if (bus === player.passenger) chime();
  }
}
