import type { PipoMode } from '../../domain/people/pipo-rules';
import { bend, turnTo } from './figure-builder';
import type { ArmPose, UpperBodyPose } from './figure-kit';
import type { PipoFigure } from './pipo';

const { sin, cos } = Math;

/** What Pipo is doing in this moment. */
export interface PipoMoment {
  mode: PipoMode;
  /** Seconds since he exists */
  clock: number;
  /** Direction he wants to look */
  facing: number;
  /** How far up he looks, in radians */
  lookUp: number;
  isWatchingHelicopter: boolean;
}

interface Posture {
  arms: [ArmPose, ArmPose];
  head: UpperBodyPose[2];
  /** Height of his jumps in metres */
  hop: number;
}

/** Each posture changes only what differs from standing. */
type Change = (moment: PipoMoment) => Partial<Posture>;

const EYE_LEVEL: Change = ({ lookUp }) => {
  const raise = lookUp * 0.75;
  const arm: ArmPose = [-0.95 - raise, 0.12, -2.1 + raise * 0.2, -0.58];
  return { head: [-lookUp * 0.85, 0], arms: [arm, arm] };
};

const waving =
  (hop: number): Change =>
  ({ clock }) => ({
    head: [-0.08, 0.06 * sin(clock * 9 * 0.5)],
    arms: [restingArm(clock, 1), [-0.15, 2.15, 0, 0.55 + 0.55 * sin(clock * 9)]],
    hop,
  });

const restingArm = (clock: number, side: number): ArmPose => [side * 0.05 * sin(clock * 1.7), 0.1, -0.25, 0];

const CHANGES: Record<PipoMode, Change> = {
  stand: () => ({}),
  gaze: ({ clock }) => ({
    head: [-0.5, 0.25 * sin(clock * 0.8)],
    arms: [restingArm(clock, 1), [-1.75, 0.35, -1.9, -0.75]],
  }),
  listen: ({ clock }) => ({
    head: [-0.15, 0.35],
    arms: [restingArm(clock, 1), [-1.5, 0.9, -2.3, -0.35]],
  }),
  photo: EYE_LEVEL,
  binoculars: EYE_LEVEL,
  point: ({ lookUp, isWatchingHelicopter }) => ({
    head: [-lookUp * 0.8, 0],
    arms: [
      [-0.3, 0.35, -1.2, -0.5],
      [-1.6 - lookUp, 0.05, -0.08, 0],
    ],
    hop: isWatchingHelicopter ? 0.1 : 0,
  }),
  greet: waving(0.09),
  wave: waving(0.03),
  hop: () => ({
    head: [-0.1, 0],
    arms: [
      [-0.5, 0.45, -1.5, 0],
      [-0.5, 0.45, -1.5, 0],
    ],
    hop: 0.12,
  }),
  cheer: ({ clock, lookUp }) => ({
    head: [-lookUp * 0.7, 0],
    arms: [
      [-0.2, 2.5, 0, 0.3 * sin(clock * 9 * 1.3)],
      [-0.2, 2.5, 0, 0.3 * sin(clock * 9 * 1.3 + 2)],
    ],
    hop: 0.3,
  }),
};

const postureOf = (moment: PipoMoment): Posture => ({
  arms: [restingArm(moment.clock, 1), restingArm(moment.clock, -1)],
  head: [0, 0],
  hop: 0,
  ...CHANGES[moment.mode](moment),
});

/** Moves Pipo: turning, arms, jumping, and the camera or the binoculars between chest and eyes. */
export class PipoMotion {
  readonly #pipo: PipoFigure;
  readonly #turning: { group: PipoFigure['figure']['group']; yaw: number };
  #lift = 0;
  #raised = 0;
  /** What he held to his eyes last. */
  #tool: 'photo' | 'binoculars' | null = null;

  constructor(pipo: PipoFigure, yaw: number) {
    this.#pipo = pipo;
    this.#turning = { group: pipo.figure.group, yaw };
  }

  /** How far the camera or the binoculars are at his eyes, 0 to 1. */
  get raised(): number {
    return this.#raised;
  }

  update(place: { x: number; y: number; z: number }, moment: PipoMoment, seconds: number): void {
    const { mode, lookUp, isWatchingHelicopter } = moment;
    const isLooking = mode === 'photo' || mode === 'binoculars';
    turnTo(this.#turning, moment.facing, seconds, isWatchingHelicopter ? 4 : 5);
    const { arms, head, hop } = postureOf(moment);
    bend(this.#pipo.figure, [...arms, head], seconds, isLooking ? 7 : 10);
    this.#jump(place, hop, moment.clock, seconds);
    this.#raised += ((isLooking ? 1 : 0) - this.#raised) * Math.min(1, seconds * 7);
    if (isLooking) this.#tool = mode;
    this.#holdTools(this.#tool === 'photo', lookUp * 0.85);
  }

  /** Jumps with a little spring in the knees. */
  #jump(place: { x: number; y: number; z: number }, hop: number, clock: number, seconds: number): void {
    const { figure } = this.#pipo;
    this.#lift += (hop - this.#lift) * Math.min(1, seconds * 8);
    const wave = sin(clock * (this.#lift > 0.2 ? 8.5 : 7));
    const up = Math.max(0, wave) * this.#lift;
    const dip = Math.max(0, -wave) * Math.min(0.09, this.#lift * 0.5);
    const bow = Math.acos(1 - dip / 0.84);
    figure.group.position.set(place.x, place.y + up - dip, place.z);
    for (const { hip, knee } of figure.legs) {
      hip.rotation.x = -bow - up * 0.5;
      knee.rotation.x = 2 * bow + up * 1.6;
    }
  }

  #holdTools(isCamera: boolean, nod: number): void {
    const { camera, binoculars, strap } = this.#pipo;
    // The eyes are in front of the axis of the head, which nods backwards
    const eyeY = 1.47 + 0.147 * cos(nod) + 0.19 * sin(nod);
    const eyeZ = 0.19 * cos(nod) - 0.147 * sin(nod);
    const hold = (tool: typeof camera, isUsed: boolean, [restY, restZ, tilt]: [number, number, number]) => {
      const share = isUsed ? this.#raised : 0;
      tool.position.set(0, restY + (eyeY - restY) * share, restZ + (eyeZ - restZ) * share);
      tool.rotation.x = tilt + (-nod - tilt) * share;
    };
    hold(camera, isCamera, [1, 0.235, 0.75]);
    hold(binoculars, !isCamera, [1.24, 0.215, 1.1]);
    strap.visible = !isCamera || this.#raised < 0.25;
  }
}
