import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import content from '../../src/content/2027/beer-gardens.json';
import buses from '../../src/content/2027/buses.json';
import people from '../../src/content/2027/people.json';
import traffic from '../../src/content/2027/road-traffic.json';
import sounds from '../../src/content/2027/sounds.json';
import type { BeerGardensContent } from '../../src/content/schemas/beer-gardens';
import { placeLevel } from '../../src/domain/audio/ambience';
import {
  gardenMiddle,
  gardenTables,
  planGarden,
  seatsAround,
  seatsOf,
  servedGuests,
} from '../../src/domain/people/beer-garden';
import { carriageways, isOnStreet } from '../../src/domain/people/street-rule';
import type { Way } from '../../src/domain/traffic/old-town-net';
import { createRandom } from '../../src/shared/random';
import { readFootprints } from './measured-footprints';

const { gardens, taken } = content as BeerGardensContent;
const guestsAt = (level: string) =>
  gardens.map((garden) =>
    planGarden(garden, taken, level, createRandom(1)).filter(({ guests }) => guests.length),
  );

test('about a third of the tables are taken on a PC, half of that on a phone (FR-128)', () => {
  const tablesOf = (level: string) => guestsAt(level).map((tables) => tables.length);
  for (const [i, garden] of gardens.entries())
    expect(Math.abs((tablesOf('gut')[i] ?? 0) - garden.tables.length / 3), garden.name).toBeLessThan(1);
  const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);
  const all = sum(gardens.map(({ tables }) => tables.length));
  expect(sum(tablesOf('gut')) / all).toBeGreaterThan(0.28);
  expect(sum(tablesOf('gut')) / all).toBeLessThan(0.4);
  expect(sum(tablesOf('niedrig')) / sum(tablesOf('gut'))).toBeLessThan(0.65);
});

test('every third of the other tables has guests, and not more than it has chairs', () => {
  const table = { x: 0, z: 0, seats: seatsAround([0, 0], 0.4, 2, 0.7) };
  const sizes = Array.from(
    { length: 90 },
    (_, i) => servedGuests(table, i, taken, 'gut', createRandom(i + 1)).length,
  );
  expect(sizes.filter(Boolean).length).toBe(30);
  expect(Math.max(...sizes)).toBe(2);
});

test('two to four guests sit at a taken table and look at it', () => {
  for (const table of guestsAt('gut').flat()) {
    expect(table.guests.length).toBeGreaterThanOrEqual(2);
    expect(table.guests.length).toBeLessThanOrEqual(4);
    for (const { x, z, angle } of table.guests) {
      const ahead = { x: x + Math.sin(angle) * 0.7, z: z + Math.cos(angle) * 0.7 };
      expect(Math.hypot(ahead.x - table.x, ahead.z - table.z)).toBeLessThan(0.4);
    }
  }
});

const { buildings_roads: ways } = JSON.parse(readFileSync('public/data/2027/old-town.json', 'utf8')) as {
  buildings_roads: Way[];
};
type Spot = readonly [x: number, z: number];

test('every chair is clear of houses and streets, with room to pass behind it', () => {
  const streets = carriageways(ways, traffic.oldTown as Parameters<typeof carriageways>[1], buses.lines);
  const isInMeasuredHouse = readFootprints();
  for (const garden of gardens)
    for (const { x, z, angle } of gardenTables(garden).flatMap(seatsOf)) {
      // Everybody looks at the table, so the way is behind the back
      const behind: Spot = [x - Math.sin(angle) * 0.9, z - Math.cos(angle) * 0.9];
      for (const spot of [[x, z] as Spot, behind])
        expect(isInMeasuredHouse(...spot), garden.name).toBe(false);
      expect(isOnStreet([x, z], streets), garden.name).toBe(false);
    }
});

test('the measured houses are read correctly', () => {
  const isInMeasuredHouse = readFootprints();
  // Wirtschaft zur alten Post, and the street in front of it
  expect(isInMeasuredHouse(-31, 34)).toBe(true);
  expect(isInMeasuredHouse(-22, 48)).toBe(false);
});

test('no fixed walk leads through a table', () => {
  const distance = ({ x, z }: { x: number; z: number }, walk: (typeof people.passerGroups)[number]) => {
    const [dx, dz] = [walk.toX - walk.fromX, walk.toZ - walk.fromZ];
    const at = ((x - walk.fromX) * dx + (z - walk.fromZ) * dz) / (dx * dx + dz * dz);
    const along = Math.min(1, Math.max(0, at));
    return Math.hypot(x - walk.fromX - dx * along, z - walk.fromZ - dz * along);
  };
  for (const garden of gardens)
    for (const table of gardenTables(garden))
      // People walk up to 1.9 m beside the line
      for (const walk of people.passerGroups)
        expect(distance(table, walk), garden.name).toBeGreaterThan(1.9 + 0.5);
});

test('a garden is heard nearby only', () => {
  const { terrace, gardenLaughter } = sounds.recordings;
  for (const range of [terrace.range, gardenLaughter.range]) {
    expect(range).toBeLessThanOrEqual(28);
    for (const garden of gardens) {
      const [x, z] = gardenMiddle(garden);
      expect(placeLevel({ x, z }, [[x, z]], range)).toBe(1);
      expect(placeLevel({ x: x + range + 1, z }, [[x, z]], range)).toBe(0);
    }
  }
});
