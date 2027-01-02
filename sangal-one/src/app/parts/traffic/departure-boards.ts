// SANGAL ONE · Departure boards: the buses and trains that really come. Rules: domain/transit/departures
import {
  busDepartures,
  dueText,
  nextDepartures,
  trainDepartures,
  type BusOnWay,
  type Departure,
} from '../../../domain/transit/departures';
import { BusTimetable } from '../../../domain/transit/bus-timetable';
import { liveBoards } from '../../../world/transit/live-board';
import type { TrainService } from '../../transit/train-service';
import { content } from '../core/loaded-data';
import { parts } from '../parts';
import { supplyBus } from './bus-supply';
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

/** The buses of one stop: those on their way and the departures of the timetable that wait for one */
function createBusBoard(stop: string): (clock: number, buses: readonly BusOnWay[]) => Departure[] {
  const timetable = new BusTimetable(content.buses.headwaySeconds);
  return (clock, buses) => {
    const lines = parts.busRides.busLines;
    const serving = lines.flatMap((line, i) => (line.stops.some((item) => item.name === stop) ? [i] : []));
    const coming = busDepartures(buses, stop);
    timetable.update(
      clock,
      coming.map(({ bus, number, seconds }) => ({ bus, line: number, seconds })),
    );
    const open = timetable.open(serving);
    const next = open.find((slot) => slot.due <= LEAD_SECONDS);
    const line = next && lines[next.line];
    const bus = line && supplyBus(line, stop, next.due, new Set(coming.map((item) => item.bus)));
    if (next && bus) timetable.claim(bus, next.key, Math.max(0, next.due));
    const listed = open.flatMap(({ line: number, due }) => {
      const found = lines[number];
      return found
        ? [{ line: found.ref, destination: found.dest, seconds: Math.max(0, due), isHere: false }]
        : [];
    });
    return [...coming, ...listed];
  };
}

/** Keeps all boards up to date */
export function startDepartureBoards(trains: TrainService, schedule: Schedule): void {
  const timetable = { schedule, service: content.rail.service };
  const busBoards = new Map<string, ReturnType<typeof createBusBoard>>();
  const busesAt = (stop: string): ReturnType<typeof createBusBoard> => {
    const known = busBoards.get(stop) ?? createBusBoard(stop);
    busBoards.set(stop, known);
    return known;
  };
  const update = (): void => {
    const buses = busesOnWay();
    const now = {
      clock: trains.clock,
      runs: [...trains.runs.values()].map(({ dir, k, tau }) => ({ direction: dir, trip: k, time: tau })),
    };
    const { boardNow, boardEmpty } = content.buses.texts;
    for (const board of liveBoards) {
      const { bus, train } = board.stops;
      const departures = [
        ...(bus ? busesAt(bus)(trains.clock, buses) : []),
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
