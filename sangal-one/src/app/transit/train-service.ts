import type { RailContent } from '../../content/schemas/rail';
import { tripIdentity } from '../../domain/transit/rail-rules';
import { tripState, type Schedule, type TripState } from '../../domain/transit/timetable';
import { trackSpot, type Track } from '../../domain/transit/track';
import type { SingleSection } from '../../domain/transit/track-pairs';
import {
  bellFor,
  limitBySingleTrack,
  limitByTrainAhead,
  mayCatchUp,
  nextRate,
  timetableTime,
  tripSpeed,
  tripsUnderWay,
} from '../../domain/transit/train-drive';
import type { TrainBody } from '../../world/vehicles/train-body';
import type { TrainModel } from '../../world/vehicles/train-types';
import type { RailGame, Run } from './rail-game';
import type { TrackClearance } from './track-clearance';
import { updateDoors } from './train-doors';

type Service = RailContent['service'];

/** Models are drawn for trains nearer than this; the fleet of traffic has those nearer than FLEET_RANGE. */
const FLEET_RANGE = 190;
const UNDRESS_MARGIN = 30;
const MAX_MODELS = 4;
const SPAWN_INTERVAL = 1;
const DAY = 86400;
/** Where a lead piece looks for people: this far behind the front */
const LEAD_MIDDLE = 5.64;

/** What the service needs besides the game */
export interface ServiceParts {
  service: Service;
  tracks: readonly Track[];
  schedule: Schedule;
  singles: readonly SingleSection[];
  game: RailGame;
  body: TrainBody;
  clearance: TrackClearance;
  /** Trains nearer than this get a model */
  nearLimit: number;
}

/** The trains of the timetable: which run, where they stand, whether a model is drawn and what they do */
export class TrainService {
  readonly runs = new Map<string, Run>();
  /** The runs with a model that is near enough to matter for the traffic */
  readonly near: Run[] = [];
  readonly pool: TrainModel[] = [];
  readonly #finished = new Map<number, number>();
  readonly #parts: ServiceParts;
  readonly #scratch: TripState = { at: 0, speed: 0, halt: null, rest: 0 };
  clock = (Date.now() / 1000) % DAY;
  #spawnNext = 0;

  constructor(parts: ServiceParts) {
    this.#parts = parts;
  }

  /** Puts the clock to a time of day and starts all trips again */
  setClock(time: number): void {
    this.clock = time;
    this.runs.clear();
    this.#finished.clear();
    for (const model of this.pool) this.undress(model);
    this.spawn();
  }

  /** The state of a trip at a time of the trip; valid until the next call */
  stateAt(direction: number, time: number, out: TripState = this.#scratch): TripState {
    const plan = this.#parts.schedule.plans[direction];
    if (plan) tripState(plan, time, out);
    return out;
  }

  addRun(direction: number, trip: number, tau: number): Run {
    const { service, schedule } = this.#parts;
    const identity = tripIdentity(service, direction, trip);
    const state = this.stateAt(direction, tau, { at: 0, speed: 0, halt: null, rest: 0 });
    const run: Run = {
      key: String(direction) + '|' + String(trip),
      dir: direction,
      k: trip,
      tau,
      rate: 1,
      s: state.at,
      v: state.speed,
      halt: state.halt,
      rest: state.rest,
      hold: null,
      model: null,
      ringNext: 0,
      block: 0,
      foe: null,
      late: 0,
      ref: identity.ref,
      dest: identity.destination,
      colour: identity.colour,
      unit: identity.unit,
      stops: (schedule.plans[direction]?.halts ?? []).map((halt) => ({ name: halt.stop.name, s: halt.at })),
    };
    this.runs.set(run.key, run);
    return run;
  }

  /** Starts the trips that are under way now and have no run yet */
  spawn(): void {
    const { schedule } = this.#parts;
    for (const direction of [0, 1])
      for (const trip of tripsUnderWay(schedule, direction, this.clock, this.#finished.get(direction)))
        if (!this.runs.has(String(direction) + '|' + String(trip)))
          this.addRun(direction, trip, timetableTime(schedule, direction, trip, this.clock));
  }

  undress(model: TrainModel): void {
    this.#parts.body.undress(model);
    this.#leaveFleet(model);
  }

  #leaveFleet(model: TrainModel): void {
    if (!model.inFleet) return;
    model.inFleet = false;
    const { fleet } = this.#parts.game;
    for (const car of model.cars) {
      const index = fleet.indexOf(car.ve);
      if (index >= 0) fleet.splice(index, 1);
    }
  }

  #isRidden(run: Run): boolean {
    return this.#parts.game.player.passenger?.rail?.run === run;
  }

  #distance(run: Run): number {
    const track = this.#parts.tracks[run.dir];
    const { player } = this.#parts.game;
    if (!track) return 1e9;
    let nearest = 1e9;
    for (const back of [0, this.#parts.service.train.length / 2, this.#parts.service.train.length]) {
      const [x, , z] = trackSpot(track, run.s - back);
      nearest = Math.min(nearest, Math.hypot(x - player.x, z - player.z));
    }
    return nearest;
  }

  /** A train out of sight catches up with its timetable if nobody sees it jump */
  #catchUp(run: Run, planned: number): void {
    const { service, game, tracks, nearLimit } = this.#parts;
    const out = this.stateAt(run.dir, planned, { at: 0, speed: 0, halt: null, rest: 0 });
    const track = tracks[run.dir];
    if (!track) return;
    const [x, , z] = trackSpot(track, out.at - service.train.length / 2);
    const isClear = ![...this.runs.values()].some(
      (other) =>
        other !== run && other.dir === run.dir && Math.abs(other.s - out.at) < service.train.length + 15,
    );
    const position = {
      distanceToPlayer: Math.hypot(x - game.player.x, z - game.player.z),
      nearLimit: nearLimit + 80,
      isClear,
    };
    if (mayCatchUp({ late: run.late, isShown: !!run.model, isRidden: this.#isRidden(run) }, position)) {
      run.tau = planned;
      run.rate = 1;
      run.hold = null;
    }
  }

  /** The free way ahead of a train in metres */
  #roomAhead(run: Run, isClose: boolean): number {
    const { singles, service, clearance } = this.#parts;
    const length = service.train.length;
    const runs = [...this.runs.values()];
    let room = limitBySingleTrack(run, singles, runs, length);
    room = Math.min(room, limitByTrainAhead(run, runs, length));
    run.foe = null;
    if (isClose && !clearance.isDeck(run) && (!run.halt || run.rest < 1.5))
      room = Math.min(room, clearance.ahead(run, (run.v * run.v) / 3 + 9));
    return room;
  }

  /** The train must wait because people are in the way of its lead piece */
  #isHeldByPeople(run: Run, next: TripState, isClose: boolean): boolean {
    const { game, tracks, clearance } = this.#parts;
    const track = tracks[run.dir];
    const lead = run.model?.lead;
    if (!isClose || clearance.isDeck(run) || next.speed <= 0.05 || !track || !lead) return false;
    if (!run.model?.cars[0]?.g.visible) return false;
    const [x, , z] = trackSpot(track, next.at - LEAD_MIDDLE);
    return !game.clearPeople(lead, x, z, lead.a);
  }

  /** Moves the time of the trip on; a train stops for people in its way */
  #advance(run: Run, seconds: number, room: number, isClose: boolean): TripState {
    const now = this.stateAt(run.dir, run.tau);
    run.rate = nextRate({ rate: run.rate, speed: run.v, late: run.late }, room, now.speed, seconds);
    if (now.halt && run.rest > seconds * 2 && now.rest > seconds * 2) run.rate = 1;
    const was = run.tau;
    run.tau += seconds * run.rate;
    const next = this.stateAt(run.dir, run.tau);
    if (!this.#isHeldByPeople(run, next, isClose)) return next;
    run.tau = was;
    run.rate = 0;
    const held = this.stateAt(run.dir, was);
    held.speed = 0;
    return held;
  }

  /** Bells: at departure, before an obstacle, and when people walk near the track */
  #ring(run: Run, room: number, wasAtHalt: boolean, isClose: boolean): void {
    const { game } = this.#parts;
    const time = game.now();
    const bell = bellFor(
      {
        speed: run.v,
        rest: run.rest,
        hasObstacle: run.foe !== null,
        room,
        wasAtHalt,
        isClose,
        time,
        next: run.ringNext,
      },
      () => this.#isPeopleAhead(run),
    );
    for (const ring of bell) {
      run.ringNext = ring.until;
      game.ring(run, ring.count);
    }
  }

  #isPeopleAhead(run: Run): boolean {
    const { game, tracks } = this.#parts;
    const track = tracks[run.dir];
    if (!track) return false;
    const [x, , z] = trackSpot(track, run.s + 6 + run.v * 1.2);
    const { player } = game;
    return game.isPersonNear(x, z, 3.4) || (!player.drive && Math.hypot(player.x - x, player.z - z) < 4.5);
  }

  /** One train for a time step: timetable, rate, obstacles, bell */
  drive(run: Run, seconds: number): void {
    const { schedule, clearance } = this.#parts;
    const isClose = !!run.model?.inFleet;
    const planned = timetableTime(schedule, run.dir, run.k, this.clock);
    run.late = planned - run.tau;
    if (Math.abs(run.late) > 0.5 && !this.#isRidden(run) && !run.model) this.#catchUp(run, planned);
    const room = this.#roomAhead(run, isClose);
    const next = this.#advance(run, seconds, room, isClose);
    const wasAtHalt = run.halt !== null;
    run.s = next.at;
    run.v = tripSpeed(next, run.rate);
    run.halt = next.halt;
    run.rest = next.rest;
    if (!run.model) return;
    this.#ring(run, room, wasAtHalt, isClose);
    if (run.foe && run.v < 0.3 && !run.halt) {
      run.block += seconds;
      if (run.block > 3) clearance.unblock(run);
    } else run.block = 0;
  }

  /** Shows a model for a train that comes near and takes it away when it is far */
  #manageModel(run: Run, distance: number): TrainModel | null {
    const { body, nearLimit } = this.#parts;
    const mine = this.#isRidden(run);
    if (distance < nearLimit || mine) {
      if (!run.model) {
        let model = this.pool.find((item) => !item.run);
        if (!model && this.pool.length < MAX_MODELS) {
          model = body.create();
          this.pool.push(model);
        }
        if (model) body.dress(model, run);
      }
    } else if (run.model && distance > nearLimit + UNDRESS_MARGIN) this.undress(run.model);
    return run.model;
  }

  /** The first thing the game asks every frame: drive all trains and place the models */
  step(seconds: number): void {
    this.clock += seconds;
    if (this.clock > this.#spawnNext || this.#spawnNext - this.clock > 5) {
      this.#spawnNext = this.clock + SPAWN_INTERVAL;
      this.spawn();
    }
    this.near.length = 0;
    for (const run of [...this.runs.values()]) {
      this.drive(run, seconds);
      if (this.#finishIfAtEnd(run)) continue;
      const distance = this.#distance(run);
      const model = this.#manageModel(run, distance);
      if (!model) continue;
      this.#parts.body.pose(model, run);
      this.#joinFleet(run, model, distance);
      updateDoors({
        run,
        model,
        distance,
        service: this.#parts.service,
        schedule: this.#parts.schedule,
        game: this.#parts.game,
      });
    }
  }

  #finishIfAtEnd(run: Run): boolean {
    const track = this.#parts.tracks[run.dir];
    if (!track || run.s < track.count - 2) return false;
    this.#finished.set(run.dir, Math.max(this.#finished.get(run.dir) ?? -1e9, run.k));
    if (run.model) this.undress(run.model);
    this.runs.delete(run.key);
    return true;
  }

  #joinFleet(run: Run, model: TrainModel, distance: number): void {
    if (distance < FLEET_RANGE || this.#isRidden(run)) {
      this.near.push(run);
      if (model.inFleet) return;
      model.inFleet = true;
      for (const car of model.cars) this.#parts.game.fleet.push(car.ve);
    } else this.#leaveFleet(model);
  }
}
