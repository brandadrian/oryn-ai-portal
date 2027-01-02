import { expect, test } from 'vitest';
import gardens from '../../src/content/2027/beer-gardens.json';
import grabenhalle from '../../src/content/2027/grabenhalle.json';
import mustard from '../../src/content/2027/mustard.json';
import people from '../../src/content/2027/people.json';
import traffic from '../../src/content/2027/road-traffic.json';
import musicians from '../../src/content/2027/street-musicians.json';
import streetPeople from '../../src/content/2027/street-people.json';
import { gardenTables, seatsOf } from '../../src/domain/people/beer-garden';
import { crowdOf, numberAt, passingBy, planCrowd } from '../../src/domain/people/place-crowd';
import { standingSpots } from '../../src/domain/people/standing-groups';
import { createStreetFinder, keepsOffStreets, type Line } from '../../src/domain/people/street-rule';
import { WalkNet } from '../../src/domain/people/walk-net';
import { findWalk, type CrowdWorld } from '../../src/domain/traffic/passers-by';
import { WalkField } from '../../src/domain/visits/walk-field';
import { createRandom } from '../../src/shared/random';
import { hasSidewalk, innerStreets, isPainted, outerStreets, readTiles, roadLines } from './city-streets';

const tiles = readTiles();
/** Every street with cars, every bus line and every track of the city */
const streets = [...innerStreets(), ...outerStreets(tiles)];
const isOnLine = createStreetFinder(streets);
const isStreet = (x: number, z: number): boolean => isOnLine(x, z) || isPainted(x, z);
/** Everybody of a group walks a little beside the line (see passers.ts) */
const BESIDE = [-1.9, 0, 1.9];

/** Every line is looked at in small steps against every street, which takes a while */
const SLOW_MS = 120_000;
const TRIES_PER_TILE = 120;

const spread = (line: Line): Line[] =>
  BESIDE.flatMap((dx) =>
    BESIDE.map((dz) => ({
      fromX: line.fromX + dx,
      fromZ: line.fromZ + dz,
      toX: line.toX + dx,
      toZ: line.toZ + dz,
    })),
  );

test('the whole city is known', () => {
  expect(tiles.length).toBeGreaterThan(1000);
  expect(streets.length).toBeGreaterThan(10_000);
  // The middle of the street beside the market, where people once walked between the rails
  expect(isStreet(-190, -165)).toBe(true);
  // At the kerb in front of the Grabenhalle, beside the lanes, and on the pavement behind it
  expect(isStreet(-211, -297.5)).toBe(true);
  expect(isStreet(-214, -299)).toBe(false);
});

test('the walk of an older version on the carriageway beside the market is found', () => {
  expect(keepsOffStreets({ fromX: -205, fromZ: -165, toX: -168, toZ: -164 }, streets)).toBe(false);
});

test('a way along a street breaks the rule, a short way across does not', () => {
  const street = [{ from: [0, 0] as const, to: [50, 0] as const, half: 4 }];
  expect(keepsOffStreets({ fromX: 5, fromZ: 1, toX: 40, toZ: 1 }, street)).toBe(false);
  expect(keepsOffStreets({ fromX: 20, fromZ: -10, toX: 20, toZ: 10 }, street)).toBe(true);
  expect(keepsOffStreets({ fromX: 20, fromZ: -10, toX: 20, toZ: 0 }, street)).toBe(false);
  // Along the edge for some metres is not crossing either
  expect(keepsOffStreets({ fromX: 5, fromZ: 7, toX: 45, toZ: -7 }, street)).toBe(false);
});

test(
  'no fixed walk of the passers-by runs along a street or ends on one (FR-111)',
  () => {
    const walks = [...people.passerGroups, people.slowPasser];
    const wrong = walks.filter(
      (walk) => !spread(walk).every((line) => keepsOffStreets(line, streets, isPainted)),
    );
    expect(wrong).toEqual([]);
  },
  SLOW_MS,
);

test(
  'the people of the busy places stay off the streets and reach their number (FR-111)',
  () => {
    const ground = {
      isFree: (x: number, z: number) => !isStreet(x, z),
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
      expect(spots.filter(({ x, z }) => isStreet(x, z))).toEqual([]);
    }
  },
  SLOW_MS,
);

test('nobody who stands or sits at a fixed place is on a street (FR-111)', () => {
  const spots = [
    ...streetPeople.pipo.places,
    ...musicians,
    ...mustard.stands,
    ...standingSpots(grabenhalle.visitors as unknown as Parameters<typeof standingSpots>[0]),
    ...(gardens.gardens as unknown as Parameters<typeof gardenTables>[0][])
      .flatMap(gardenTables)
      .flatMap(seatsOf),
  ];
  expect(spots.length).toBeGreaterThan(50);
  expect(spots.filter(({ x, z }) => isStreet(x, z))).toEqual([]);
});

test(
  'who follows the player out of the old town never walks along a street, wherever that is (FR-111)',
  () => {
    const random = createRandom(7);
    const paths = new Set(traffic.districts.paths);
    const [west, east, north, south] = traffic.oldTown.edge as [number, number, number, number];
    const byPlace = new Map(tiles.map((tile) => [tile.key, tile]));
    let found = 0;
    for (const tile of tiles.filter(({ roads }) => roads.length)) {
      const around = [-1, 0, 1].flatMap((i) =>
        [-1, 0, 1].flatMap((j) => byPlace.get(`${tile.i + i},${tile.j + j}`) ?? []),
      );
      const world: CrowdWorld = {
        player: { x: tile.cx, z: tile.cz },
        random,
        time: () => 0,
        isSeen: () => false,
        isInOldTown: (x, z) => x > west && x < east && z > north && z < south,
        gapAt: () => 3,
        tilesNear: () => around,
        linesOf: roadLines,
        hasSidewalk,
        isPath: (kind) => paths.has(kind),
        isStreet,
        crowd: 1,
      };
      const here = outerStreets(around);
      for (let i = 0; i < TRIES_PER_TILE; i++) {
        const walk = findWalk(world);
        if (!walk) continue;
        found++;
        const line = { fromX: walk.X, fromZ: walk.Z, toX: walk.U, toZ: walk.V };
        expect(keepsOffStreets(line, here), JSON.stringify(line)).toBe(true);
      }
    }
    expect(found).toBeGreaterThan(1000);
  },
  SLOW_MS,
);

test('who comes to the player crosses a street by the shortest way and does not walk on it', () => {
  // A street of 8 m from west to east, the player to the south and somebody to the north far to the west
  const isHere = (_x: number, z: number) => Math.abs(z) < 4;
  const [player, other] = [
    { x: 0, z: 8 },
    { x: -20, z: -8 },
  ];
  const field = new WalkField(player, () => true, isHere);
  const net = new WalkNet(player, {
    clearanceAt: () => 3,
    vehicles: () => [],
    distanceToVehicle: () => 99,
    isStreet: isHere,
  });
  for (const way of [field.pathFrom(other), net.trailFrom(net.cellAt(other))]) {
    const onStreet = way.filter(({ x, z }) => isHere(x, z));
    expect(way.length).toBeGreaterThan(40);
    // Half a metre from one to the next, so this is straight across
    expect(onStreet.length).toBeLessThanOrEqual(16);
  }
});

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
