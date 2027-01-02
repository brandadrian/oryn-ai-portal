import { Group, type Mesh, type Object3D } from 'three';
import { turnBetween, type Position } from '../../../shared/geometry';
import { createArm, moveArm, type SeminarArm } from './arms';
import { createHead, createMouthBuilder } from './head';
import type { SeminarLook } from './looks';
import { createModelKit } from './model-kit';
import { SEMINAR_MOVES } from './moves';
import { addLegs, addTorso } from './torso';

export interface SeminarFigureTools {
  /** False on weak devices, for rounder or simpler shapes. */
  hasDetail: boolean;
  addToScene: (object: Object3D) => void;
  /** The soft shadow under a figure. */
  addShadow: (group: Group, width: number, depth: number) => void;
}

/** What a figure does at one moment. */
export interface SeminarMoment {
  at: Position;
  /** Turn when nobody is near. */
  facing: number;
  /** From there to the player. */
  turnToPlayer: number;
  isPlayerClose: boolean;
  isTalking: boolean;
  /** Seconds of the game clock. */
  time: number;
  /** Seconds since the last picture, 0 takes the new pose at once. */
  seconds: number;
}

const LARGEST_TURN = 2.6;
const LARGEST_TURN_IN_PLACE = 0.35;
const LARGEST_HEAD_TURN = 0.95;

interface SeminarBody {
  body: Group;
  head: Group;
  mouth: Mesh | null;
  arms: readonly [SeminarArm, SeminarArm];
}

const limit = (value: number, largest: number) => Math.max(-largest, Math.min(largest, value));

/** Somebody at the seminar: turns to the player, gestures and speaks. Has no place of its own. */
export class SeminarFigure {
  readonly group: Group;
  readonly #look: SeminarLook;
  readonly #head: Group;
  readonly #mouth: Mesh | null;
  readonly #arms: readonly [SeminarArm, SeminarArm];
  #yaw = 0;
  #loudness = 0;

  constructor(look: SeminarLook, { body, head, mouth, arms }: SeminarBody) {
    this.group = body;
    this.#look = look;
    this.#head = head;
    this.#mouth = mouth;
    this.#arms = arms;
    if (mouth) head.add(mouth);
    this.group.add(head, ...arms.map(({ arm }) => arm));
    this.group.scale.setScalar(look.size);
    this.group.visible = false;
  }

  update(moment: SeminarMoment): void {
    const { at, facing, turnToPlayer, isTalking, time, seconds } = moment;
    const { move, phase = 0, hasLaptop = false, staysPut } = this.#look;
    const share = 1 - Math.exp(-seconds * 7);
    const bodyTurn = limit(turnToPlayer, staysPut ? LARGEST_TURN_IN_PLACE : LARGEST_TURN);
    this.#yaw += turnBetween(this.#yaw, bodyTurn) * share * 0.6;
    this.#loudness += ((isTalking ? 1 : 0) - this.#loudness) * share;
    const pose = SEMINAR_MOVES[move]({ time: time + phase, loudness: this.#loudness, phase, hasLaptop });
    this.group.position.set(at[0], at[1] + (pose.lift ?? 0), at[2]);
    this.group.rotation.set(0, facing + this.#yaw, pose.sway ?? 0);
    this.#arms.forEach((arm, i) => {
      moveArm(arm, pose.arms[i] ?? pose.arms[0], seconds ? share : 1);
    });
    this.#head.rotation.set(
      pose.nod + (moment.isPlayerClose ? -0.04 : 0),
      limit(turnBetween(this.#yaw, turnToPlayer), LARGEST_HEAD_TURN) * 0.9 +
        0.06 * Math.sin(time * 0.7 + phase),
      0.03 * Math.sin(time * 0.9),
    );
    this.#moveMouth(isTalking, time);
  }

  #moveMouth(isTalking: boolean, time: number): void {
    if (!this.#mouth) return;
    const open = isTalking ? Math.abs(Math.sin(time * 13) * 0.6 + Math.sin(time * 21.7) * 0.4) : 0;
    this.#mouth.scale.y = 0.004 + 0.026 * open;
    this.#mouth.visible = open > 0.08;
  }
}

/** All figures of one builder share their shapes and materials. */
export function createSeminarFigures(tools: SeminarFigureTools): (look: SeminarLook) => SeminarFigure {
  const kit = createModelKit(tools.hasDetail);
  const createMouth = createMouthBuilder(kit.ball);
  return (look) => {
    const { belly = 0 } = look;
    const body = new Group();
    const parts = kit.parts();
    addLegs(parts, look);
    addTorso(parts, look);
    parts.addTo(body);
    const figure = new SeminarFigure(look, {
      body,
      head: createHead(kit, look),
      mouth: look.hasMovingMouth ? createMouth() : null,
      arms: [createArm(kit, look, 1), createArm(kit, look, -1)],
    });
    tools.addShadow(figure.group, 1.3 + belly * 0.4, 1.15 + belly * 0.3);
    tools.addToScene(figure.group);
    return figure;
  };
}
