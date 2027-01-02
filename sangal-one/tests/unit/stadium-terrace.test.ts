import { expect, test } from 'vitest';
import { LevelMap } from '../../src/domain/levels/level-map';
import { createPlan, toWorld, type Spot } from '../../src/world/places/stadium/plan';
import { addTerraceLevels } from '../../src/world/places/stadium/terrace';
import {
  distanceBehindEdge,
  levelledHeight,
  STREET_Y,
  TERRACE_EDGE,
  TERRACE_Y,
} from '../../src/world/places/stadium/terrace-plan';

const MIDDLE: Spot = [3.1, 78.9];
const HILL_Y = -12;

test('distance is positive behind the edge and negative before it', () => {
  expect(distanceBehindEdge([3.1, 68.9])).toBeCloseTo(10, 0);
  expect(distanceBehindEdge([3.1, 88.9])).toBeCloseTo(-10, 0);
});

test('ground beyond the ends of the edge stays', () => {
  expect(distanceBehindEdge([130, 40])).toBeNull();
  expect(levelledHeight([130, 40], HILL_Y)).toBe(HILL_Y);
});

test('the slope before the shops becomes the level of the street', () => {
  expect(levelledHeight([3.1, 82], HILL_Y)).toBe(STREET_Y);
  expect(levelledHeight([3.1, 74], HILL_Y)).toBe(STREET_Y);
});

test('a person on the terrace stands on the deck and one before the shops on the street', () => {
  const levels = new LevelMap();
  addTerraceLevels(levels, createPlan());
  const [x, z] = toWorld(MIDDLE[0], MIDDLE[1] - 2);
  expect(levels.findSurface({ x, z }, TERRACE_Y, STREET_Y).height).toBeCloseTo(TERRACE_Y);
  expect(levels.findSurface({ x, z }, STREET_Y, STREET_Y).height).toBe(STREET_Y);
});

test('the deck has no gap along the edge', () => {
  const levels = new LevelMap();
  addTerraceLevels(levels, createPlan());
  for (const [i, to] of TERRACE_EDGE.slice(2).entries()) {
    const from = TERRACE_EDGE[i + 1] ?? to;
    for (let share = 0.05; share < 1; share += 0.1) {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const along = from[0] + (to[0] - from[0]) * share + (to[1] - from[1]) / length;
      const across = from[1] + (to[1] - from[1]) * share - (to[0] - from[0]) / length;
      const [x, z] = toWorld(along, across);
      expect(levels.findSurface({ x, z }, TERRACE_Y, STREET_Y).height).toBeCloseTo(TERRACE_Y);
    }
  }
});
