// The left hand of the player with something to eat: holds it, lifts it to the mouth and lowers the empty arm again
import type { Object3D } from 'three';
import type { HeldThing } from '../../world/people/glace-props';
import { LEFT_PALM } from '../../world/people/player/model-figure';
import type { Hero } from './player-wardrobe';

interface ArmPose {
  forwards: number;
  /** Negative is towards the middle of the body */
  sideways: number;
  /** Share of the stretched arm, the elbow of a loaded model bends for less than 1 */
  reach: number;
}

interface Hold {
  rest: ArmPose;
  mouth: ArmPose;
  /** Place and tilt of the thing in the hand, so that it is upright */
  place: readonly [x: number, y: number, z: number];
  tilt: number;
}

/** The arm of the simple figure is one stiff piece. */
const SIMPLE: Hold = {
  rest: { forwards: -1.2, sideways: 0, reach: 1 },
  mouth: { forwards: -1.56, sideways: 0, reach: 1 },
  place: [0, -0.57, 0.08],
  tilt: 1.2,
};
const MODEL: Hold = {
  rest: { forwards: -1.15, sideways: -0.1, reach: 0.68 },
  mouth: { forwards: -2.2, sideways: -0.6, reach: 0.58 },
  place: [0, 0, 0.03],
  tilt: 1.9,
};
const BITES_SPEED = 1.6;
/** The hand stays down while the wave is below this */
const WAIT = 0.4;

const between = (from: number, to: number, share: number): number => from + (to - from) * share;

/** From 0 in front of the body to 1 at the mouth */
export const liftAt = (seconds: number): number =>
  Math.max(0, Math.sin(seconds * BITES_SPEED) - WAIT) / (1 - WAIT);

export class PlayerHand {
  readonly #hero: () => Hero;
  #thing: HeldThing | null = null;
  #arm: Object3D | null = null;

  /** The limbs change with the figure, so the player is asked for every time. */
  constructor(hero: () => Hero) {
    this.#hero = hero;
  }

  take(thing: HeldThing, index: number): void {
    this.#empty();
    this.#thing = thing;
    thing.show(index);
  }

  /** `secondsLeft` until it is eaten, out of `duration` */
  update(secondsLeft: number, duration: number): void {
    if (!this.#thing) return;
    const { group, limbs } = this.#hero();
    const arm = limbs[1]?.arm;
    if (arm !== this.#arm) this.#lowerArm();
    if (!arm || secondsLeft <= 0) {
      this.#empty();
      return;
    }
    this.#arm = arm;
    const palm = group.getObjectByName(LEFT_PALM);
    const hold = palm ? MODEL : SIMPLE;
    this.#putInto(palm ?? arm, this.#thing.group, hold);
    const lift = liftAt(secondsLeft);
    const { rest, mouth } = hold;
    arm.rotation.x = between(rest.forwards, mouth.forwards, lift);
    arm.rotation.z = between(rest.sideways, mouth.sideways, lift);
    arm.scale.y = between(rest.reach, mouth.reach, lift);
    this.#thing.shrinkTo?.(secondsLeft / duration);
  }

  #putInto(hand: Object3D, thing: Object3D, { place, tilt }: Hold): void {
    if (thing.parent === hand) return;
    hand.add(thing);
    thing.position.set(...place);
    thing.rotation.x = tilt;
  }

  #lowerArm(): void {
    if (this.#arm) {
      this.#arm.rotation.set(0, 0, 0);
      this.#arm.scale.y = 1;
    }
    this.#arm = null;
  }

  #empty(): void {
    this.#lowerArm();
    if (this.#thing) this.#thing.group.visible = false;
    this.#thing = null;
  }
}
