import type { RailContent } from '../../content/schemas/rail';
import { tripIdentity } from './rail-rules';
import type { Schedule } from './timetable';

/** Metres a bus covers in a second on its way, and the seconds one stop costs it */
const BUS_PACE = 7;
const BUS_WAIT = 6;
/** A stop this far behind the front of a bus still counts as ahead, as for stopping */
const STOP_SLACK = 9;
/** A bus with its front this near to the stop is pulling in */
const PULLING_IN_M = 30;
/** A train this many seconds before its arrival is pulling in */
const PULLING_IN_SECONDS = 10;

export interface Departure {
  line: string;
  destination: string;
  seconds: number;
  /** The vehicle stands at the stop or is pulling in. Only then the board says «now» */
  isHere: boolean;
}

/** A bus on its line, as far as a board needs it */
export interface BusOnWay {
  /** The vehicle, to tell the buses apart */
  bus: object;
  /** Number of its line in the list of lines */
  number: number;
  halfLength: number;
  ref: string;
  destination: string;
  /** Distance along the line */
  at: number;
  /** Seconds it still waits at the stop it served last */
  wait: number;
  served: { name: string } | null;
  stops: readonly { name: string; at: number }[];
}

export function busDepartures(
  buses: readonly BusOnWay[],
  stop: string,
): (Departure & { bus: object; number: number })[] {
  return buses.flatMap((bus) => {
    const departure = { line: bus.ref, destination: bus.destination, bus: bus.bus, number: bus.number };
    if (bus.served?.name === stop && bus.wait > 0) return [{ ...departure, seconds: 0, isHere: true }];
    const front = bus.at + bus.halfLength;
    const ahead = bus.stops.filter((item) => item !== bus.served && item.at > front - STOP_SLACK);
    const index = ahead.findIndex((item) => item.name === stop);
    const found = ahead[index];
    if (!found) return [];
    const way = Math.max(0, found.at - front);
    const seconds = way / BUS_PACE + index * BUS_WAIT;
    return [{ ...departure, seconds, isHere: index === 0 && way <= PULLING_IN_M }];
  });
}

/** The trips under way, by direction and number, with the seconds they are into their timetable */
export interface TrainsNow {
  clock: number;
  runs: readonly { direction: number; trip: number; time: number }[];
}

/** Trips that have not started yet and are still listed */
const COMING_TRIPS = 2;

export function trainDepartures(
  { clock, runs }: TrainsNow,
  { schedule, service }: { schedule: Schedule; service: RailContent['service'] },
  stop: string,
): Departure[] {
  return schedule.plans.flatMap((plan, direction) => {
    const halt = plan.halts.find((item) => item.stop.name === stop);
    if (!halt) return [];
    const arrive = plan.arrive[halt.at] ?? 0;
    const leave = plan.leave[halt.at] ?? 0;
    const start = schedule.start[direction === 0 ? 0 : 1];
    const last = Math.floor((clock - start) / schedule.period);
    const coming = Array.from({ length: COMING_TRIPS }, (_, i) => last + 1 + i).map((trip) => ({
      direction,
      trip,
      time: clock - (trip * schedule.period + start),
    }));
    return [...runs.filter((run) => run.direction === direction), ...coming]
      .filter((run) => run.time <= leave)
      .map((run) => {
        const { ref, destination } = tripIdentity(service, direction, run.trip);
        const seconds = Math.max(0, arrive - run.time);
        return { line: ref, destination, seconds, isHere: seconds <= PULLING_IN_SECONDS };
      });
  });
}

/** The next departures for a board, the soonest first */
export const nextDepartures = (departures: readonly Departure[], count: number): Departure[] =>
  [...departures].sort((one, two) => one.seconds - two.seconds).slice(0, count);

/** What the board says about the time: `now` or the minutes, at least one while nothing is there */
export const dueText = ({ seconds, isHere }: Departure, now: string): string =>
  isHere ? now : `${String(Math.max(1, Math.round(seconds / 60)))}'`;
