import { expect, test } from 'vitest';
import { isInArea } from '../../src/domain/map/area';

const AREA = { west: -10, east: 10, north: -20, south: 20 };

test('a place is inside the area up to its edges', () => {
  expect(isInArea(AREA, { x: -10, z: 20 })).toBe(true);
  expect(isInArea(AREA, { x: 11, z: 0 })).toBe(false);
  expect(isInArea(AREA, { x: 0, z: -21 })).toBe(false);
});
