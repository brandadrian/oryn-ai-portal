import { describe, expect, test } from 'vitest';
import {
  CHASE,
  chaseStates,
  nextTarget,
  startChase,
  stepTowards,
  updateChase,
  type ChaseWorld,
} from '../../src/domain/chase/chase';

const open: ChaseWorld = { isFree: () => true, isOpen: () => true };

describe('chase', () => {
  test('notices the player for a moment, then runs', () => {
    const chaser = startChase({ x: 0, z: 0 }, 0);
    updateChase(chaser, { x: 0, z: -10 }, 1, open);
    expect(chaser.state).toBe('notice');
    updateChase(chaser, { x: 0, z: -10 }, 0.3, open);
    expect(chaser.state).toBe('chase');
    expect(chaser.time).toBe(0);
  });

  test('runs faster and faster up to the running speed, and stops close to the player', () => {
    const chaser = startChase({ x: 0, z: 0 }, 0);
    chaser.state = 'chase';
    for (let i = 0; i < 20; i++) updateChase(chaser, { x: 0, z: -9 }, 0.1, open);
    expect(chaser.speed).toBeLessThanOrEqual(CHASE.runSpeed);
    expect(chaser.z).toBeLessThan(0);
    const near = startChase({ x: 0, z: 0 }, 0);
    near.state = 'chase';
    updateChase(near, { x: 0, z: -1 }, 0.1, open);
    expect(near.speed).toBe(0);
  });

  test('catches up faster when far behind', () => {
    const chaser = startChase({ x: 0, z: 0 }, 0);
    chaser.state = 'chase';
    chaser.speed = 5;
    updateChase(chaser, { x: 0, z: -30 }, 0.1, open);
    expect(chaser.speed).toBeGreaterThan(CHASE.runSpeed);
  });

  test('gives up when the player is far away, sooner when in a vehicle', () => {
    const on_foot = startChase({ x: 0, z: 0 }, 0);
    on_foot.state = 'chase';
    updateChase(on_foot, { x: 0, z: -30 }, 0.1, open);
    expect(on_foot.state).toBe('chase');
    const driving = startChase({ x: 0, z: 0 }, 0);
    driving.state = 'chase';
    updateChase(driving, { x: 0, z: -30, inVehicle: true }, 0.1, open);
    expect(driving.state).toBe('exhausted');
  });

  test('rests, walks home and is done', () => {
    const chaser = startChase({ x: 0, z: 0 }, 0);
    Object.assign(chaser, { x: 5, z: 5, state: 'exhausted' });
    updateChase(chaser, { x: 50, z: 50 }, CHASE.restSeconds, open);
    expect(chaser.state).toBe('walkHome');
    for (let i = 0; i < 400 && chaser.state === 'walkHome'; i++)
      updateChase(chaser, { x: 50, z: 50 }, 0.1, open);
    expect(chaser.state).toBe('done');
  });
});

describe('walking towards a target', () => {
  test('goes round an obstacle with a detour', () => {
    const walker = { x: 0, z: 0 };
    const straightIsBlocked = (x: number, z: number) => !(Math.abs(x) < 0.1 && z < 0);
    stepTowards(walker, { x: 0, z: -10 }, 1, straightIsBlocked);
    expect(walker.x).not.toBe(0);
  });

  test('stays where it is if nothing is free', () => {
    const walker = { x: 0, z: 0 };
    stepTowards(walker, { x: 0, z: -10 }, 1, () => false);
    expect(walker).toEqual({ x: 0, z: 0 });
  });

  test('follows the trail of the player round a corner', () => {
    const chaser = startChase({ x: 0, z: 0 }, 0);
    const seesOnlyStraightAhead = (_from: { x: number }, to: { x: number }) => to.x === 0;
    nextTarget(chaser, { x: 0, z: -5 }, () => false);
    nextTarget(chaser, { x: 0, z: -10 }, () => false);
    const target = nextTarget(chaser, { x: 9, z: -12 }, seesOnlyStraightAhead);
    expect(chaser.trail).toHaveLength(2);
    expect(target).toEqual({ x: 0, z: -10 });
  });

  test('every state has a rule', () => {
    expect(Object.keys(chaseStates).sort()).toEqual(['chase', 'done', 'exhausted', 'notice', 'walkHome']);
  });
});
