import { describe, expect, it } from 'vitest';
import { FunicularLine, rideMoment } from '../../src/domain/transit/funicular';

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

const CALL = { seconds: 12, doorSeconds: 1.5, rampSeconds: 3 };

describe('car of the funicular', () => {
  const line = () => new FunicularLine({ ride: TIMES, call: CALL });

  it('rides up and back down', () => {
    const car = line();
    expect(car.ride()).toBe(true);
    expect(car.update(22.5).height).toBeCloseTo(0.5);
    expect(car.update(22.5)).toEqual({ doors: 1, height: 1, arrived: { to: 'top', isRide: true } });
    expect(car.isWaitingAt('top')).toBe(true);
    car.ride();
    car.update(2.5);
    expect(car.update(0).height).toBe(1);
    expect(car.update(42.5)).toEqual({ doors: 1, height: 0, arrived: { to: 'valley', isRide: true } });
  });

  it('comes within 15 seconds when it is called from the other station', () => {
    const car = line();
    expect(car.call('valley')).toBe(false);
    expect(car.call('top')).toBe(true);
    expect(car.call('top')).toBe(false);
    expect(car.ride()).toBe(false);
    expect(car.secondsLeft).toBeLessThanOrEqual(15);
    car.update(5.5);
    expect(car.secondsLeft).toBe(7);
    expect(car.update(6.5).arrived).toEqual({ to: 'top', isRide: false });
    expect(car.secondsLeft).toBe(0);
  });

  it('stands where it started after a cancelled ride', () => {
    const car = line();
    car.ride();
    car.update(20);
    car.cancel();
    expect(car.isWaitingAt('valley')).toBe(true);
    expect(car.update(1)).toEqual({ doors: 1, height: 0, arrived: null });
  });
});
