import { expect, test } from 'vitest';
import { gainOf, nearness, placeVoice } from '../../src/domain/audio/loudness';

const LOOKING_NORTH = { x: 100, z: 50, heading: 0 };

test('the usual slider position 70 leaves the sound as it is, 0 is silent', () => {
  expect(gainOf(70)).toBe(1);
  expect(gainOf(0)).toBe(0);
  expect(gainOf(100)).toBeCloseTo(1.769, 3);
});

test.each([
  { distance: 0, range: 30, expected: 1 },
  { distance: 15, range: 30, expected: 0.25 },
  { distance: 30, range: 30, expected: 0 },
  { distance: 500, range: 30, expected: 0 },
  { distance: 10, range: 30, expected: 0.4444444444444444 },
  { distance: 15, range: 10, expected: 0 },
  { distance: 45, range: 30, expected: 0 },
  { distance: 7.5, range: 30, expected: 0.5625 },
  { distance: 20, range: 40, expected: 0.25 },
  { distance: 5, range: 10, expected: 0.25 },
  { distance: 15, range: 20, expected: 0.0625 },
])('nearness at $distance m of $range m is $expected', ({ distance, range, expected }) => {
  expect(nearness(distance, range)).toBeCloseTo(expected, 6);
});

test('a voice in the east is heard on the right when the player looks north', () => {
  const { gain, pan } = placeVoice({ x: 110, z: 50 }, LOOKING_NORTH, 20);
  expect(pan).toBeCloseTo(0.6, 6);
  expect(gain).toBeCloseTo(1.15 * 0.25, 6);
});

test('after turning round the same voice is on the left', () => {
  const { pan } = placeVoice({ x: 110, z: 50 }, { ...LOOKING_NORTH, heading: Math.PI }, 20);
  expect(pan).toBeCloseTo(-0.6, 6);
});

test('a voice in the south is on the right when the player looks east', () => {
  const { pan } = placeVoice({ x: 100, z: 60 }, { ...LOOKING_NORTH, heading: Math.PI / 2 }, 20);
  expect(pan).toBeCloseTo(0.6, 6);
});

test('a voice right next to the player comes from the middle', () => {
  expect(placeVoice({ x: 100.4, z: 50 }, LOOKING_NORTH, 20).pan).toBe(0);
  expect(placeVoice({ x: 102, z: 50 }, LOOKING_NORTH, 20).pan).toBeCloseTo(0.3, 6);
});
