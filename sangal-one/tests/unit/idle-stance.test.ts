import { describe, expect, it } from 'vitest';
import { easeCalm, idleStance } from '../../src/domain/people/idle-stance';

const MINUTE = Array.from({ length: 1200 }, (_, i) => i / 20);

describe('standing of the player (FR-125)', () => {
  it.each(['saba', 'ueli'] as const)('%s never jerks', (id) => {
    for (const seconds of MINUTE) {
      const [before, after] = [idleStance(id, seconds), idleStance(id, seconds + 0.05)];
      expect(Math.abs(after.turn - before.turn)).toBeLessThan(0.15);
      expect(Math.abs(after.shift - before.shift)).toBeLessThan(0.006);
      expect(Math.abs(after.breath - before.breath)).toBeLessThan(0.05);
    }
  });

  it('changes the leg and looks to both sides', () => {
    for (const id of ['saba', 'ueli'] as const) {
      const stances = MINUTE.map((seconds) => idleStance(id, seconds));
      for (const key of ['shift', 'turn'] as const) {
        expect(Math.max(...stances.map((stance) => stance[key]))).toBeGreaterThan(0.01);
        expect(Math.min(...stances.map((stance) => stance[key]))).toBeLessThan(-0.01);
      }
    }
  });

  it('lets Saba sway more and Ueli look around more', () => {
    const largest = (id: 'saba' | 'ueli', key: 'shift' | 'turn'): number =>
      Math.max(...MINUTE.map((seconds) => Math.abs(idleStance(id, seconds)[key])));
    expect(largest('saba', 'shift')).toBeGreaterThan(largest('ueli', 'shift'));
    expect(largest('ueli', 'turn')).toBeGreaterThan(largest('saba', 'turn'));
  });

  it('comes slowly and goes at once', () => {
    expect(easeCalm(0, true, 0.1)).toBeLessThan(0.2);
    expect(easeCalm(1, false, 0.2)).toBe(0);
  });
});
