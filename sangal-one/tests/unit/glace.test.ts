import { describe, expect, it } from 'vitest';
import { EATING_SECONDS, Glace } from '../../src/domain/people/glace';

const dry = { isDriving: false, isInWater: false };
const atCounter = { ...dry, distanceToCounter: 1 };

describe('Glace from the Milchhüsli', () => {
  it('is offered at the counter only', () => {
    const glace = new Glace();
    expect(glace.canOrder(atCounter)).toBe(true);
    expect(glace.canOrder({ ...atCounter, distanceToCounter: 3 })).toBe(false);
    expect(glace.canOrder({ ...atCounter, isDriving: true })).toBe(false);
  });

  it('is eaten within 30 seconds, then a new one can be fetched', () => {
    const glace = new Glace();
    glace.take();
    expect(glace.canOrder(atCounter)).toBe(false);
    glace.update(EATING_SECONDS - 1, dry);
    expect(glace.secondsLeft).toBeGreaterThan(0);
    glace.update(1, dry);
    expect(glace.canOrder(atCounter)).toBe(true);
    expect(EATING_SECONDS).toBeLessThanOrEqual(30);
  });

  it.each([{ isDriving: true }, { isInWater: true }])('ends at once with %o', (change) => {
    const glace = new Glace();
    glace.take();
    glace.update(0.1, { ...dry, ...change });
    expect(glace.secondsLeft).toBe(0);
  });
});

it('does not begin to eat when the clock jumps back', () => {
  const glace = new Glace();
  glace.update(-2, { isDriving: false, isInWater: false });
  expect(glace.secondsLeft).toBe(0);
});
