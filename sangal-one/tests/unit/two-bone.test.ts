import { describe, expect, it } from 'vitest';
import { reachWithLimb } from '../../src/shared/two-bone';

const BONES = [0.42, 0.43] as const;

/** Where the end of the limb is, measured from its top. */
function endOf({ upper, lower }: { upper: number; lower: number }) {
  const total = upper + lower;
  return {
    forward: -Math.sin(upper) * BONES[0] - Math.sin(total) * BONES[1],
    up: -Math.cos(upper) * BONES[0] - Math.cos(total) * BONES[1],
  };
}

describe('reachWithLimb', () => {
  it.each([
    [0.2, -0.6, 1],
    [-0.1, -0.5, 1],
    [0.3, -0.3, -1],
    [0, -0.84, 1],
  ] as const)('reaches %f forwards and %f up', (forward, up, bend) => {
    const end = endOf(reachWithLimb(forward, up, BONES, bend));
    expect(end.forward).toBeCloseTo(forward, 2);
    expect(end.up).toBeCloseTo(up, 2);
  });

  it('bends knees forwards and elbows backwards', () => {
    expect(reachWithLimb(0, -0.6, BONES, 1).upper).toBeLessThan(0);
    expect(reachWithLimb(0, -0.6, BONES, -1).upper).toBeGreaterThan(0);
  });

  it('stretches towards a target that is too far away', () => {
    expect(reachWithLimb(0, -5, BONES, 1).lower).toBeLessThan(0.1);
  });
});
