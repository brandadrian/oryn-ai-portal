import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import { PlayerHand, liftAt } from '../../src/app/people/player-hand';
import type { Hero } from '../../src/app/people/player-wardrobe';
import { LEFT_PALM } from '../../src/world/people/player/model-figure';

const createHero = (): Hero => ({
  group: new Group(),
  limbs: [-1, 1].map((side) => ({ hip: new Group(), knee: new Group(), arm: new Group(), s: side })),
});

function createThing() {
  const group = new Group();
  const shares: number[] = [];
  return {
    group,
    shares,
    show: () => {
      group.visible = true;
    },
    shrinkTo: (share: number) => shares.push(share),
  };
}

describe('something to eat in the hand of the player', () => {
  it('hangs on the simple arm, and in the palm once the model is loaded', () => {
    const hero = createHero();
    const hand = new PlayerHand(() => hero);
    const thing = createThing();
    hand.take(thing, 0);
    hand.update(28, 28);
    expect(thing.group.parent).toBe(hero.limbs[1]?.arm);
    const palm = new Group();
    palm.name = LEFT_PALM;
    hero.group.add(palm);
    hand.update(14, 28);
    expect(thing.group.parent).toBe(palm);
    expect(thing.shares).toEqual([1, 0.5]);
  });

  it('is gone when it is eaten, and the arm hangs down again', () => {
    const hero = createHero();
    const hand = new PlayerHand(() => hero);
    const thing = createThing();
    hand.take(thing, 0);
    hand.update(5, 28);
    expect(hero.limbs[1]?.arm.rotation.x).toBeLessThan(-1);
    hand.update(0, 28);
    expect(thing.group.visible).toBe(false);
    expect(hero.limbs[1]?.arm.rotation.x).toBe(0);
    expect(hero.limbs[1]?.arm.scale.y).toBe(1);
  });

  it('gives way to the next thing and lets go of the arm of a figure that is changed', () => {
    let hero = createHero();
    const first = hero;
    const hand = new PlayerHand(() => hero);
    const [glace, doener] = [createThing(), createThing()];
    hand.take(glace, 0);
    hand.update(20, 28);
    hand.take(doener, 0);
    expect([glace.group.visible, doener.group.visible]).toEqual([false, true]);
    hand.update(28, 28);
    hero = createHero();
    hand.update(27, 28);
    expect(first.limbs[1]?.arm.rotation.x).toBe(0);
    expect(doener.group.parent).toBe(hero.limbs[1]?.arm);
  });

  it('goes to the mouth again and again', () => {
    const lifts = Array.from({ length: 280 }, (_, i) => liftAt(i / 10));
    expect(Math.min(...lifts)).toBe(0);
    expect(Math.max(...lifts)).toBeCloseTo(1, 1);
  });
});
