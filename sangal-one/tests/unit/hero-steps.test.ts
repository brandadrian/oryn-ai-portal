import { Group, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { HeroSteps } from '../../src/domain/people/hero-steps';
import { poseHero } from '../../src/world/people/player/hero-pose';

const DT = 0.02;
const walk = (steps: HeroSteps, seconds: number, speed: number, facing = 0) => {
  for (let time = 0; time < seconds; time += DT) steps.advance(DT, speed * DT, facing);
};

describe('HeroSteps', () => {
  it('lands again after a jump of about 0.7 m', () => {
    const steps = new HeroSteps();
    steps.jump();
    let highest = 0;
    for (let i = 0; i < 50; i++) {
      steps.advance(DT, 0, 0);
      highest = Math.max(highest, steps.hop);
    }
    expect(highest).toBeGreaterThan(0.65);
    expect(highest).toBeLessThan(0.85);
    expect(steps.hop).toBe(0);
  });

  it('does not jump again in the air', () => {
    const [once, twice] = [new HeroSteps(), new HeroSteps()];
    for (const steps of [once, twice]) {
      steps.jump();
      walk(steps, 0.2, 0);
    }
    twice.jump();
    for (const steps of [once, twice]) walk(steps, 0.2, 0);
    expect(twice.hop).toBe(once.hop);
  });

  it.each([
    [0, 0],
    [3.6, 0.52],
    [7, 0.85],
  ])('at %d m/s the legs swing by %d', (speed, swing) => {
    const steps = new HeroSteps();
    walk(steps, 3, speed);
    expect(steps.swing).toBeCloseTo(swing);
  });

  it('turns the short way round', () => {
    const steps = new HeroSteps();
    walk(steps, 3, 1, 6);
    expect(steps.turn).toBeCloseTo(6 - 2 * Math.PI);
  });
});

describe('poseHero', () => {
  const pose = (steps: { hop: number; stride: number; swing: number; turn: number }) => {
    const limb = { hip: new Group(), knee: new Group(), arm: new Group(), s: 1 };
    const [group, shadow] = [new Group(), new Object3D()];
    poseHero({ group, limbs: [limb] }, shadow, steps, { x: 1, y: 2, z: 3, angle: 0 });
    return { group, shadow, limb };
  };

  it('stands straight without steps', () => {
    const { group, limb } = pose({ hop: 0, stride: 0, swing: 0, turn: 0 });
    expect(group.position.toArray()).toEqual([1, 2, 3]);
    expect([limb.hip.rotation.x, limb.knee.rotation.x]).toEqual([0, 0]);
  });

  it('keeps the shadow on the ground during a jump', () => {
    const { group, shadow, limb } = pose({ hop: 0.5, stride: 0, swing: 0, turn: 0 });
    expect(group.position.y + shadow.position.y).toBeCloseTo(2.052);
    expect(limb.knee.rotation.x).toBe(0.95);
  });
});
