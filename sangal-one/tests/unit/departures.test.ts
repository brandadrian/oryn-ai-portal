import { expect, test } from 'vitest';
import {
  busDepartures,
  dueText,
  nextDepartures,
  stopOf,
  trainDepartures,
  type BusOnWay,
} from '../../src/domain/transit/departures';
import type { Schedule } from '../../src/domain/transit/timetable';

const bus: BusOnWay = {
  bus: {},
  number: 0,
  halfLength: 6,
  ref: '1',
  destination: 'Winkeln',
  at: 0,
  wait: 0,
  served: null,
  stops: [
    { name: 'Theater', x: 100, z: 0, at: 100 },
    { name: 'Bohl', x: 356, z: 0, at: 356 },
  ],
};

test('lists a bus with the time to the stop and the stops before it', () => {
  expect(busDepartures([bus], stopOf('Bohl'))).toMatchObject([
    { line: '1', destination: 'Winkeln', seconds: 56, isHere: false },
  ]);
});

test('shows a bus that waits as now and drops it once it drives off', () => {
  const stop = { name: 'Bohl', x: 356, z: 0, at: 356 };
  const here = { ...bus, at: 350, served: stop, stops: [stop] };
  expect(busDepartures([{ ...here, wait: 3 }], stopOf('Bohl'))[0]?.seconds).toBe(0);
  expect(busDepartures([here], stopOf('Bohl'))).toEqual([]);
});

test('does not list a bus that is past the stop or never comes there', () => {
  expect(busDepartures([{ ...bus, at: 400 }], stopOf('Bohl'))).toEqual([]);
  expect(busDepartures([bus], stopOf('Lachen'))).toEqual([]);
});

test('a board at one kerb lists only the buses that stop there', () => {
  expect(busDepartures([bus], stopOf('Bohl', [[350, 3]]))).toHaveLength(1);
  expect(busDepartures([bus], stopOf('Bohl', [[300, 40]]))).toEqual([]);
});

const service = {
  trains: [
    { ref: 'S21', colour: '#000000', destinations: ['Trogen', 'Appenzell'] },
    { ref: 'S22', colour: '#000000', destinations: ['Trogen', 'Teufen AR'] },
  ],
  unitNames: ['Säntis'],
} as unknown as Parameters<typeof trainDepartures>[1]['service'];

const schedule = {
  plans: [
    {
      halts: [{ stop: { name: 'St. Gallen', at: [1] }, at: 1 }],
      arrive: new Float32Array([0, 100]),
      leave: new Float32Array([0, 120]),
    },
  ],
  period: 600,
  start: [0, 0],
} as unknown as Schedule;

test('lists running and coming trains, not those that have left', () => {
  const runs = [
    { direction: 0, trip: 0, time: 130 },
    { direction: 0, trip: 2, time: 40 },
  ];
  const list = trainDepartures({ clock: 1240, runs }, { schedule, service }, 'St. Gallen');
  expect(list.map(({ line, seconds }) => [line, seconds])).toEqual([
    ['S21', 60],
    ['S22', 660],
    ['S21', 1260],
  ]);
});

test('keeps the soonest and words the time', () => {
  const list = [200, 20, 90].map((seconds) => ({ line: '1', destination: 'x', seconds, isHere: false }));
  expect(nextDepartures(list, 2).map((item) => item.seconds)).toEqual([20, 90]);
  expect(list.map((item) => dueText(item, 'jetzt'))).toEqual(["3'", "1'", "2'"]);
});

test('says «now» only for a bus that stands at the stop or pulls in', () => {
  const words = (at: number): string[] =>
    busDepartures([{ ...bus, at, stops: [{ name: 'Bohl', x: 356, z: 0, at: 356 }] }], stopOf('Bohl')).map(
      (item) => dueText(item, 'jetzt'),
    );
  expect(words(200)).toEqual(["1'"]);
  expect(words(325)).toEqual(['jetzt']);
  // A departure without a bus is never here, however late
  expect(dueText({ line: '121', destination: 'x', seconds: 0, isHere: false }, 'jetzt')).toBe("1'");
});
