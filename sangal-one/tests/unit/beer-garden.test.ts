import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import content from '../../src/content/2027/beer-gardens.json';
import buses from '../../src/content/2027/buses.json';
import traffic from '../../src/content/2027/road-traffic.json';
import sounds from '../../src/content/2027/sounds.json';
import type { BeerGardensContent } from '../../src/content/schemas/beer-gardens';
import { placeLevel } from '../../src/domain/audio/ambience';
import { gardenMiddle, gardenTables, planGarden, seatsOf } from '../../src/domain/people/beer-garden';
import { carriageways, isOnStreet } from '../../src/domain/people/street-rule';
import type { Way } from '../../src/domain/traffic/old-town-net';
import { createRandom } from '../../src/shared/random';

const { gardens } = content as BeerGardensContent;
const guestsAt = (level: string) =>
  gardens.map((garden) => planGarden(garden, level, createRandom(1)).filter(({ guests }) => guests.length));

test('about a third of the tables are taken on a PC, half of that on a phone (FR-128)', () => {
  for (const [i, garden] of gardens.entries()) {
    const share = (guestsAt('gut')[i]?.length ?? 0) / garden.tables.length;
    expect(share, garden.name).toBeGreaterThan(0.25);
    expect(share, garden.name).toBeLessThan(0.42);
    expect(guestsAt('niedrig')[i]?.length, garden.name).toBeLessThan(guestsAt('gut')[i]?.length ?? 0);
  }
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

test('the way along the house stays free, and no chair stands on a street', () => {
  const { buildings_roads: ways } = JSON.parse(readFileSync('public/data/2027/old-town.json', 'utf8')) as {
    buildings_roads: Way[];
  };
  const streets = carriageways(ways, traffic.oldTown as Parameters<typeof carriageways>[1], buses.lines);
  for (const garden of gardens) {
    for (const seat of gardenTables(garden).flatMap(seatsOf)) {
      const [x, z] = garden.at;
      const away = (seat.x - x) * Math.sin(garden.angle) + (seat.z - z) * Math.cos(garden.angle);
      expect(away, garden.name).toBeGreaterThan(1.5);
      expect(isOnStreet([seat.x, seat.z], streets), garden.name).toBe(false);
    }
  }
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
