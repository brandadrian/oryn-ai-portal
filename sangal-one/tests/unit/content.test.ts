import { expect, test } from 'vitest';
import { findContentMistakes } from '../../tools/content-check';
import { schemas } from '../../src/content/schemas';

test('all content files fit their schema', () => {
  expect(findContentMistakes()).toEqual([]);
});

test('an unknown value is reported', () => {
  const broken = { type: 'tube', color: 'red' };
  expect(schemas.scooters.safeParse(broken).success).toBe(false);
});
