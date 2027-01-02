import { turnBetween } from '../../shared/geometry';

/** Metres per second */
const JUMP_SPEED = 4.4;
const GRAVITY = 13;
const RUNNING_FROM = 5;
const WALKING_FROM = 0.2;
/** Steps per metre, and how far arms and legs swing */
const STEPS = { walking: 2.5, running: 1.9 };
const SWING = { standing: 0, walking: 0.52, running: 0.85 };
/** How fast the figure changes between standing, walking and running, and turns around */
const EASE = 10;

const swingAt = (speed: number): number => {
  if (speed > RUNNING_FROM) return SWING.running;
  return speed > WALKING_FROM ? SWING.walking : SWING.standing;
};

/** Steps, jumps and turns of the figure of the player. */
export class HeroSteps {
  #hop = 0;
  #hopSpeed = 0;
  #stride = 0;
  #swing = 0;
  #turn = 0;

  /** Height above the ground while jumping */
  get hop(): number {
    return this.#hop;
  }

  /** Where the legs are in their cycle */
  get stride(): number {
    return this.#stride;
  }

  /** How far arms and legs swing, 0 while standing */
  get swing(): number {
    return this.#swing;
  }

  /** Turn of the figure against the direction of view */
  get turn(): number {
    return this.#turn;
  }

  jump(): void {
    if (!this.#hop) this.#hopSpeed = JUMP_SPEED;
  }

  /** Ends a jump at once, for example in a vehicle. */
  land(): void {
    this.#hop = this.#hopSpeed = 0;
  }

  /** `walked` is the way since the last picture in metres, `facing` the direction against the view. */
  advance(dt: number, walked: number, facing: number): void {
    this.#hop += this.#hopSpeed * dt;
    this.#hopSpeed -= GRAVITY * dt;
    if (this.#hop <= 0) this.land();
    const speed = dt ? walked / dt : 0;
    const ease = Math.min(1, dt * EASE);
    this.#stride += walked * (speed > RUNNING_FROM ? STEPS.running : STEPS.walking);
    this.#swing += (swingAt(speed) - this.#swing) * ease;
    this.#turn += turnBetween(this.#turn, facing) * ease;
  }
}
