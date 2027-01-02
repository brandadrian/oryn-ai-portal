import type { Point } from '../../shared/geometry';

/** A place above the ground, `y` in metres from the grass. */
export interface Place3 extends Point {
  y: number;
}

export const BALL_RADIUS = 0.11;
const GRAVITY = 9.81;
const ROLLING_BRAKE = 1.5;
const BOUNCE = 0.55;
const BOUNCE_GRIP = 0.85;
const LOWEST_BOUNCE_SPEED = 0.7;
const REST_SPEED = 0.06;
/** Short enough that even a hard shot does not jump over a post or the net. */
const STEP_SECONDS = 1 / 240;

/** Called after every small step with the place before it, so that goals and walls can react. */
export type BallContact = (ball: Ball, before: Place3) => void;

/** A football that flies, bounces and rolls out on grass. */
export class Ball {
  place: Place3;
  velocity: Place3 = { x: 0, y: 0, z: 0 };

  constructor({ x, z }: Point) {
    this.place = { x, y: BALL_RADIUS, z };
  }

  get speed(): number {
    return Math.hypot(this.velocity.x, this.velocity.y, this.velocity.z);
  }

  get isMoving(): boolean {
    return this.speed > 0 || this.place.y > BALL_RADIUS;
  }

  kick(velocity: Place3): void {
    this.velocity = { ...velocity };
  }

  /** Somebody holds or leads the ball. */
  carryTo({ x, y, z }: Place3): void {
    this.place = { x, y, z };
    this.velocity = { x: 0, y: 0, z: 0 };
  }

  advance(seconds: number, contact?: BallContact): void {
    for (let left = seconds; left > 1e-9 && this.isMoving; left -= STEP_SECONDS) {
      const before = { ...this.place };
      this.#step(Math.min(left, STEP_SECONDS));
      contact?.(this, before);
    }
  }

  #step(seconds: number): void {
    const { place, velocity } = this;
    const isRolling = place.y <= BALL_RADIUS && velocity.y <= 0;
    if (isRolling) this.#roll(seconds);
    else velocity.y -= GRAVITY * seconds;
    place.x += velocity.x * seconds;
    place.y += velocity.y * seconds;
    place.z += velocity.z * seconds;
    if (!isRolling && place.y <= BALL_RADIUS) this.#bounce();
  }

  #roll(seconds: number): void {
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    const next = speed - ROLLING_BRAKE * seconds;
    const share = next < REST_SPEED ? 0 : next / speed;
    this.velocity = { x: this.velocity.x * share, y: 0, z: this.velocity.z * share };
  }

  #bounce(): void {
    const { velocity } = this;
    this.place.y = BALL_RADIUS;
    velocity.y = velocity.y < -LOWEST_BOUNCE_SPEED ? -velocity.y * BOUNCE : 0;
    velocity.x *= BOUNCE_GRIP;
    velocity.z *= BOUNCE_GRIP;
  }
}

/** A flat pass that still has `arrivalSpeed` when it reaches the target. */
export function passVelocity(from: Point, to: Point, arrivalSpeed: number): Place3 {
  const distance = Math.hypot(to.x - from.x, to.z - from.z);
  if (distance === 0) return { x: 0, y: 0, z: 0 };
  const share = Math.sqrt(arrivalSpeed ** 2 + 2 * ROLLING_BRAKE * distance) / distance;
  return { x: (to.x - from.x) * share, y: 0, z: (to.z - from.z) * share };
}

/** A shot that flies through the target. `speed` counts along the ground. */
export function shotVelocity(from: Place3, to: Place3, speed: number): Place3 {
  const seconds = Math.max(0.05, Math.hypot(to.x - from.x, to.z - from.z) / speed);
  return {
    x: (to.x - from.x) / seconds,
    y: (to.y - from.y) / seconds + (GRAVITY * seconds) / 2,
    z: (to.z - from.z) / seconds,
  };
}

export interface Crossing {
  x: number;
  y: number;
  seconds: number;
}

/** Where and when a ball coming towards the goal passes the line at depth `z`. */
export function predictCrossing(ball: Ball, z: number, longest = 3): Crossing | null {
  const copy = new Ball(ball.place);
  copy.place.y = ball.place.y;
  copy.kick(ball.velocity);
  for (let seconds = 0; seconds < longest && copy.isMoving; seconds += STEP_SECONDS) {
    if (copy.place.z <= z) return { x: copy.place.x, y: copy.place.y, seconds };
    copy.advance(STEP_SECONDS);
  }
  return null;
}
