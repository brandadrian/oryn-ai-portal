import { describe, expect, it } from 'vitest';
import grabenhalle from '../../src/content/2027/grabenhalle.json';
import { standingSpots } from '../../src/domain/people/standing-groups';

describe('standing groups', () => {
  it('turns everybody towards the middle of the group', () => {
    for (const { x, z, heading } of standingSpots([{ at: [10, 20], count: 4 }])) {
      const distance = Math.hypot(10 - x, 20 - z);
      expect(x + Math.sin(heading) * distance).toBeCloseTo(10);
      expect(z + Math.cos(heading) * distance).toBeCloseTo(20);
    }
  });

  it('puts ten people in front of the Grabenhalle (FR-115, sample)', () => {
    expect(standingSpots(grabenhalle.visitors as never)).toHaveLength(10);
  });
});
