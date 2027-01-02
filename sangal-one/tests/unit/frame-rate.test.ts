import { describe, expect, it } from 'vitest';
import { FRAME_LIMITS, FrameLimiter, FrameMeter, FrameRate } from '../../src/app/quality/frame-rate';
import { easeLook } from '../../src/app/transit/ease-look';

/** Pictures in ten seconds on a screen with this refresh rate */
function picturesPerSecond(screen: number, limit: (typeof FRAME_LIMITS)[number]): number {
  const limiter = new FrameLimiter();
  let pictures = 0;
  for (let i = 1; i <= screen * 10; i++) {
    const jitter = i % 2 ? 0.4 : -0.4;
    if (limiter.isDue((i * 1000) / screen + jitter, limit)) pictures++;
  }
  return pictures / 10;
}

function createStore(kept: Record<string, string> = {}) {
  const store = {
    getItem: (key: string) => kept[key] ?? null,
    setItem: (key: string, value: string) => {
      kept[key] = value;
    },
  };
  return () => store;
}

describe('frame rate', () => {
  it.each([50, 60, 75, 120, 144])('meets the limit on a %i Hz screen', (screen) => {
    for (const limit of FRAME_LIMITS) {
      const wanted = Math.min(screen, limit);
      expect(Math.abs(picturesPerSecond(screen, limit) - wanted)).toBeLessThanOrEqual(1);
    }
  });

  it('shows every refresh of a screen that is a little faster than 60 Hz', () => {
    expect(picturesPerSecond(61, 60)).toBe(61);
  });

  it('does not catch up after a break', () => {
    const limiter = new FrameLimiter();
    expect(limiter.isDue(0, 30)).toBe(true);
    expect(limiter.isDue(5000, 30)).toBe(true);
    expect(limiter.isDue(5016, 30)).toBe(false);
  });

  it('measures the pictures per second', () => {
    const meter = new FrameMeter();
    let rate: number | null = null;
    for (let now = 0; now <= 500; now += 20) rate = meter.count(now);
    expect(rate).toBe(50);
  });

  it('starts with 60, also after a former choice without a limit, and keeps the choice', () => {
    const store = createStore();
    const first = new FrameRate(store);
    expect([first.limit, first.isShown]).toEqual([60, false]);
    first.setLimit(50);
    first.setShown(true);
    const second = new FrameRate(store);
    expect([second.limit, second.isShown]).toEqual([50, true]);
    for (const former of ['0', '7'])
      expect(new FrameRate(createStore({ bilderProSekunde: former })).limit).toBe(60);
  });

  it('works without storage', () => {
    const rate = new FrameRate(() => {
      throw new Error('private window');
    });
    rate.setLimit(40);
    expect(rate.limit).toBe(40);
  });

  it('swings the view back equally fast', () => {
    const afterOneSecond = (frames: number) => {
      let look = 1;
      for (let i = 0; i < frames; i++) look = easeLook(look, 1 / frames);
      return look;
    };
    expect(afterOneSecond(30)).toBeCloseTo(afterOneSecond(144));
  });
});
