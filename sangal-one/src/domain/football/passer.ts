import { directionTo, distanceBetween, turnBetween, type Point } from '../../shared/geometry';
import { BALL_RADIUS, type Ball } from './ball';
import { Runner } from './runner';

const KICK_SECONDS = 0.5;
const FOOT_DISTANCE = 0.42;
const JOGGING = 4.2;
const DRIBBLING = 3.2;

/** The player who plays the passes and fetches the balls. */
export class Passer extends Runner {
  readonly home: Point;
  #kickClock = KICK_SECONDS;

  constructor(home: Point) {
    super(home, Math.PI);
    this.home = { ...home };
  }

  /** 0 to 1 while the leg swings through, otherwise `null`. */
  get kick(): number | null {
    return this.#kickClock < KICK_SECONDS ? this.#kickClock / KICK_SECONDS : null;
  }

  get foot(): Point {
    return this.ahead(FOOT_DISTANCE);
  }

  update(seconds: number): void {
    this.#kickClock += seconds;
  }

  startKick(): void {
    this.#kickClock = 0;
  }

  /** Runs to the usual place and then watches. Returns true when he is there. */
  goHome(lookAt: Point, seconds: number): boolean {
    const isHome = distanceBetween(this.place, this.home) < 0.25;
    if (isHome) this.stand(lookAt, seconds);
    else this.runTo(this.home, DRIBBLING, seconds);
    return isHome;
  }

  /** Returns true when the ball lies at his feet. */
  fetch(ball: Point, seconds: number): boolean {
    if (distanceBetween(this.place, ball) < FOOT_DISTANCE + 0.15) return true;
    this.runTo(ball, JOGGING, seconds);
    return false;
  }

  /** Keeps the ball at his feet. */
  lead(ball: Ball, seconds: number): void {
    const share = Math.min(1, seconds * 10);
    const { x, z } = ball.place;
    ball.carryTo({
      x: x + (this.foot.x - x) * share,
      y: BALL_RADIUS,
      z: z + (this.foot.z - z) * share,
    });
  }

  isLookingAt(target: Point): boolean {
    return Math.abs(turnBetween(this.direction, directionTo(this.place, target))) < 0.12;
  }
}
