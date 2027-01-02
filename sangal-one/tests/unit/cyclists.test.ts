import { expect, test } from 'vitest';
import roadTraffic from '../../src/content/2027/road-traffic.json';
import roadVehicles from '../../src/content/2027/road-vehicles.json';

const count = (mix: readonly string[]) => mix.filter((kind) => kind === 'velo').length;

test('at most four cyclists at a time on a PC and two on a phone, and they ride slower than the cars', () => {
  expect(count(roadTraffic.mix.big)).toBeGreaterThan(0);
  expect(count(roadTraffic.mix.big)).toBeLessThanOrEqual(4);
  expect(count(roadTraffic.mix.small)).toBeLessThanOrEqual(2);
  expect(roadVehicles.types.velo.cruise).toBeLessThan(9);
});
