import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import buses from '../../src/content/2027/buses.json';
import people from '../../src/content/2027/people.json';
import traffic from '../../src/content/2027/road-traffic.json';
import { crowdOf, numberAt, passingBy, planCrowd } from '../../src/domain/people/place-crowd';
import { carriageways, isOnStreet, keepsOffStreets, type Line } from '../../src/domain/people/street-rule';
import type { Way } from '../../src/domain/traffic/old-town-net';
import { createRandom } from '../../src/shared/random';

const { buildings_roads: ways } = JSON.parse(readFileSync('public/data/2027/old-town.json', 'utf8')) as {
  buildings_roads: Way[];
};
const allStreets = carriageways(ways, traffic.oldTown as Parameters<typeof carriageways>[1], buses.lines);
/** The old town and what is around it, where the fixed walks and places of the test lie */
const streets = allStreets.filter(
  ({ from }) => from[0] > -900 && from[0] < 700 && from[1] > -1000 && from[1] < 600,
);
/** Everybody of a group walks a little beside the line (see passers.ts) */
const BESIDE = [-1.9, 0, 1.9];

/** Every line is looked at in small steps against every street, which takes a while */
const SLOW_MS = 120_000;

const spread = (line: Line): Line[] =>
  BESIDE.flatMap((dx) =>
    BESIDE.map((dz) => ({
      fromX: line.fromX + dx,
      fromZ: line.fromZ + dz,
      toX: line.toX + dx,
      toZ: line.toZ + dz,
    })),
  );

test('a way along a street breaks the rule, a short way across does not', () => {
  const street = [{ from: [0, 0] as const, to: [50, 0] as const, half: 4 }];
  expect(keepsOffStreets({ fromX: 5, fromZ: 1, toX: 40, toZ: 1 }, street)).toBe(false);
  expect(keepsOffStreets({ fromX: 20, fromZ: -10, toX: 20, toZ: 10 }, street)).toBe(true);
  expect(keepsOffStreets({ fromX: 20, fromZ: -10, toX: 20, toZ: 0 }, street)).toBe(false);
});

test(
  'no fixed walk of the passers-by runs along a street or ends on one (FR-111)',
  () => {
    const walks = [...people.passerGroups, people.slowPasser];
    const wrong = walks.filter((walk) => !spread(walk).every((line) => keepsOffStreets(line, streets)));
    expect(wrong).toEqual([]);
  },
  SLOW_MS,
);

test(
  'the people of the busy places stay off the streets and reach their number (FR-111)',
  () => {
    const ground = {
      isFree: (x: number, z: number) => !isOnStreet([x, z], streets),
      // The houses are not known here
      isBuilt: () => true,
    };
    for (const place of people.places) {
      const count = crowdOf(place, numberAt(place, 'gut'), passingBy(people.passerGroups, place));
      const plan = planCrowd(place, count, ground, createRandom(1));
      expect(plan.walks.length, place.name).toBe(count.walking);
      expect(plan.standing.length, place.name).toBe(count.standing);
      expect(plan.sitting.length, place.name).toBe(count.sitting);
      expect(plan.looking.length, place.name).toBe(count.looking);
      const spots = [...plan.standing, ...plan.looking, ...plan.benches];
      expect(spots.filter(({ x, z }) => isOnStreet([x, z], streets))).toEqual([]);
    }
  },
  SLOW_MS,
);

test('a phone shows fewer people, the middle level lies between', () => {
  const place = { pc: 26, phone: 12 };
  expect(['gut', 'mittel', 'niedrig'].map((level) => numberAt(place, level))).toEqual([26, 19, 12]);
});

test('who looks into a shop window stands close to the house and looks straight at it', () => {
  const ground = { isFree: (x: number) => x < 0, isBuilt: (x: number) => x >= 0 };
  const place = { x: -2, z: 0, radius: 10, standing: 0, sitting: 0, looking: 1 };
  const { looking } = planCrowd(place, crowdOf(place, 3, 0), ground, createRandom(2));
  expect(looking).toHaveLength(3);
  for (const { x, angle } of looking) {
    expect(x).toBeGreaterThan(-1.5);
    expect(Math.sin(angle)).toBeGreaterThan(0.8);
  }
});
