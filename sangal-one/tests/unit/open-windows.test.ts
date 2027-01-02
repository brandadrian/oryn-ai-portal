import { beforeEach, describe, expect, test } from 'vitest';
import { isAnyWindowOpen, isReading } from '../../src/app/parts/open-windows';
import { parts } from '../../src/app/parts/parts';

const windows = { start: false, map: false };

describe('open windows', () => {
  beforeEach(() => {
    Object.assign(windows, { start: false, map: false });
    Object.assign(parts, {
      start: {
        get starting() {
          return windows.start;
        },
      },
      guide: { archive: { open: false } },
      info: { info: { open: false } },
      settings: { settings: { open: false } },
      menuHost: { isMapOpen: () => windows.map },
    });
  });

  test('nothing is open at first', () => {
    expect(isAnyWindowOpen()).toBe(false);
  });

  test('the large map counts as reading, the start screen and the settings do not', () => {
    windows.map = true;
    expect([isReading(), isAnyWindowOpen()]).toEqual([true, true]);
    windows.map = false;
    windows.start = true;
    expect([isReading(), isAnyWindowOpen()]).toEqual([false, true]);
    windows.start = false;
    Object.assign(parts, { settings: { settings: { open: true } } });
    expect([isReading(), isAnyWindowOpen()]).toEqual([false, true]);
  });

  test.each(['guide', 'info'] as const)('the window %s counts as reading', (name) => {
    Object.assign(parts, { [name]: { archive: { open: true }, info: { open: true } } });
    expect([isReading(), isAnyWindowOpen()]).toEqual([true, true]);
  });
});
