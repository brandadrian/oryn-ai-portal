import { describe, expect, it } from 'vitest';
import content from '../../src/content/2027/signs.json';
import { signs } from '../../src/content/schemas/signs';
import { nearestWall, towards, type Place } from '../../src/domain/city/signs';

const { destinations, posts } = signs.parse(content);

describe('signs with directions', () => {
  it('points every board along the way: a step that way comes closer to the next point of the route', () => {
    for (const { at, boards } of posts)
      for (const { to, via } of boards) {
        const [dx, dz] = towards(at, via);
        const gap = ([x, z]: Place): number => Math.hypot(via[0] - x, via[1] - z);
        expect(gap([at[0] + dx, at[1] + dz]), to).toBeLessThan(gap(at));
      }
  });

  it('sends the walker to the station in the west and to the abbey in the south', () => {
    const [first] = posts;
    const direction = (name: string): [number, number] => {
      const board = first?.boards.find(({ to }) => to === name);
      return towards(first?.at ?? [0, 0], board?.via ?? [0, 0]);
    };
    expect(direction('Bahnhof')[0]).toBeLessThan(-0.5);
    expect(direction('Kloster')[1]).toBeGreaterThan(0.5);
  });

  it('refuses a board whose destination is not in the list', () => {
    const wrong = { ...content, destinations: { ...destinations, Kloster: undefined } };
    expect(signs.safeParse(wrong).success).toBe(false);
  });

  it('hangs a plate just in front of the nearest wall and faces it away', () => {
    const wall = nearestWall([0, 0], (x) => x > 3);
    expect(wall?.at[0]).toBeGreaterThan(2.7);
    expect(wall?.at[0]).toBeLessThanOrEqual(3);
    expect(wall?.facing[0]).toBeCloseTo(-1);
    expect(nearestWall([0, 0], () => false)).toBeNull();
  });

  it('turns the plate flat on a slanted wall', () => {
    const slope = 0.35;
    const wall = nearestWall([0, 0], (x, z) => x * Math.cos(slope) + z * Math.sin(slope) > 5);
    expect(wall?.facing[0]).toBeCloseTo(-Math.cos(slope), 1);
    expect(wall?.facing[1]).toBeCloseTo(-Math.sin(slope), 1);
  });

  it('slides the plate away from a corner until it rests on the wall', () => {
    const wall = nearestWall([0, 0], (x, z) => x > 3 && z > -0.1, 1.6);
    expect(wall?.facing[0]).toBeCloseTo(-1, 1);
    expect(wall?.at[1]).toBeGreaterThanOrEqual(0.6);
  });
});
