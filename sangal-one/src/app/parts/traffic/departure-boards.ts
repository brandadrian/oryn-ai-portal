// SANGAL ONE · Departure boards: the buses and trains that really come. Rules: domain/transit/departures
import {
  busDepartures,
  dueText,
  nextDepartures,
  stopOf,
  trainDepartures,
  type BusOnWay,
  type Departure,
  type IsStop,
} from '../../../domain/transit/departures';
import { BusTimetable } from '../../../domain/transit/bus-timetable';
import { liveBoards, type BoardStops } from '../../../world/transit/live-board';
import type { TrainService } from '../../transit/train-service';
import { content } from '../core/loaded-data';
import { parts } from '../parts';
import { isNearPlayer, supplyBus } from './bus-supply';
import type { Schedule } from '../../../domain/transit/timetable';

const EVERY_MS = 2000;
const ROWS = 3;
/** So many seconds before it is due a bus is brought to its line */
const LEAD_SECONDS = 40;

const busesOnWay = (): BusOnWay[] =>
  parts.vehicles.fleet.flatMap((vehicle) => {
    const { ai, line, type } = vehicle;
    return ai && line && !line.astray
      ? [
          {
            bus: vehicle,
            number: parts.busRides.busLines.indexOf(line.L),
            halfLength: type.hl,
            ref: line.ref,
            destination: line.dest,
            at: line.s,
            wait: line.wait,
            served: line.served,
            stops: line.L.stops,
          },
        ]
      : [];
  });

interface BusBoard {
  isStop: IsStop;
  /** Lists the departures. `used` are the buses that boards near the player list already */
  update: (clock: number, buses: readonly BusOnWay[], used: ReadonlySet<object>) => Departure[];
}

/** The buses of one stop: those on their way and the departures of the timetable that wait for one */
function createBusBoard(isStop: IsStop): BusBoard {
  const timetable = new BusTimetable(content.buses.headwaySeconds);
  const lines = parts.busRides.busLines;
  // Where a line ends nobody gets on
  const serving = lines.flatMap(({ stops }, i) => (stops.slice(0, -1).some(isStop) ? [i] : []));
  return {
    isStop,
    update: (clock, buses, used) => {
      const coming = busDepartures(
        buses.filter(({ number }) => serving.includes(number)),
        isStop,
      );
      timetable.update(
        clock,
        coming.map(({ bus, number, seconds }) => ({ bus, line: number, seconds })),
      );
      const open = timetable.open(serving);
      const next = open.find((slot) => slot.due <= LEAD_SECONDS);
      const line = next && lines[next.line];
      const bus = line && supplyBus(line, isStop, next.due, used);
      if (next && bus) timetable.claim(bus, next.key, Math.max(0, next.due));
      const listed = open.flatMap(({ line: number, due }) => {
        const found = lines[number];
        return found
          ? [{ line: found.ref, destination: found.dest, seconds: Math.max(0, due), isHere: false }]
          : [];
      });
      return [...coming, ...listed];
    },
  };
}

/** The buses that the boards near the player list, so that none of them is taken away for another stop */
function listedBuses(boards: Iterable<BusBoard>, buses: readonly BusOnWay[]): Set<object> {
  const isNear = ({ isStop }: BusBoard): boolean =>
    parts.busRides.busLines.some(({ stops }) => stops.some((stop) => isStop(stop) && isNearPlayer(stop)));
  return new Set(
    [...boards].filter(isNear).flatMap(({ isStop }) => busDepartures(buses, isStop).map(({ bus }) => bus)),
  );
}

/** Keeps all boards up to date */
export function startDepartureBoards(trains: TrainService, schedule: Schedule): void {
  const timetable = { schedule, service: content.rail.service };
  const busBoards = new Map<string, BusBoard>();
  const busesAt = (stop: string, kerbs: BoardStops['kerbs']): BusBoard => {
    const key = JSON.stringify([stop, kerbs]);
    const board = busBoards.get(key) ?? createBusBoard(stopOf(stop, kerbs));
    busBoards.set(key, board);
    return board;
  };
  const update = (): void => {
    const buses = busesOnWay();
    const now = {
      clock: trains.clock,
      runs: [...trains.runs.values()].map(({ dir, k, tau }) => ({ direction: dir, trip: k, time: tau })),
    };
    const used = listedBuses(busBoards.values(), buses);
    const { boardNow, boardEmpty } = content.buses.texts;
    for (const board of liveBoards) {
      const { bus, kerbs, train } = board.stops;
      const departures = [
        ...(bus ? busesAt(bus, kerbs).update(trains.clock, buses, used) : []),
        ...(train ? trainDepartures(now, timetable, train) : []),
      ];
      const rows = nextDepartures(departures, ROWS).map((departure) => ({
        line: departure.line,
        destination: departure.destination,
        due: dueText(departure, boardNow),
      }));
      board.show(rows, boardEmpty);
    }
  };
  update();
  setInterval(update, EVERY_MS);
}
