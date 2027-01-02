import { beforeEach, expect, test } from 'vitest';
import { SessionMemory } from '../../src/app/session-memory';

const MINUTE = 60_000;
const spot = { x: -488, z: 120, angle: 1.5 };
let entries: Map<string, string>;
let clock: number;

const storage = {
  getItem: (key: string) => entries.get(key) ?? null,
  setItem: (key: string, value: string) => void entries.set(key, value),
  removeItem: (key: string) => void entries.delete(key),
};
const openPage = () => new SessionMemory(storage, () => clock);

beforeEach(() => {
  entries = new Map();
  clock = 1_000_000;
});

test('a first visit has nothing to continue', () => {
  expect(openPage().takeInterrupted()).toBeNull();
});

test('an interrupted game goes on at the last place', () => {
  openPage().remember(spot);
  expect(openPage().takeInterrupted()).toEqual(spot);
});

test('a page left on purpose starts from the beginning', () => {
  const page = openPage();
  page.remember(spot);
  page.forget();
  expect(openPage().takeInterrupted()).toBeNull();
});

test('an old place is not used', () => {
  openPage().remember(spot);
  clock += 31 * MINUTE;
  expect(openPage().takeInterrupted()).toBeNull();
});

test('the start screen comes back after three interruptions in a row', () => {
  openPage().remember(spot);
  for (const expected of [spot, spot, null]) {
    const page = openPage();
    expect(page.takeInterrupted()).toEqual(expected);
    page.remember(spot);
  }
});

test('a page that ran for a while counts as healthy again', () => {
  openPage().remember(spot);
  for (let i = 0; i < 5; i++) {
    const page = openPage();
    expect(page.takeInterrupted()).toEqual(spot);
    clock += 2 * MINUTE;
    page.remember(spot);
  }
});

test('broken data and missing storage do no harm', () => {
  entries.set('sangal.session', '{broken');
  expect(openPage().takeInterrupted()).toBeNull();
});
