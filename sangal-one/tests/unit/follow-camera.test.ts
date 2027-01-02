import { describe, expect, it } from 'vitest';
import {
  cameraBehind,
  freeDistance,
  isHeroVisible,
  lagBehind,
  lookAhead,
  nextDistance,
  wantedDistance,
} from '../../src/domain/controls/follow-camera';
import { freeView, openDirection } from '../../src/domain/controls/open-view';

const PLAYER = { x: 10, z: 20 };
const CAR = { cam: 5, hgt: 1.5, hl: 2.2 };
const SCOOTER = { cam: 3, hgt: 1.3, hl: 0.6, standing: true };
const nothing = () => false;

describe('freeDistance', () => {
  it('goes back as far as wanted in the open', () => {
    expect(freeDistance(PLAYER, 0, 3.8, { isSolid: nothing, isOccupied: nothing })).toBe(3.8);
  });

  it('stops in front of a wall behind the player', () => {
    const isSolid = (_: number, z: number) => z > 23;
    const distance = freeDistance(PLAYER, 0, 3.8, { isSolid, isOccupied: nothing });
    expect(distance).toBeGreaterThan(2);
    expect(distance).toBeLessThan(2.36);
  });

  it('stops in front of a tree', () => {
    const isOccupied = (_: number, z: number) => z > 22;
    expect(freeDistance(PLAYER, 0, 3.8, { isSolid: nothing, isOccupied })).toBeCloseTo(1.95);
  });

  it('is nothing with the back to a wall', () => {
    const isSolid = (_: number, z: number) => z > 20.7;
    expect(freeDistance(PLAYER, 0, 3.8, { isSolid, isOccupied: nothing })).toBe(0);
  });
});

describe('camera behind the player', () => {
  it('comes closer at once and goes back slowly', () => {
    expect(nextDistance(3, 1, 0.1)).toBe(1);
    expect(nextDistance(1, 3, 0.1)).toBe(2);
  });

  it('is further away from a fast vehicle', () => {
    expect(wantedDistance(null, 7)).toBe(3.8);
    expect(wantedDistance(CAR, -10)).toBeCloseTo(5.8);
    expect(wantedDistance(CAR, 40)).toBeCloseTo(6.6);
  });

  it('follows a curve later, but never by much', () => {
    expect(lagBehind(0, 0, 0.1, 0)).toBeCloseTo(0.1);
    expect(lagBehind(0, 3.1, -3.1, 0)).toBeCloseTo(2 * Math.PI - 6.2);
    expect(lagBehind(0.5, 0, 3, 0.01)).toBe(0.7);
  });

  it('looks to the front again while driving', () => {
    const player = { v: 10, carLook: 1, pitch: 0.5 };
    lookAhead(player, CAR, 10);
    expect(player.carLook).toBeCloseTo(0);
    expect(player.pitch).toBeCloseTo(-0.24);
    const standing = { v: 0, carLook: 1, pitch: 0.5 };
    lookAhead(standing, CAR, 10);
    expect(standing.carLook).toBe(1);
  });

  it('stands south of somebody who looks north', () => {
    const pose = cameraBehind({ ...PLAYER, pitch: 0, hop: 0, vehicle: CAR }, 0, 5);
    expect(pose).toMatchObject({ x: 10, z: 25, pitch: 0 });
  });

  it('looks over the roof from close by', () => {
    const height = (distance: number) =>
      cameraBehind({ ...PLAYER, pitch: 0, hop: 0, vehicle: { ...CAR, hgt: 3.2 } }, 0, distance).height;
    expect(height(1)).toBeCloseTo(4.1);
    expect(height(8)).toBeCloseTo(3.99);
  });

  it('looks down on a walking player who has the back to a wall', () => {
    const near = cameraBehind({ ...PLAYER, pitch: 0, hop: 0, vehicle: null }, 0, 0);
    expect(near.height).toBeCloseTo(3.02);
    expect(near.pitch).toBeCloseTo(-0.6);
  });

  it('shows the figure on foot and on a scooter, but never from inside', () => {
    expect([0.2, 0.5].map((distance) => isHeroVisible(null, distance))).toEqual([false, true]);
    expect([0.5, 1].map((distance) => isHeroVisible(SCOOTER, distance))).toEqual([false, true]);
    expect(isHeroVisible(CAR, 5)).toBe(false);
  });
});

describe('view after an arrival', () => {
  it('measures up to the next wall', () => {
    expect(freeView((distance) => distance > 3)).toBe(3.5);
    expect(freeView(nothing)).toBe(16);
  });

  it('keeps a direction with enough room', () => {
    expect(openDirection(1, (direction) => (direction === 1 ? 27 : 35))).toBe(1);
  });

  it('turns away from a wall to the side with the most room', () => {
    expect(openDirection(0, (direction) => 10 - 5 * Math.cos(direction))).toBeCloseTo(Math.PI);
  });
});
