import { expect, test, vi } from 'vitest';
import type { CityTile } from '../../src/domain/city/tile';
import { besideVehicle } from '../../src/domain/traffic/fleet';
import { createRoadLines } from '../../src/domain/traffic/road-lines';
import { createVisitWays, surfaceIn } from '../../src/domain/traffic/scooter-ways';
import { createLineCheck } from '../../src/domain/transit/bus-line-cells';

const square = (half: number) => [-half, -half, half, -half, half, half, -half, half];
const tile = {
  key: '0,0',
  i: 0,
  j: 0,
  cx: 100,
  cz: 200,
  solids: [],
  trunks: [],
  roads: [['Testweg', 'primary_link', 0, 0, [0, 0, 1000, 0, 1000, 500]]],
  rails: [[0, [0, 0, 0, 100]]],
  areas: [
    ['grass', [square(1000)]],
    ['paved', [square(500), square(200)]],
  ],
} as unknown as CityTile;

test('somebody steps to the nearer side of a vehicle', () => {
  const car = { x: 10, z: 10, a: 0, type: { hl: 2, hw: 1 } };
  expect(besideVehicle(car, { x: 10.5, z: 9 })).toEqual({ x: 11.28, z: 9 });
  expect(besideVehicle(car, { x: 9.5, z: 9 }).x).toBeCloseTo(8.72);
});

test('the roads of a tile become lines in metres, once per tile', () => {
  const widthOf = vi.fn(() => 6);
  const linesOf = createRoadLines(widthOf);
  expect(linesOf(tile)).toEqual([
    [100, 200, 110, 200, 3, 'primary_link', 'Testweg', 0],
    [110, 200, 110, 205, 3, 'primary_link', 'Testweg', 0],
  ]);
  expect(linesOf(tile)).toBe(linesOf(tile));
  expect(widthOf).toHaveBeenCalledTimes(2);
});

test('the ways around a scooter are tracks, known streets of the old town and the ways of the tiles', () => {
  const visit = vi.fn();
  const visitWays = createVisitWays({
    tramTracks: [[0, 1, 2, 3]],
    oldTownWays: [
      [1, [[5, 6], [7, 8]], null, 'residential'], // prettier-ignore
      [2, [[0, 0], [1, 1]], 1, 'residential'], // prettier-ignore
      [3, [[0, 0], [1, 1]], null, 'unknown'], // prettier-ignore
    ],
    isKnownKind: (kind) => kind === 'residential',
    tilesAround: () => [tile],
  });
  visitWays(0, 0, 50, visit);
  expect(visit.mock.calls).toEqual([
    [0, 1, 2, 3, 'tram'],
    [5, 6, 7, 8, 'residential'],
    [100, 200, 110, 200, 'primary'],
    [110, 200, 110, 205, 'primary'],
    [100, 200, 100, 201, 'rail'],
  ]);
});

test('the topmost area counts, a hole in it does not', () => {
  expect(surfaceIn(tile, 103, 200)).toBe('paved');
  expect(surfaceIn(tile, 100, 200)).toBe('grass');
  expect(surfaceIn(tile, 120, 200)).toBe('');
});

test('a bus line is found beside its path; the lines are asked for at the first question', () => {
  const linesOf = vi.fn(() => [{ x: [0, 60], z: [0, 0], at: [0, 60] }]);
  const isOnLine = createLineCheck(linesOf);
  expect(linesOf).not.toHaveBeenCalled();
  expect(isOnLine(30, 8)).toBe(true);
  expect(isOnLine(30, 20)).toBe(false);
  expect(isOnLine(90, 0)).toBe(false);
  expect(linesOf).toHaveBeenCalledTimes(1);
});
