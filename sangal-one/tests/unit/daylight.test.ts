import { expect, test } from 'vitest';
import { LEVELS } from '../../src/app/quality/levels';
import content from '../../src/content/2027/daylight.json';
import { daylight } from '../../src/content/schemas/daylight';

test('the clear light is for good and medium, the lowest level stays as it was', () => {
  const levels = [LEVELS.gut, LEVELS.mittel, LEVELS.niedrig];
  expect(levels.map(({ hasClearLight }) => hasClearLight)).toEqual([true, true, false]);
  const { plain, clear } = content.sets.summer;
  expect(plain.isFilmic).toBe(false);
  expect('mirrored' in plain).toBe(false);
  expect('mirrored' in clear).toBe(true);
});

test('a second set is only content, and an unknown name is reported', () => {
  const sets = { ...content.sets, winter: content.sets.summer };
  expect(daylight.safeParse({ active: 'winter', sets }).success).toBe(true);
  expect(daylight.safeParse({ active: 'autumn', sets }).success).toBe(false);
});
