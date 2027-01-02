import { describe, expect, it } from 'vitest';
import { CITY_SEED, createRandom, pickFrom } from '../../src/shared/random';

const take = (count: number, seed: number) => Array.from({ length: count }, createRandom(seed));

describe('createRandom', () => {
  // The look of every painted surface depends on this sequence
  it('starts the city with the known numbers', () => {
    const numbers = take(3, CITY_SEED).map((value) => Math.round(value * 2147483647));
    expect(numbers).toEqual([1647086, 1912770638, 105917276]);
  });

  it('gives the same sequence for the same seed and another one for another seed', () => {
    expect(take(50, 7)).toEqual(take(50, 7));
    expect(take(50, 7)).not.toEqual(take(50, 8));
  });

  it('stays from 0 to below 1 and spreads evenly', () => {
    const numbers = take(10_000, CITY_SEED);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numbers)).toBeLessThan(1);
    expect(numbers.reduce((sum, value) => sum + value, 0) / numbers.length).toBeCloseTo(0.5, 1);
  });
});

describe('pickFrom', () => {
  it.each([
    [0, 'a'],
    [0.34, 'b'],
    [0.999, 'c'],
  ])('takes the item at the share %f', (share, expected) => {
    expect(pickFrom(['a', 'b', 'c'], () => share)).toBe(expected);
  });
});
