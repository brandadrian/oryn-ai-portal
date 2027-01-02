// SANGAL ONE · Departure boards: the buses and trains that really come. Rules: domain/transit/departures
import {
  busDepartures,
  dueText,
  nextDepartures,
  trainDepartures,
  type BusOnWay,
} from '../../../domain/transit/departures';
import { liveBoards } from '../../../world/transit/live-board';
import type { TrainService } from '../../transit/train-service';
import { content } from '../core/loaded-data';
import { parts } from '../parts';
import type { Schedule } from '../../../domain/transit/timetable';

const EVERY_MS = 2000;
const ROWS = 3;

const busesOnWay = (): BusOnWay[] =>
  parts.vehicles.fleet.flatMap(({ ai, line, type }) =>
    ai && line && !line.astray
      ? [
          {
            halfLength: type.hl,
            ref: line.ref,
            destination: line.dest,
            at: line.s,
            wait: line.wait,
            served: line.served,
            stops: line.L.stops,
          },
        ]
      : [],
  );

/** Keeps all boards up to date */
export function startDepartureBoards(trains: TrainService, schedule: Schedule): void {
  const timetable = { schedule, service: content.rail.service };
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
        ...(bus ? busDepartures(buses, bus) : []),
        ...(train ? trainDepartures(now, timetable, train) : []),
      ];
      const rows = nextDepartures(departures, ROWS).map(({ line, destination, seconds }) => ({
        line,
        destination,
        due: dueText(seconds, boardNow),
      }));
      board.show(rows, boardEmpty);
    }
  };
  update();
  setInterval(update, EVERY_MS);
}
