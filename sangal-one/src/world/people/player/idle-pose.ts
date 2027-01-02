// Breathing, looking around and shifting the weight of the modelled figure while it stands (FR-125)
import { Quaternion, Vector3, type Object3D } from 'three';
import { easeCalm, type IdleStance } from '../../../domain/people/idle-stance';
import { follow, moveAlong, nudge, restingJoint, type Joint } from '../model-person';

/** What the figure does while it stands. */
export interface Idling {
  stanceAt: (seconds: number) => IdleStance;
  seconds: () => number;
  /** False for players who want less movement on the screen. */
  isAllowed: () => boolean;
}

const SIDEWAYS = new Vector3(1, 0, 0);
const UPWARDS = new Vector3(0, 1, 0);
const FORWARD = new Vector3(0, 0, 1);

const CHEST_LIFT = 0.022;
const SHOULDER_LIFT_M = 0.007;
const ARMS_OUT = 0.022;
/** The chest turns along with the head, and leans back over the standing leg. */
const CHEST_TURN = 0.22;
const LEAN_PER_M = 1.3;
/** Bend of the free knee per metre of the shift */
const FREE_KNEE_PER_M = 3.4;
/** A picture can take long, for example in a hidden tab */
const LONGEST_STEP = 0.1;

interface Leg {
  side: number;
  thigh: Joint;
  calf: Joint;
  foot: Joint;
  length: number;
}

const rotation = new Quaternion();
const turnBy = (axis: Vector3, angle: number): Quaternion => rotation.setFromAxisAngle(axis, angle);

export class IdlePose {
  readonly #idling: Idling;
  readonly #pelvis: Joint;
  readonly #hips: Vector3;
  readonly #belly: Joint;
  readonly #chest: Joint;
  readonly #head: Joint;
  readonly #arms: { side: number; arm: Joint }[];
  readonly #legs: Leg[];
  #calm = 0;
  #last: number;

  constructor(model: Object3D, idling: Idling) {
    this.#idling = idling;
    this.#last = idling.seconds();
    this.#pelvis = restingJoint(model, 'pelvis');
    this.#hips = this.#pelvis.bone.position.clone();
    this.#belly = restingJoint(model, 'spine_01');
    this.#chest = restingJoint(model, 'spine_03');
    this.#head = restingJoint(model, 'head');
    const sides = [
      ['l', 1],
      ['r', -1],
    ] as const;
    this.#arms = sides.map(([name, side]) => ({ side, arm: restingJoint(model, `upperarm_${name}`) }));
    this.#legs = sides.map(([name, side]) => {
      const [thigh, calf, foot] = ['thigh', 'calf', 'foot'].map((bone) =>
        restingJoint(model, `${bone}_${name}`),
      ) as [Joint, Joint, Joint];
      return { side, thigh, calf, foot, length: calf.bone.position.length() + foot.bone.position.length() };
    });
  }

  /** Call after the joints have their place of this picture. */
  apply(isStill: boolean): void {
    const now = this.#idling.seconds();
    const step = Math.min(LONGEST_STEP, Math.max(0, now - this.#last));
    this.#last = now;
    this.#calm = easeCalm(this.#calm, isStill && this.#idling.isAllowed(), step);
    const { breath, shift, turn, nod } = this.#idling.stanceAt(now);
    this.#moveTrunk(breath * this.#calm, shift * this.#calm, turn * this.#calm);
    this.#moveLegs(shift * this.#calm);
    nudge(this.#head, turnBy(SIDEWAYS, (nod + CHEST_LIFT * breath) * this.#calm));
    nudge(this.#head, turnBy(UPWARDS, turn * (1 - CHEST_TURN) * this.#calm));
  }

  #moveTrunk(breath: number, shift: number, turn: number): void {
    this.#pelvis.bone.position.copy(this.#hips);
    moveAlong(this.#pelvis, SIDEWAYS, shift);
    follow(this.#belly, turnBy(FORWARD, shift * LEAN_PER_M));
    follow(this.#chest, turnBy(SIDEWAYS, -CHEST_LIFT * breath));
    nudge(this.#chest, turnBy(UPWARDS, turn * CHEST_TURN));
    for (const { side, arm } of this.#arms) {
      moveAlong(arm, UPWARDS, SHOULDER_LIFT_M * breath);
      nudge(arm, turnBy(FORWARD, side * ARMS_OUT * breath - shift * LEAN_PER_M));
    }
  }

  /** The feet stay where they are. The leg without the weight bends its knee a little. */
  #moveLegs(shift: number): void {
    for (const { side, thigh, calf, foot, length } of this.#legs) {
      const roll = -Math.asin(shift / length);
      const bend = Math.max(0, -side * shift) * FREE_KNEE_PER_M;
      nudge(thigh, turnBy(SIDEWAYS, -bend));
      nudge(thigh, turnBy(FORWARD, roll));
      nudge(calf, turnBy(SIDEWAYS, 2 * bend));
      nudge(foot, turnBy(SIDEWAYS, -bend));
      nudge(foot, turnBy(FORWARD, -roll));
    }
  }
}
