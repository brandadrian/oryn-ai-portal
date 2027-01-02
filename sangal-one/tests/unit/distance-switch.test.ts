import { Object3D, Sphere, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createRandomFor } from '../../src/shared/random';
import { createCrown, thinCrown } from '../../src/world/city/tree-crown';
import { DistanceSwitch } from '../../src/world/rendering/distance-switch';

describe('simple forms far away', () => {
  it('always shows exactly one of two forms', () => {
    const byDistance = new DistanceSwitch();
    const [near, far] = [new Object3D(), new Object3D()];
    const bounds = new Sphere(new Vector3(0, 50, 0), 10);
    byDistance.add(near, bounds, { to: 100 });
    byDistance.add(far, bounds, { from: 100 });
    for (const [x, isNear] of [
      [0, true],
      [109, true],
      [110, false],
      [500, false],
    ] as const) {
      // prettier-ignore
      byDistance.update({ x, z: 0 });
      expect([near.visible, far.visible]).toEqual([isNear, !isNear]);
    }
  });

  it('keeps the size of a crown with a third of the leaves', () => {
    const crown = createCrown(createRandomFor(1));
    const thin = thinCrown(crown);
    const count = (shape: typeof crown) => shape.getAttribute('position').count;
    expect(count(thin)).toBeLessThan(count(crown) / 2.8);
    for (const shape of [crown, thin]) shape.computeBoundingSphere();
    const share = (thin.boundingSphere?.radius ?? 0) / (crown.boundingSphere?.radius ?? 1);
    expect(share).toBeGreaterThan(0.85);
    expect(share).toBeLessThan(1.3);
  });
});
