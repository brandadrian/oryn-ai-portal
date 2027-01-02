import { expect, test } from 'vitest';
import { BusTimetable } from '../../src/domain/transit/bus-timetable';

const at = (clock: number): BusTimetable => {
  const timetable = new BusTimetable(900);
  timetable.update(clock, []);
  return timetable;
};

test('always has the next departures of every line, the soonest first', () => {
  const open = at(0).open([0, 1, 2]);
  expect(open.slice(0, 3).map(({ line, due }) => [line, due])).toEqual([
    [0, 0],
    [1, 137],
    [2, 274],
  ]);
});

test('a bus on its way drives one departure, which is not listed twice', () => {
  const timetable = at(100);
  const bus = {};
  timetable.update(100, [{ bus, line: 1, seconds: 30 }]);
  expect(timetable.open([1]).map((slot) => slot.due)).toEqual([937]);
});

test('a departure stays gone after its bus has served the stop', () => {
  const timetable = at(100);
  timetable.update(100, [{ bus: {}, line: 1, seconds: 5 }]);
  timetable.update(105, []);
  expect(timetable.open([1])[0]?.due).toBe(932);
});

test('a departure comes back if its bus vanishes far from the stop', () => {
  const timetable = at(100);
  timetable.update(100, [{ bus: {}, line: 1, seconds: 40 }]);
  timetable.update(105, []);
  expect(timetable.open([1])[0]?.due).toBe(32);
});

test('a departure without a bus is given up shortly after it was due', () => {
  expect(at(155).open([1])[0]?.due).toBe(-18);
  expect(at(160).open([1])[0]?.due).toBe(877);
});
