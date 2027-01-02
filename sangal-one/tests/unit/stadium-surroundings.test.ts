import { expect, test } from 'vitest';
import { LevelMap } from '../../src/domain/levels/level-map';
import { ANNEX, annexColumns, isBelowAnnex } from '../../src/world/places/stadium/annex-plan';
import {
  addFootbridgeLevels,
  DECK_Y,
  FOOTBRIDGES,
  frameOf,
  isAtFootbridge,
  lengthOf,
  stairOf,
} from '../../src/world/places/stadium/footbridge-plan';
import { dashesOf, marksOf, type Place } from '../../src/world/places/stadium/streets/marks';

const GROUND_Y = -18;
const levels = new LevelMap();
addFootbridgeLevels(levels);

test.each(FOOTBRIDGES)('the bridge $name is level from the terrace to its far end', (bridge) => {
  const length = lengthOf(bridge);
  for (let along = 0; along <= length; along += 1) {
    const place = frameOf(bridge).pointAt(along, 0);
    expect(levels.findSurface(place, DECK_Y, GROUND_Y).height).toBeCloseTo(DECK_Y);
  }
});

test.each(FOOTBRIDGES)('the stair of the bridge $name leads down without a gap', (bridge) => {
  const { frame, length, bottomY } = stairOf(bridge);
  let height = DECK_Y;
  for (let along = 0; along <= length - 0.1; along += 0.25) {
    const next = levels.findSurface(frame.pointAt(along, 0), height, bottomY).height ?? Number.NaN;
    expect(Math.abs(next - height)).toBeLessThan(0.4);
    height = next;
  }
  expect(height).toBeCloseTo(bottomY, 0);
});

test('the railing of the terrace is open only at the bridges', () => {
  for (const { from } of FOOTBRIDGES) expect(isAtFootbridge(from.x, from.z)).toBe(true);
  expect(isAtFootbridge(-5400, 1880)).toBe(false);
});

test('dashes run on around a corner', () => {
  const corner: Place[] = [
    [0, 0],
    [4, 0],
    [4, 4],
  ];
  expect([...dashesOf(corner, [3, 2])]).toEqual([
    [
      [0, 0],
      [3, 0],
    ],
    [
      [4, 1],
      [4, 4],
    ],
  ]);
});

test('a line becomes pieces of its width, short enough to follow the ground', () => {
  const line = { color: 'white' as const, width: 0.2, points: [[0, 0] as const, [10, 0] as const] };
  const marks = marksOf({ lines: [line], arrows: [], bars: [] } as unknown as Parameters<typeof marksOf>[0]);
  expect(marks).toHaveLength(5);
  for (const { corners } of marks)
    expect(Math.abs((corners[0]?.[1] ?? 0) - (corners[3]?.[1] ?? 0))).toBeCloseTo(0.2);
});

test('the columns of the building in the west stand below it on the low ground', () => {
  for (const place of annexColumns()) {
    expect(place[0]).toBeGreaterThan(ANNEX.west);
    expect(place[0]).toBeLessThan(ANNEX.wall);
    expect(isBelowAnnex([place[0], Math.max(place[1], -56)])).toBe(true);
  }
});
