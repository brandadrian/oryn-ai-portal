import type { Schedule, TripState } from './timetable';
import type { SingleSection } from './track-pairs';

/** What the driving rules need to know about one train on its trip */
export interface DrivenRun {
  /** 0 east, 1 west */
  dir: number;
  /** Distance of the front along the track */
  s: number;
  v: number;
  /** The section of single track that the train has reserved */
  hold: SingleSection | null;
  /** Seconds the train is behind its timetable (negative if ahead) */
  late: number;
  /** The drawn train, if one is shown for it */
  model: unknown;
}

/** Braking a train may use without being harsh, in metres per second squared */
const BRAKE_NORMAL = 2.2;
const BRAKE_HARD = 4.5;
/** Distance that a train keeps free before a train ahead, in metres */
const FOLLOW_GAP = 7;
const FOLLOW_LOOK = 60;

/**
 * Single track: a train only enters when no train of the other direction is in it.
 * Returns how far the train may still drive before it must wait, and keeps the reservation in `run.hold`.
 */
export function limitBySingleTrack(
  run: DrivenRun,
  sections: readonly SingleSection[],
  others: Iterable<Pick<DrivenRun, 'dir' | 'hold'>>,
  length: number,
): number {
  let room = 1e9;
  const stop = (run.v * run.v) / 2.4 + 5;
  const opposite = [...others].filter((other) => other.dir !== run.dir);
  for (const section of sections) {
    const [from, until] = section[run.dir === 0 ? 0 : 1];
    if (run.s > from - 1 && run.s - length < until + 2) run.hold = section;
    else if (run.s < from && from - run.s < stop + 4 && run.hold !== section) {
      if (opposite.some((other) => other.hold === section)) room = Math.min(room, from - run.s - 2);
      else run.hold = section;
    } else if (run.hold === section && run.s - length >= until + 2) run.hold = null;
  }
  return room;
}

/** A train ahead on the same track: keep a gap. Only for trains that are shown or late. */
export function limitByTrainAhead(
  run: DrivenRun,
  others: Iterable<Pick<DrivenRun, 'dir' | 's'>>,
  length: number,
): number {
  let room = 1e9;
  if (!(run.late > 1 || run.model)) return room;
  for (const other of others)
    if (other.dir === run.dir && other.s > run.s && other.s - length - run.s < FOLLOW_LOOK)
      room = Math.min(room, other.s - length - run.s - FOLLOW_GAP);
  return room;
}

/**
 * The share of the timetable speed the train drives at now.
 * `room` is the free distance ahead, `timetableSpeed` the speed the timetable asks for.
 */
export function nextRate(
  state: { rate: number; speed: number; late: number },
  room: number,
  timetableSpeed: number,
  seconds: number,
): number {
  let want = 1;
  if (room < 0.4) want = 0;
  else if (timetableSpeed > 0.1)
    want = Math.min(state.late > 3 ? 1.12 : 1, Math.sqrt(3 * room) / timetableSpeed);
  const brake = room < (state.speed * state.speed) / 5 ? BRAKE_HARD : BRAKE_NORMAL;
  if (want >= state.rate) return Math.min(want, state.rate + seconds / Math.max(timetableSpeed, 1));
  return timetableSpeed > 0.3 ? Math.max(want, state.rate - (seconds * brake) / timetableSpeed) : want;
}

/** The trips of a direction that are under way at a time of day and not yet finished. */
export function tripsUnderWay(
  schedule: Schedule,
  direction: number,
  clock: number,
  lastFinished: number | undefined,
): number[] {
  const plan = schedule.plans[direction];
  const start = schedule.start[direction === 0 ? 0 : 1];
  if (!plan) return [];
  const last = Math.floor((clock - start) / schedule.period);
  const first = Math.ceil((clock - start - plan.total) / schedule.period);
  const trips: number[] = [];
  for (let trip = first; trip <= last; trip++)
    if (!(lastFinished !== undefined && lastFinished >= trip)) trips.push(trip);
  return trips;
}

/** The time in the timetable that a trip should be at, at a time of day */
export const timetableTime = (schedule: Schedule, direction: number, trip: number, clock: number): number =>
  clock - (trip * schedule.period + schedule.start[direction === 0 ? 0 : 1]);

/** A train out of sight may jump to its timetable time if nobody is near and no other train is in the way. */
export function mayCatchUp(
  run: { late: number; isShown: boolean; isRidden: boolean },
  position: { distanceToPlayer: number; nearLimit: number; isClear: boolean },
): boolean {
  return (
    Math.abs(run.late) > 0.5 &&
    !run.isRidden &&
    !run.isShown &&
    position.distanceToPlayer > position.nearLimit &&
    position.isClear
  );
}

/** Brings a state of a trip to the values shown for the train: standing at a halt means no speed. */
export function tripSpeed(state: Pick<TripState, 'speed' | 'halt'>, rate: number): number {
  return state.halt ? 0 : state.speed * rate;
}

/** What the bell of a train knows */
export interface BellSituation {
  speed: number;
  rest: number;
  hasObstacle: boolean;
  /** Free distance ahead */
  room: number;
  /** The train stood at a halt before this step */
  wasAtHalt: boolean;
  /** The train is near the player and the traffic */
  isClose: boolean;
  /** Milliseconds */
  time: number;
  /** Milliseconds before which it does not ring again */
  next: number;
}

export interface Bell {
  count: number;
  /** Do not ring again before this time */
  until: number;
}

/** Rings when the train sets off from a halt */
const isDepartureBell = (situation: BellSituation): boolean =>
  situation.wasAtHalt && situation.rest < 2.2 && situation.rest > 0 && situation.time > situation.next;

/**
 * The bells a train rings in this step (zero to two): at departure, before an obstacle
 * and when people walk near the track. `isPeopleAhead` is only asked if it matters.
 */
export function bellFor(situation: BellSituation, isPeopleAhead: () => boolean): Bell[] {
  const { speed, room, time } = situation;
  const bells: Bell[] = [];
  let next = situation.next;
  if (isDepartureBell(situation)) {
    next = time + 4000;
    bells.push({ count: 2, until: next });
  }
  if (situation.hasObstacle && room < 16 && time > next) {
    bells.push({ count: speed > 1 ? 3 : 2, until: time + (speed > 1 ? 2500 : 6500) });
  } else if (situation.isClose && speed > 2 && time > next && isPeopleAhead()) {
    bells.push({ count: 2, until: time + 9000 });
  }
  return bells;
}
