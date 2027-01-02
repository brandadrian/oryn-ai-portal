import { expect, test } from 'vitest';
import { createBusCards } from '../../src/world/vehicles/bus-cards';

function hashOf(values: ArrayLike<number>, seed: number): number {
  let hash = seed;
  for (const value of Array.from(values)) hash = Math.imul(hash ^ Math.round(value * 1e4), 16777619) >>> 0;
  return hash;
}

test('the signs of every kind of bus keep the places they had before the conversion', () => {
  let hash = 2166136261;
  let parts = 0;
  for (const kind of ['bus', 'gelenk', 'doppel', 'post'])
    for (const isHess of [false, true])
      for (const tails of [0, 1, 2])
        for (let part = 0; part <= tails; part++) {
          const geometry = createBusCards({ kind, hl: 6.3, tails: new Array<unknown>(tails) }, part, isHess);
          hash = hashOf(geometry.attributes.position?.array ?? [], hash);
          hash = hashOf(geometry.attributes.uv?.array ?? [], hash);
          parts++;
        }
  expect(parts).toBe(48);
  expect(hash).toBe(3144958573);
});
