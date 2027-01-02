import { describe, expect, it } from 'vitest';
import { rideMoment } from '../../src/domain/transit/funicular';

const TIMES = { seconds: 45, doorSeconds: 2.5, rampSeconds: 5 };

describe('ride of the funicular', () => {
  it('starts with open doors and closes them before it moves', () => {
    expect(rideMoment(TIMES, 0)).toEqual({ doors: 1, progress: 0, isOver: false });
    expect(rideMoment(TIMES, 2.5)).toEqual({ doors: 0, progress: 0, isOver: false });
  });

  it('arrives after 45 seconds with open doors', () => {
    expect(rideMoment(TIMES, 45)).toEqual({ doors: 1, progress: 1, isOver: true });
    expect(rideMoment(TIMES, 42.5)).toMatchObject({ doors: 0, progress: 1 });
  });

  it('is half way in the middle and never goes back or jumps', () => {
    expect(rideMoment(TIMES, 22.5).progress).toBeCloseTo(0.5);
    let before = 0;
    for (let elapsed = 0; elapsed <= 45; elapsed += 0.1) {
      const { progress } = rideMoment(TIMES, elapsed);
      expect(progress - before).toBeGreaterThanOrEqual(0);
      expect(progress - before).toBeLessThan(0.004);
      before = progress;
    }
  });
});
