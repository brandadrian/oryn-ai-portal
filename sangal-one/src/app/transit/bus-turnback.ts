import type { BusesContent } from '../../content/schemas/buses';
import { pickTurnRoad } from '../../domain/transit/bus-turn';
import type { BusLines } from './bus-lines';
import type { BusCar, LineState, PathPiece, RideLine } from './bus-types';

/** What turning round needs of the road traffic */
export interface TurnWorld {
  roads: Iterable<PathPiece>;
  /** Vehicles of the traffic; parts of a bus have `front` */
  fleet: { x: number; z: number; front?: unknown }[];
  releaseTraffic: (bus: BusCar) => void;
  pointOnPath: (path: PathPiece[], at: number) => { x: number; z: number };
  extendPath: (bus: BusCar) => void;
  say: (text: string) => void;
  flashTurn: () => void;
}

/** Who stands nearer than this to the start of the road blocks it for turning */
const BLOCKED_BY = 18;
/** A road this near to the line of the way back belongs to it */
const WAY_BACK_GAP = 9;
/** Where the bus is put on the new road: metres from its start to the back of the bus */
const START_GAP = 1;
/** The line of the way back must be this close to the bus */
const JOIN_GAP = 12;

/** At the edge of the road network the bus turns round and drives the line back */
export class BusTurner {
  readonly #world: TurnWorld;
  readonly #lines: BusLines;
  readonly #texts: BusesContent['texts'];
  readonly #said: (text: string, line: LineState) => string;

  constructor(
    world: TurnWorld,
    lines: BusLines,
    texts: BusesContent['texts'],
    said: (text: string, line: LineState) => string,
  ) {
    this.#world = world;
    this.#lines = lines;
    this.#texts = texts;
    this.#said = said;
  }

  /** The line that goes the other way with the same number */
  #wayBack(bus: BusCar): RideLine | null {
    const old = bus.line?.L;
    return old ? (this.#lines.lines.find((line) => line.ref === old.ref && line !== old) ?? null) : null;
  }

  /** Turns the bus round on the best road nearby; false if there is none */
  turnBack(bus: BusCar): boolean {
    const end = bus.ai?.path.at(-1);
    if (!bus.ai || !end) return false;
    const home = this.#wayBack(bus);
    const best = pickTurnRoad({
      roads: this.#world.roads,
      end: { x: end.x[end.n - 1] ?? 0, z: end.z[end.n - 1] ?? 0 },
      halfLength: bus.type.hl,
      isWayBack: home ? (road) => this.#isWayBack(home, road) : null,
      isBusy: (x, z) =>
        this.#world.fleet.some(
          (other) =>
            other !== bus && other.front !== bus && Math.hypot(other.x - x, other.z - z) < BLOCKED_BY,
        ),
    });
    if (!best) return false;
    this.#world.releaseTraffic(bus);
    this.#place(bus, best);
    this.#join(bus, home);
    this.#world.extendPath(bus);
    this.#world.flashTurn();
    const { line } = bus;
    this.#world.say(line ? this.#said(this.#texts.turnsAs, line) : this.#texts.turns);
    return true;
  }

  /** The bus goes on on the way back line if it is on it, else on any line that runs here */
  #join(bus: BusCar, home: RideLine | null): void {
    const back = home ? this.#lines.spotOn(home, bus.x, bus.z, { heading: bus.a }) : null;
    if (home && back && back.d < JOIN_GAP) this.#lines.setLine(bus, home, back.s);
    else this.#lines.board(bus, { x: bus.x, z: bus.z, heading: bus.a }, true);
  }

  #isWayBack(home: RideLine, road: { x: number[]; z: number[]; n: number }): boolean {
    const i = road.n >> 1;
    const heading = Math.atan2(
      (road.x[i + 1] ?? 0) - (road.x[i] ?? 0),
      -((road.z[i + 1] ?? 0) - (road.z[i] ?? 0)),
    );
    return this.#lines.spotOn(home, road.x[i] ?? 0, road.z[i] ?? 0, { heading }).d <= WAY_BACK_GAP;
  }

  /** Puts the bus on the start of the road, looking along it, and gives it a fresh drive */
  #place(bus: BusCar, road: PathPiece): void {
    const { type } = bus;
    const at = type.hl + START_GAP;
    const front = this.#world.pointOnPath([road], at + type.wb / 2);
    const { x: frontX, z: frontZ } = front;
    const back = this.#world.pointOnPath([road], at - type.wb / 2);
    bus.a = Math.atan2(frontX - back.x, -(frontZ - back.z));
    bus.x = (frontX + back.x) / 2;
    bus.z = (frontZ + back.z) / 2;
    bus.v = 0;
    bus.ai = {
      path: [road],
      s: at,
      stuck: 0,
      wait: 0,
      hold: [],
      from: 0,
      to: 0,
      at: 0,
      honk: 0,
      back: 0,
      rub: 0,
      cruise: 1,
    };
  }
}
