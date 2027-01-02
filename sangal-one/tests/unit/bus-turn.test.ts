import { expect, test } from 'vitest';
import { pickTurnRoad, type RoadPiece } from '../../src/domain/transit/bus-turn';
const road = (x: number, patch: Partial<RoadPiece> = {}): RoadPiece => ({
  x: [x, x + 10],
  z: [0, 0],
  n: 2,
  len: 30,
  lane: true,
  ok: 4,
  ...patch,
});
const base = { end: { x: 0, z: 0 }, halfLength: 6, isWayBack: null, isBusy: () => false };
test('a road with lane false is skipped', () => {
  const far = road(50);
  expect(pickTurnRoad({ ...base, roads: [road(20, { lane: false }), far] })).toBe(far);
});
test('a road with ok & 4 equal to 0 is skipped', () => {
  const far = road(50);
  expect(pickTurnRoad({ ...base, roads: [road(20, { ok: 1 }), far] })).toBe(far);
});
test('a road with len <= halfLength * 2 + 4 is skipped', () => {
  const far = road(50);
  expect(pickTurnRoad({ ...base, roads: [road(20, { len: 16 }), far] })).toBe(far);
});
test('a road further than 160 is skipped', () => {
  const near = road(100);
  expect(pickTurnRoad({ ...base, roads: [road(161), near] })).toBe(near);
});
test('a road rejected by isWayBack gets 200 added to its distance', () => {
  const near = road(20);
  const far = road(50);
  expect(pickTurnRoad({ ...base, roads: [near, far], isWayBack: (piece: RoadPiece) => piece !== near })).toBe(
    far,
  );
});
test('a busy road is skipped', () => {
  const far = road(50);
  expect(pickTurnRoad({ ...base, roads: [road(20), far], isBusy: (x: number) => x === 20 })).toBe(far);
});
test('the nearest road is chosen', () => {
  const near = road(20);
  expect(pickTurnRoad({ ...base, roads: [road(50), near] })).toBe(near);
});
test('with an exit or no roads there is no place to turn', () => {
  expect(pickTurnRoad({ ...base, roads: [road(20, { exit: true })] })).toBeNull();
  expect(pickTurnRoad({ ...base, roads: [] })).toBeNull();
});
