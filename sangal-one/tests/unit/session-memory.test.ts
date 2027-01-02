import { beforeEach, expect, test } from 'vitest';
import { SessionMemory } from '../../src/app/session-memory';

const MINUTE = 60_000;
const KEY = 'sangal.session.2027';
const spot = { x: -488, z: 120, angle: 1.5 };
let entries: Map<string, string>;
let clock: number;

const storage = {
  getItem: (key: string) => entries.get(key) ?? null,
  setItem: (key: string, value: string) => void entries.set(key, value),
  removeItem: (key: string) => void entries.delete(key),
};
const openPage = (year = '2027') => new SessionMemory(storage, year, () => clock);

beforeEach(() => {
  entries = new Map();
  clock = 1_000_000;
});

test('a first visit or a new tab has nothing to continue', () => {
  expect(openPage().takeSaved()).toBeNull();
});

test('a reload goes on at the last place, also hours later', () => {
  const page = openPage();
  page.remember(spot);
  page.leave();
  clock += 300 * MINUTE;
  expect(openPage().takeSaved()).toEqual(spot);
});

test('any number of reloads keeps the place', () => {
  openPage().remember(spot);
  for (let i = 0; i < 6; i++) {
    const page = openPage();
    expect(page.takeSaved()).toEqual(spot);
    page.leave();
  }
});

test('the years never use the place of each other', () => {
  openPage('2027').remember(spot);
  expect(openPage('1910').takeSaved()).toBeNull();
  expect(openPage('2027').takeSaved()).toEqual(spot);
});

test('the start screen comes back after three interruptions in a row', () => {
  openPage().remember(spot);
  for (const expected of [spot, spot, null]) expect(openPage().takeSaved()).toEqual(expected);
});

test('a page that ran for a while counts as healthy again', () => {
  openPage().remember(spot);
  for (let i = 0; i < 5; i++) {
    const page = openPage();
    expect(page.takeSaved()).toEqual(spot);
    clock += 2 * MINUTE;
    page.remember(spot);
  }
});

test('broken or incomplete data does no harm', () => {
  for (const text of ['{broken', '"text"', '{"spot":{"x":1}}', '{"spot":{"x":null,"z":0,"angle":0}}']) {
    entries.set(KEY, text);
    expect(openPage().takeSaved()).toBeNull();
  }
});

test('forbidden storage does no harm', () => {
  const forbidden = () => {
    throw new Error('forbidden');
  };
  const page = new SessionMemory({ getItem: forbidden, setItem: forbidden, removeItem: forbidden }, '2027');
  page.remember(spot);
  page.leave();
  expect(page.takeSaved()).toBeNull();
});
