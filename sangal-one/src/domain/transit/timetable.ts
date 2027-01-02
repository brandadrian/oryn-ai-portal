import type { RailContent } from '../../content/schemas/rail';
import { trackAlong, TRACK_KIND, type Track } from './track';

type Speeds = RailContent['service']['speeds'];

/** A stop with the point where the middle of the train stands, one per direction */
export interface StopAt {
  name: string;
  at: number[];
}

/** Where a train halts: the point where its tail stands when the middle is at the stop */
export interface Halt {
  stop: StopAt;
  at: number;
}

/** Speed and times of one direction, everything by point of the track */
export interface SpeedPlan {
  speed: Float32Array;
  halts: Halt[];
  arrive: Float32Array;
  leave: Float32Array;
  total: number;
}

export interface TrainTimes {
  length: number;
  dwell: number;
  push: number;
}

/** Place and speed of a train at some time of its trip */
export interface TripState {
  /** Distance along the track of the front */
  at: number;
  speed: number;
  halt: Halt | null;
  /** Seconds until it leaves the halt */
  rest: number;
}

export interface Schedule {
  plans: SpeedPlan[];
  /** Seconds between two trains of one direction */
  period: number;
  /** Second of the day when the train with number 0 starts, per direction */
  start: [number, number];
  /** Seconds added to the wait at a stop so that the trains meet where the track is double */
  pauses: Record<string, number>;
}

/** Points to look at on each side for the bend of the track */
const BEND_SPAN = 4;
/** Bends are turned to a speed with this divisor */
const BEND_SCALE = 8;

function topSpeed(track: Track, i: number, speeds: Speeds): number {
  const kind = track.kind[i];
  const x = track.x[i] ?? 0;
  const z = track.z[i] ?? 0;
  const { town, west } = speeds;
  let limit = speeds.street;
  if (kind === TRACK_KIND.tunnel) limit = speeds.tunnel;
  else if (kind) limit = speeds.roadbed;
  else if (Math.hypot(x - town.x, z - town.z) < town.radius) limit = town.limit;
  else if (x < west.beforeX) limit = west.limit;
  const [ax, az] = trackAlong(track, Math.max(1, i - BEND_SPAN));
  const [bx, bz] = trackAlong(track, Math.min(track.count - 2, i + BEND_SPAN));
  const turn = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / BEND_SCALE;
  return Math.min(limit, Math.sqrt(speeds.curve / Math.max(turn, 1e-4)));
}

/** The speed allowed at every point: bends, zones, stops and the push of the train */
export function createPlan(
  track: Track,
  stops: readonly StopAt[],
  direction: number,
  times: TrainTimes,
  speeds: Speeds,
): SpeedPlan {
  const count = track.count;
  const top = new Float32Array(count);
  const speed = new Float32Array(count);
  for (let i = 0; i < count; i++) top[i] = topSpeed(track, i, speeds);
  // The limit holds until the whole train has passed
  const span = Math.floor(times.length);
  for (let i = 0; i < count; i++) {
    let limit = 99;
    for (let j = Math.max(0, i - span); j <= i; j += 2) limit = Math.min(limit, top[j] ?? 99);
    speed[i] = limit;
  }
  const halts = stops
    .map((stop) => ({ stop, at: Math.round((stop.at[direction] ?? 0) + times.length / 2) }))
    .sort((one, two) => one.at - two.at);
  for (const halt of halts) speed[halt.at] = 0;
  for (let i = 1; i < count; i++)
    speed[i] = Math.min(speed[i] ?? 0, Math.sqrt((speed[i - 1] ?? 0) ** 2 + 2 * times.push));
  for (let i = count - 2; i >= 0; i--)
    speed[i] = Math.min(speed[i] ?? 0, Math.sqrt((speed[i + 1] ?? 0) ** 2 + 2 * times.push));
  return { speed, halts, arrive: new Float32Array(count), leave: new Float32Array(count), total: 0 };
}

/** Arrival and departure at every point; `extra` adds seconds to the wait at named stops. */
export function fillTimes(plan: SpeedPlan, dwell: number, extra: Record<string, number>): void {
  let time = 0;
  for (let i = 0; i < plan.speed.length; i++) {
    if (i) time += 2 / ((plan.speed[i - 1] ?? 0) + (plan.speed[i] ?? 0));
    plan.arrive[i] = time;
    const halt = plan.halts.find((item) => item.at === i);
    if (halt) time += dwell + (extra[halt.stop.name] ?? 0);
    plan.leave[i] = time;
  }
  plan.total = time;
}

/** Fills `out` with the place and speed of a train that is `time` seconds into its trip. */
export function tripState(plan: SpeedPlan, time: number, out: TripState): void {
  let low = 0;
  let high = plan.speed.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if ((plan.arrive[middle] ?? 0) <= time) low = middle;
    else high = middle - 1;
  }
  const leave = plan.leave[low] ?? 0;
  if (time < leave || low >= plan.speed.length - 1) {
    out.at = low;
    out.speed = 0;
    out.halt = plan.halts.find((item) => item.at === low) ?? null;
    out.rest = leave - time;
    return;
  }
  const since = time - leave;
  const from = plan.speed[low] ?? 0;
  const to = plan.speed[low + 1] ?? 0;
  const change = (to * to - from * from) / 2;
  out.at = Math.min(low + 1, low + from * since + (change * since * since) / 2);
  out.speed = from + change * since;
  out.halt = null;
  out.rest = 0;
}

/** Where the trains of both directions pass each other and what that means for the timetable */
export interface Meeting {
  /** Point of the first track, where the meeting is measured: the first and the last must be double track */
  points: [number, number, number];
  /** Stop that waits so that the trains meet at the points */
  restStop: string;
}

/** How the time of a train at a point differs between the directions: meeting trains have the same time. */
function createApart(plans: readonly SpeedPlan[], twin: Int32Array, times: TrainTimes) {
  const meetAt = (direction: number, index: number): number => {
    const plan = plans[direction];
    if (!plan) return 0;
    let at = Math.min(plan.speed.length - 1, Math.round(index + times.length / 2));
    const halt = plan.halts.find((item) => Math.abs(item.at - at) < 8);
    if (halt) at = halt.at;
    return ((plan.arrive[at] ?? 0) + (plan.leave[at] ?? 0)) / 2;
  };
  return (index: number): number => meetAt(0, index) - meetAt(1, twin[index] ?? 0);
}

/**
 * The timetable of both directions. The cycle follows from the time through the long tunnel,
 * the wait in the rest stop evens out what is left.
 */
export function createSchedule(
  twin: Int32Array,
  plans: SpeedPlan[],
  times: TrainTimes,
  meeting: Meeting,
): Schedule {
  const apart = createApart(plans, twin, times);
  const [first, second, third] = meeting.points;
  for (const plan of plans) fillTimes(plan, times.dwell, {});
  const period = apart(second) - apart(first);
  const restLength = ((period - ((apart(third) - apart(second)) % period)) % period) / 2;
  const pauses = { [meeting.restStop]: restLength };
  for (const plan of plans) fillTimes(plan, times.dwell, pauses);
  const offset = ((apart(first) % period) + period) % period;
  return { plans, period, start: [0, offset], pauses };
}
