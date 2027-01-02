import type { Crossing, Place3 } from './ball';
import { GOAL } from './goal-frame';
import { Runner } from './runner';

/** From the feet to the gloves with the arms stretched. */
export const KEEPER_REACH = 1.95;
const LINE = 0.6;
const REACTION_SECONDS = 0.18;
const STANDING_REACH = 0.8;
const LYING_SECONDS = 0.6;
const GETTING_UP_SECONDS = 0.5;
const SAVE_CHANCE = { straight: 0.95, perMetre: 0.22, highBall: 0.15 };
const SURE_CATCH = 1.1;

export type SaveKind = 'catch' | 'parry';

/** One reaction to a shot: how far the body leans and moves until the ball is there. */
export interface Dive {
  /** -1 or 1, the side the keeper falls to. */
  side: number;
  /** Lean of the body when the ball arrives, 0 upright, a quarter turn lying. */
  lean: number;
  /** Sideways way of the feet. */
  shift: number;
  /** Height of the gloves. */
  height: number;
  seconds: number;
  save: SaveKind | null;
}

const isOnTarget = ({ x, y }: Crossing): boolean => Math.abs(x) < GOAL.halfWidth && y < GOAL.height;

/** The goalkeeper's feet, jumps and decisions. */
export class Keeper extends Runner {
  dive: Dive | null = null;
  isHolding = false;
  #clock = 0;
  #fromX = 0;
  #random: () => number;

  constructor(random: () => number) {
    super({ x: 0, z: LINE }, 0);
    this.#random = random;
  }

  /** 0 standing, 1 stretched towards the ball. */
  get stretch(): number {
    if (!this.dive) return 0;
    const { seconds } = this.dive;
    const reaching = (this.#clock - REACTION_SECONDS) / Math.max(0.1, seconds - REACTION_SECONDS);
    if (reaching < 1) return Math.max(0, reaching);
    const gettingUp = (this.#clock - seconds - LYING_SECONDS) / GETTING_UP_SECONDS;
    return 1 - Math.max(0, Math.min(1, gettingUp));
  }

  /** Decides what to do about a shot. `null`: it does not come near the goal. */
  react(crossing: Crossing | null): void {
    if (this.dive || !crossing || !isOnTarget(crossing)) return;
    const distance = Math.abs(crossing.x - this.place.x);
    const save = this.#decide(crossing, distance);
    // A missed ball passes the gloves visibly
    const way = save ? distance : distance * 0.7;
    const isDiving = distance > STANDING_REACH;
    const lean = isDiving ? Math.acos(Math.min(0.95, Math.max(0.06, crossing.y / KEEPER_REACH))) : 0;
    this.dive = {
      side: Math.sign(crossing.x - this.place.x) || 1,
      lean,
      shift: isDiving ? Math.max(-0.9, way - KEEPER_REACH * Math.sin(lean)) : way,
      height: crossing.y,
      seconds: crossing.seconds,
      save,
    };
    this.#clock = 0;
    this.#fromX = this.place.x;
  }

  /** Moves a running dive on. Returns false when the keeper is back on his feet. */
  updateDive(seconds: number): boolean {
    if (!this.dive) return false;
    this.#clock += seconds;
    this.speed = 0;
    const { side, shift } = this.dive;
    const share = this.#clock < this.dive.seconds ? this.stretch : 1;
    this.place.x = this.#fromX + side * shift * share;
    if (this.#clock < this.dive.seconds + LYING_SECONDS + GETTING_UP_SECONDS) return true;
    this.dive = null;
    return false;
  }

  /** Follows the ball a little to the side, as keepers do. */
  guard(ball: Place3, seconds: number): void {
    const wanted = { x: Math.max(-1.2, Math.min(1.2, ball.x * 0.16)), z: LINE };
    if (Math.hypot(wanted.x - this.place.x, wanted.z - this.place.z) > 0.25) this.runTo(wanted, 2.4, seconds);
    else this.stand(ball, seconds);
  }

  /** Where a held ball is: in the stretched gloves during a dive, otherwise in front of the chest. */
  get gloves(): Place3 {
    const { x, z } = this.ahead(0.34);
    if (!this.dive) return { x, y: 1.12, z };
    const { side, height } = this.dive;
    const lean = this.dive.lean * this.stretch;
    if (lean < 0.3) return { x, y: 1.12 + (Math.max(0.3, height) - 1.12) * this.stretch, z };
    return {
      x: this.place.x + side * KEEPER_REACH * Math.sin(lean),
      y: KEEPER_REACH * Math.cos(lean) + 0.2 * Math.sin(lean),
      z: this.place.z + 0.1,
    };
  }

  #decide({ y, seconds }: Crossing, distance: number): SaveKind | null {
    const needed = REACTION_SECONDS + Math.max(0, distance - STANDING_REACH) / 4.6;
    const { straight, perMetre, highBall } = SAVE_CHANCE;
    const chance = straight - perMetre * distance - (y > 1.6 ? highBall : 0);
    if (needed > seconds || this.#random() > chance) return null;
    return distance < SURE_CATCH || this.#random() < 0.35 ? 'catch' : 'parry';
  }
}
