import { describe, expect, test } from 'vitest';
import { isStepBlocked, nextGoal } from '../../src/domain/people/asking-man-path';
import type { VehicleBody } from '../../src/domain/people/bystander';
import { isWayOpen, WalkNet, type WalkSpace } from '../../src/domain/people/walk-net';

/** A wall along x = 5 with a gap at z from 8 to 12. */
const wallClearance = (x: number, z: number) => (z > 8 && z < 12 ? 3 : Math.abs(x - 5));
const space = (over: Partial<WalkSpace> = {}): WalkSpace => ({
  clearanceAt: wallClearance,
  vehicles: () => [],
  distanceToVehicle: (vehicle, x, z) => Math.hypot(vehicle.x - x, vehicle.z - z) - 2,
  ...over,
});
const vehicle = (x: number, z: number): VehicleBody => ({ x, z, a: 0, v: 0, type: { hl: 2, hw: 1 } });

describe('ways on foot', () => {
  test('lead around a wall through the gap', () => {
    const net = new WalkNet({ x: 0.25, z: 0 }, space());
    const way = net.trailFrom(net.cellAt({ x: 10.25, z: 0 }));
    expect(way[0]).toEqual({ x: 10.25, z: 0 });
    expect(way.at(-1)).toEqual({ x: 0.25, z: 0 });
    expect(way.every(({ x, z }) => wallClearance(x, z) >= 0.45)).toBe(true);
  });

  test('end at a vehicle in the gap', () => {
    const net = new WalkNet({ x: 0, z: 0 }, space({ vehicles: () => [vehicle(5, 10)] }));
    expect(net.trailFrom(net.cellAt({ x: 10, z: 0 }))).toEqual([]);
  });

  test('a straight line is open only without a wall in between', () => {
    expect(isWayOpen({ x: 0, z: 10 }, { x: 10, z: 10 }, space())).toBe(true);
    expect(isWayOpen({ x: 0, z: 0 }, { x: 10, z: 0 }, space())).toBe(false);
  });

  test('corners are cut where the line is free', () => {
    const way = [
      { x: 1, z: 10 },
      { x: 3, z: 10 },
      { x: 9, z: 10 },
      { x: 9, z: 0 },
    ];
    expect(nextGoal(way, { x: 0, z: 10 }, space())).toEqual({ x: 9, z: 10 });
    expect(nextGoal([{ x: 0.3, z: 10 }], { x: 0, z: 10 }, space())).toBeNull();
  });

  test('nobody steps into the player, a wall or a vehicle, but everybody may step away', () => {
    const player = { x: 0, z: 0 };
    const isBlocked = (from: number, to: number, over: Partial<WalkSpace> = {}) =>
      isStepBlocked({ x: to, z: 0 }, { x: from, z: 0 }, player, space(over));
    expect(isBlocked(1.2, 1)).toBe(true);
    expect(isBlocked(0.9, 1)).toBe(false);
    expect(isBlocked(4.7, 4.9)).toBe(true);
    expect(isBlocked(4.9, 4.8)).toBe(false);
    const withVehicle = { vehicles: () => [vehicle(0, 3)], clearanceAt: () => 3 };
    expect(isStepBlocked({ x: 3, z: 3 }, { x: 4, z: 3 }, player, space(withVehicle))).toBe(false);
    expect(isStepBlocked({ x: 2.1, z: 3 }, { x: 3, z: 3 }, player, space(withVehicle))).toBe(true);
  });
});
