import { describe, expect, it } from 'vitest';
import { createDucks, moveDuck, type Pond } from '../../src/domain/nature/ducks';
import { createRandomFor } from '../../src/shared/random';

const pond: Pond = { x: 0, z: 0, radius: 12, isWater: (x, z) => Math.hypot(x, z) < 14 };
const farAway = { x: 100, z: 100 };

describe('ducks', () => {
  it('stay on the water', () => {
    const random = createRandomFor(1);
    const ducks = createDucks(6, pond, random);
    for (let step = 0; step < 3000; step++)
      for (const duck of ducks) moveDuck(duck, pond, farAway, 0.1, random);
    for (const duck of ducks) expect(pond.isWater(duck.x, duck.z)).toBe(true);
  });

  it('swim away from the player', () => {
    const duck = { x: 2, z: 0, heading: 0, diving: 0 };
    moveDuck(duck, pond, { x: 0, z: 0 }, 1, createRandomFor(1));
    expect(duck.x).toBeGreaterThan(2);
  });
});
