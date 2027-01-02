import { expect, test } from 'vitest';
import {
  bellFor,
  limitBySingleTrack,
  limitByTrainAhead,
  mayCatchUp,
  nextRate,
  type BellSituation,
  type DrivenRun,
} from '../../src/domain/transit/train-drive';
import type { SingleSection } from '../../src/domain/transit/track-pairs';

const SECTION = [
  [100, 200],
  [150, 250],
] as unknown as SingleSection;
const run = (patch: Partial<DrivenRun>): DrivenRun => ({
  dir: 0,
  s: 0,
  v: 0,
  hold: null,
  late: 0,
  model: null,
  ...patch,
});

test('a train enters a single track section only when no train of the other direction is in it', () => {
  const entering = run({ s: 95, v: 5 });
  expect(limitBySingleTrack(entering, [SECTION], [{ dir: 1, hold: SECTION }], 50)).toBeCloseTo(3);
  expect(entering.hold).toBeNull();
  expect(limitBySingleTrack(entering, [SECTION], [{ dir: 1, hold: null }], 50)).toBe(1e9);
  expect(entering.hold).toBe(SECTION);
});

test('the section is given up when the tail has left it', () => {
  const leaving = run({ s: 260, hold: SECTION });
  limitBySingleTrack(leaving, [SECTION], [], 50);
  expect(leaving.hold).toBeNull();
});

test('a train keeps a gap to the train ahead, but only if it is shown or late', () => {
  const others = [{ dir: 0, s: 100 }];
  expect(limitByTrainAhead(run({ s: 60 }), others, 50)).toBe(1e9);
  expect(limitByTrainAhead(run({ s: 60, late: 2 }), others, 50)).toBe(100 - 50 - 60 - 7);
  expect(limitByTrainAhead(run({ s: 60, model: {} }), [{ dir: 1, s: 100 }], 50)).toBe(1e9);
});

test('the rate falls with the room ahead and recovers slowly', () => {
  const state = { rate: 1, speed: 10, late: 0 };
  expect(nextRate(state, 0.2, 10, 0.1)).toBeCloseTo(1 - (0.1 * 4.5) / 10);
  expect(nextRate({ ...state, rate: 0.5 }, 1e9, 10, 1)).toBeCloseTo(0.6);
  expect(nextRate({ ...state, rate: 0.5 }, 1e9, 10, 100)).toBe(1);
  // A late train may go a little faster
  expect(nextRate({ rate: 1, speed: 10, late: 5 }, 1e9, 10, 1)).toBeCloseTo(1.1);
});

test('a train out of sight catches up with its timetable only if nobody is near', () => {
  const position = { distanceToPlayer: 900, nearLimit: 500, isClear: true };
  expect(mayCatchUp({ late: 3, isShown: false, isRidden: false }, position)).toBe(true);
  expect(mayCatchUp({ late: 0.2, isShown: false, isRidden: false }, position)).toBe(false);
  expect(mayCatchUp({ late: 3, isShown: false, isRidden: true }, position)).toBe(false);
  expect(mayCatchUp({ late: 3, isShown: false, isRidden: false }, { ...position, isClear: false })).toBe(
    false,
  );
});

const quiet: BellSituation = {
  speed: 0,
  rest: 0,
  hasObstacle: false,
  room: 1e9,
  wasAtHalt: false,
  isClose: true,
  time: 10_000,
  next: 0,
};

test('the bell rings at departure, before an obstacle, and for people near the track', () => {
  expect(bellFor(quiet, () => false)).toEqual([]);
  expect(bellFor({ ...quiet, wasAtHalt: true, rest: 1 }, () => false)).toEqual([{ count: 2, until: 14_000 }]);
  expect(bellFor({ ...quiet, hasObstacle: true, room: 10, speed: 5 }, () => false)).toEqual([
    { count: 3, until: 12_500 },
  ]);
  expect(bellFor({ ...quiet, speed: 5 }, () => true)).toEqual([{ count: 2, until: 19_000 }]);
  expect(bellFor({ ...quiet, speed: 5, next: 20_000 }, () => true)).toEqual([]);
});
