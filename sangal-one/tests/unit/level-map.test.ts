import { describe, expect, it } from 'vitest';
import { createStrip, heightOn, isInHole, LevelMap, type Room } from '../../src/domain/levels/level-map';
import { LineFrame } from '../../src/shared/geometry';

const GROUND = 0;

/** A ramp of 10 m towards the east, from 2 m below the ground up to the ground. */
const ramp = createStrip({
  from: { x: 0, z: 0 },
  to: { x: 10, z: 0 },
  startHeight: -2,
  endHeight: 0,
  halfWidth: 1.5,
  before: 0.5,
  after: 0.25,
  under: true,
});

/** A bridge 5 m above the ground that crosses the ramp. */
const bridge = createStrip({
  from: { x: 5, z: -20 },
  to: { x: 5, z: 20 },
  startHeight: 5,
  endHeight: 5,
  halfWidth: 2,
});

/** A room shaped like an L at the lower end of the ramp. */
const CORNERS = [
  [-10, -4],
  [0, -4],
  [0, 4],
  [-4, 4],
  [-4, 0],
  [-10, 0],
] as const;
const room: Room = { ring: Float32Array.from(CORNERS.flat()), height: -2, under: true };

function createMap(): LevelMap {
  const levels = new LevelMap();
  levels.addRoom(
    room,
    CORNERS.map(([x, z]) => ({ x, z })),
  );
  levels.addStrip(ramp);
  levels.addStrip(bridge);
  levels.addHole({ frame: new LineFrame({ x: 7, z: 0 }, 1, 0), halfLength: 3, halfWidth: 1.5 });
  return levels;
}

describe('heightOn', () => {
  it.each([
    ['lower end', 0, 0, -2],
    ['middle', 5, 0, -1],
    ['upper end', 10, 0, 0],
    ['just before the lower end', -0.4, 0, -2],
    ['too far before the lower end', -0.6, 0, null],
    ['just beside the edge', 5, 1.6, null],
    ['quarter up', 2.5, 0, -1.5],
    ['three quarters up', 7.5, 0, -0.5],
    ['just past upper end', 10.2, 0, 0],
    ['too far past upper end', 10.3, 0, null],
    ['before lower end in range', -0.4, 1, -2],
    ['beside ramp north', 5, -1.6, null],
    ['just inside the southern edge', 5, 1.4, -1],
    ['one metre up', 1, -1, -1.8],
  ])('ramp: %s', (_name, x, z, expected) => {
    expect(heightOn(ramp, x, z)).toBe(expected);
  });

  it.each([
    ['in the long part', -8, -2, -2],
    ['in the short part', -2, 3, -2],
    ['in the corner that is cut out', -8, 3, null],
  ])('room: %s', (_name, x, z, expected) => {
    expect(heightOn(room, x, z)).toBe(expected);
  });
});

describe('findSurface', () => {
  const levels = createMap();
  it.each([
    ['ground far away from everything', { x: 500, z: 500 }, 0, GROUND, null],
    ['ground above the room', { x: -2, z: -2 }, 0, GROUND, null],
    ['room, coming from below', { x: -2, z: -2 }, -2, -2, room],
    ['bridge, standing on it', { x: 5, z: 10 }, 5, 5, bridge],
    ['ground below the bridge', { x: 5, z: 10 }, 0, GROUND, null],
    ['ramp under the bridge', { x: 5, z: 0 }, -1, -1, ramp],
    ['bridge from just below', { x: 5, z: 10 }, 4.5, 5, bridge],
    ['bridge from above', { x: 5, z: 10 }, 6, 5, bridge],
    ['hole with ramp from ground level', { x: 5, z: 0 }, 0, -1, ramp],
    ['room upper part from below', { x: -2, z: 2 }, -2, -2, room],
    ['ramp from above ramp', { x: 2.5, z: 0 }, -1, -1.5, ramp],
    ['ground above ramp', { x: 2.5, z: 0 }, 0, 0, null],
    ['hole near upper end', { x: 9, z: 0 }, 0, -0.2, ramp],
    ['room lower part from below', { x: -8, z: -2 }, -2, -2, room],
  ])('%s', (_name, place, from, height, floor) => {
    const surface = levels.findSurface(place, from, GROUND);
    expect(surface.height).toBeCloseTo(height);
    expect(surface.floor).toBe(floor);
  });
});

describe('LevelMap', () => {
  it('has a hole only where the ground is cut open', () => {
    const cell = createMap().cellAt(7, 0);
    expect(cell && isInHole(cell, 7, 0)).toBe(true);
    expect(cell && isInHole(cell, 3.9, 0)).toBe(false);
  });

  it('finds a long surface from every cell it crosses', () => {
    const levels = createMap();
    for (const z of [-19, 1, 19]) expect(levels.cellAt(5, z)?.strips).toContain(bridge);
    expect(levels.cellAt(60, 60)).toBeUndefined();
  });

  it('offers nothing to stand on where there is only a hole', () => {
    const levels = new LevelMap();
    levels.addHole({ frame: new LineFrame({ x: 0, z: 0 }, 1, 0), halfLength: 2, halfWidth: 2 });
    expect(levels.findSurface({ x: 0, z: 0 }, 0, GROUND).height).toBeNull();
  });
});
