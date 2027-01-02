import { describe, expect, test } from 'vitest';
import type { Bystander, VehicleBody } from '../../src/domain/people/bystander';
import { clearPeople, type Standing } from '../../src/domain/people/clear-people';
import { pickDialectLine } from '../../src/domain/people/dialect';
import { evade, type EvadeWorld } from '../../src/domain/people/evade';
import { honk } from '../../src/domain/people/honk';
import { passerLook, passerWalk } from '../../src/domain/people/passer-look';
import { isInsideOutline } from '../../src/domain/people/player-rules';
import { pathPosition, turnAround, type PathWalker } from '../../src/domain/people/walk-path';
import { createRandom } from '../../src/shared/random';
import people from '../../src/content/2027/people.json';
import { schemas } from '../../src/content/schemas';

// A bus that drives along the x axis (angle pi/2 makes sin 1 and cos 0: "ahead" is the x axis).
const bus = (over: Partial<VehicleBody> = {}): VehicleBody => ({
  x: 0,
  z: 0,
  a: Math.PI / 2,
  v: 8,
  type: { hl: 6, hw: 1.3 },
  ...over,
});
const distanceToVehicle = (vehicle: VehicleBody, x: number, z: number) => {
  const dx = x - vehicle.x;
  const dz = z - vehicle.z;
  const ahead = Math.abs(dx * Math.sin(vehicle.a) - dz * Math.cos(vehicle.a)) - vehicle.type.hl;
  const across = Math.abs(dx * Math.cos(vehicle.a) + dz * Math.sin(vehicle.a)) - vehicle.type.hw;
  return ahead > 0 && across > 0 ? Math.hypot(ahead, across) : Math.max(ahead, across);
};
const worldWith = (vehicles: VehicleBody[], spoken: Bystander[] = []): EvadeWorld => ({
  vehicles,
  clearanceAt: () => 5,
  distanceToVehicle,
  random: () => 0.99,
  speak: (person) => spoken.push(person),
});

describe('evade', () => {
  test('somebody beside the road stays where they are', () => {
    const person: Bystander = {};
    evade(person, { x: 3, z: 40 }, { x: 1, z: 0 }, 0.05, worldWith([bus()]));
    expect(person.ox).toBe(0);
    expect(person.oz).toBe(0);
    expect(person.waits).toBe(false);
  });

  test('somebody in the way of a moving bus is pushed aside and gets a fright', () => {
    const person: Bystander = {};
    const world = worldWith([bus()]);
    evade(person, { x: 5, z: 0.2 }, { x: 0, z: 1 }, 0.1, world);
    expect(Math.abs(person.oz ?? 0)).toBeGreaterThan(0.2);
    expect(person.vy).toBeGreaterThan(0);
    expect(person.scare).toBe(1);
  });

  test('a scared person sometimes shouts', () => {
    const spoken: Bystander[] = [];
    const person: Bystander = {};
    const world = { ...worldWith([bus()], spoken), random: () => 0.01 };
    evade(person, { x: 5, z: 0.2 }, { x: 0, z: 1 }, 0.1, world);
    expect(spoken).toEqual([person]);
  });

  test('somebody who waits for more than five seconds turns round', () => {
    const person: Bystander = {};
    const world = worldWith([bus({ v: 0 })]);
    // walking across the road in front of a standing bus: the bus is at the side, the walker wants to go through
    for (let step = 0; step < 60; step++) evade(person, { x: 0, z: -1.5 }, { x: 0, z: 1 }, 0.1, world);
    expect(person.waits).toBe(true);
    expect(person.turn).toBe(true);
  });

  test('without a vehicle the detour shrinks again', () => {
    const person: Bystander = {
      ox: 1,
      oz: 1,
      lag: 0,
      still: 0,
      scare: 0,
      hop: 0,
      vy: 0,
      face: 0,
      waits: false,
    };
    evade(person, { x: 0, z: 0 }, { x: 0, z: 1 }, 0.1, worldWith([]));
    expect(Math.hypot(person.ox ?? 0, person.oz ?? 0)).toBeLessThan(Math.SQRT2);
  });

  test('a person inside a vehicle is marked', () => {
    const person: Bystander = {};
    evade(person, { x: 0, z: 0 }, { x: 0, z: 1 }, 0.1, worldWith([bus({ v: 0 })]));
    expect(person.inside).toBe(true);
  });
});

describe('clearPeople and honk', () => {
  const standing = (x: number, z: number): Standing => ({ group: { visible: true, position: { x, z } } });
  const world = { clearanceAt: () => 5, distanceToVehicle, vehicles: [] as VehicleBody[] };

  test('nobody in the way: the vehicle may go', () => {
    expect(clearPeople(bus(), { x: 0, z: 0, angle: Math.PI / 2 }, [standing(50, 50)], world)).toBe(true);
  });

  test('somebody in the way steps aside if there is room', () => {
    const person = standing(2, 0.5);
    expect(clearPeople(bus(), { x: 0, z: 0, angle: Math.PI / 2 }, [person], world)).toBe(true);
    expect(Math.abs(person.group.position.z)).toBeGreaterThan(1.3);
  });

  test('somebody who cannot step aside stops the vehicle', () => {
    const person = standing(2, 0.5);
    const walled = { ...world, clearanceAt: () => 0 };
    expect(clearPeople(bus(), { x: 0, z: 0, angle: Math.PI / 2 }, [person], walled)).toBe(false);
  });

  test('a horn scares those in front and the nearest one shouts', () => {
    const near = { ...standing(8, 1), ox: 0 };
    const far = { ...standing(20, 1), ox: 0 };
    const behind = { ...standing(-30, 0), ox: 0 };
    const talker = honk(bus(), [far, near, behind], () => 0);
    expect(talker).toBe(near);
    expect(near.scare).toBe(1.5);
    expect(far.scare).toBe(1.5);
    expect((behind as Bystander).scare).toBeUndefined();
  });

  test('people who never reacted before ignore the horn', () => {
    expect(honk(bus(), [standing(8, 1)], () => 0)).toBeNull();
  });
});

describe('walking paths', () => {
  const walker: PathWalker = { X: 0, Z: 0, U: 10, V: 0, L: 10, offset: 0, speed: 1 };

  test('walks to the end in L / speed seconds and back again', () => {
    expect(pathPosition(walker, 5000).x).toBeCloseTo(5);
    expect(pathPosition(walker, 10_000).x).toBeCloseTo(10);
    expect(pathPosition(walker, 15_000).x).toBeCloseTo(5);
    expect(pathPosition(walker, 15_000).phase).toBeGreaterThan(1);
    expect(pathPosition(walker, 20_000).x).toBeCloseTo(0);
  });

  test('the offset starts the walk in another place', () => {
    expect(pathPosition({ ...walker, offset: 0.25 }, 0).x).toBeCloseTo(5);
  });

  test('waiting time delays the walk', () => {
    expect(pathPosition({ ...walker, lag: 2000 }, 5000).x).toBeCloseTo(3);
  });

  test('turning round makes the person walk back the same way', () => {
    const turning = { ...walker, lag: 0, turn: true };
    const before = pathPosition(turning, 3000).x;
    turnAround(turning, 3000);
    expect(turning.turn).toBe(false);
    expect(pathPosition(turning, 3000).x).toBeCloseTo(before);
    expect(pathPosition(turning, 3000).phase).toBeGreaterThan(1);
  });
});

describe('dialect', () => {
  const lines = {
    general: ['general'],
    local: [{ x: 0, z: 0, radius: 100, lines: ['local'] }],
  };

  test('near a place its own lines are used most of the time', () => {
    expect(pickDialectLine({ x: 1, z: 1 }, lines, () => 0.1)).toBe('local');
    expect(pickDialectLine({ x: 1, z: 1 }, lines, () => 0.7)).toBe('general');
  });

  test('far from every place only the general lines are used, with one random number', () => {
    let draws = 0;
    const counting = () => ++draws * 0;
    expect(pickDialectLine({ x: 500, z: 0 }, lines, counting)).toBe('general');
    expect(draws).toBe(1);
  });
});

describe('looks of passers-by', () => {
  test('the number decides clothes and style, and three random numbers are drawn', () => {
    let draws = 0;
    const random = () => (++draws % 10) / 10;
    const look = passerLook(7, random);
    expect(draws).toBe(3);
    expect(look.style).toBe(3);
    expect(look.hasBackpack).toBe(true);
    expect(look.hasShorts).toBe(false);
    expect(look.hasGlasses).toBe(true);
  });

  test('size and speed are in range', () => {
    const random = createRandom(5);
    for (let i = 0; i < 50; i++) {
      const walk = passerWalk(random);
      expect(walk.scale).toBeGreaterThanOrEqual(0.92);
      expect(walk.scale).toBeLessThan(1.07);
      expect(walk.speed).toBeGreaterThanOrEqual(0.85);
      expect(walk.speed).toBeLessThan(1.37);
    }
  });
});

describe('outlines and content', () => {
  test('a point is inside a square and not outside', () => {
    const square = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ] as const;
    expect(isInsideOutline(5, 5, square)).toBe(true);
    expect(isInsideOutline(15, 5, square)).toBe(false);
  });

  test('the content of the year fits its schema and has the ten stops of the tour', () => {
    expect(schemas.people.safeParse(people).success).toBe(true);
    expect(people.tourStops).toHaveLength(10);
    expect(people.passerGroups.reduce((sum, group) => sum + group.count, 0)).toBe(101);
  });
});
