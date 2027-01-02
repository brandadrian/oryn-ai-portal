import { describe, expect, it, test } from 'vitest';
import content from '../../src/content/2027/underpasses.json';
import { schemas } from '../../src/content/schemas';
import { LevelMap } from '../../src/domain/levels/level-map';
import { addToLevels, createLayout, groundBeside } from '../../src/domain/underpass/layout';

const { underpasses } = schemas.underpasses.parse(content);
const GROUND = 0;
const WALK_STEP_M = 0.2;

const ways = underpasses.flatMap((underpass) =>
  createLayout(underpass).ways.map((way) => ({ name: `${underpass.name} ${way.content.sign.left}`, way })),
);

function createLevels(): LevelMap {
  const levels = new LevelMap();
  for (const underpass of underpasses) addToLevels(createLayout(underpass), levels);
  return levels;
}

/** Walks through the corners in small steps like the player and returns the height at the end. */
function walk(
  levels: LevelMap,
  corners: readonly (readonly [number, number])[],
  { start = GROUND, ground = GROUND } = {},
): number | null {
  let height = start;
  for (const [i, [toX, toZ]] of corners.entries()) {
    const [fromX, fromZ] = corners[i - 1] ?? [toX, toZ];
    const steps = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / WALK_STEP_M) || 1;
    for (let step = 1; step <= steps; step++) {
      const share = step / steps;
      const place = { x: fromX + (toX - fromX) * share, z: fromZ + (toZ - fromZ) * share };
      const surface = levels.findSurface(place, height, ground);
      if (surface.height === null) return null;
      height = surface.height;
    }
  }
  return height;
}

describe('createLayout', () => {
  it.each(ways)('$name leads from the floor up to the ground', ({ way }) => {
    expect(way.strip.startHeight).toBe(way.content.bottom);
    expect(way.strip.endHeight).toBe(way.content.top);
    expect(groundBeside(way, way.content.openFrom)).toBeCloseTo(way.content.edgeHeight);
    expect(groundBeside(way, way.strip.length)).toBeCloseTo(way.content.top);
  });

  it('takes width and height of every part from the content', () => {
    for (const underpass of underpasses) {
      const layout = createLayout(underpass);
      expect(layout.rooms.map(({ height }) => height)).toEqual(
        underpass.rooms.map(({ floor }) => floor ?? underpass.floor),
      );
      for (const { strip, content: way } of layout.ways) expect(strip.halfWidth * 2).toBeCloseTo(way.width);
    }
  });

  it('opens the ground above every open way and puts a parapet on three sides', () => {
    for (const underpass of underpasses) {
      const { ways: all, holes, parapets } = createLayout(underpass);
      const openWays = all.filter(({ isOpen }) => isOpen).length;
      expect(holes).toHaveLength(openWays + underpass.openings.length);
      expect(parapets).toHaveLength(openWays * 3);
    }
  });

  it('makes furniture an obstacle, but not what hangs under the ceiling', () => {
    for (const underpass of underpasses) {
      const hanging = underpass.furniture.filter(({ type }) => ['sign', 'exitSign', 'clock'].includes(type));
      expect(createLayout(underpass).props).toHaveLength(underpass.furniture.length - hanging.length);
    }
  });
});

describe('walking', () => {
  const levels = createLevels();
  it.each(ways)('up $name', ({ way: { strip, content: wayContent } }) => {
    const { x, z } = strip.frame.pointAt(-0.5, 0);
    const places = { start: strip.startHeight, ground: Math.min(wayContent.edgeHeight, wayContent.top) };
    expect(walk(levels, [[x, z], wayContent.to], places)).toBeCloseTo(strip.endHeight, 1);
  });

  it.each([
    ['Bahnhofplatz down to the hall', [[-508.5, 118], [-519, 109]], -3.5], // prettier-ignore
    ['across the ground above the hall', [[-530, 90], [-545, 82]], 0], // prettier-ignore
    ['Bahnhofplatz down to the western underpass', [[-619.5, 208.5], [-626.5, 216.7]], -3.05], // prettier-ignore
  ] as [string, [number, number][], number][])('%s', (_name, corners, expected) => {
    expect(walk(levels, corners)).toBeCloseTo(expected, 2);
  });
});

test('a shop without a front is reported', () => {
  const broken = structuredClone(content);
  const [shop] = broken.underpasses[0]?.shops ?? [];
  if (shop) shop.front = 'Unknown';
  expect(schemas.underpasses.safeParse(broken).error?.issues[0]?.message).toContain('Unknown');
});
