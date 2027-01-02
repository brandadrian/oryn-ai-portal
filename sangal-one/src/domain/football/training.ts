import { distanceBetween, type Point } from '../../shared/geometry';
import { Ball, BALL_RADIUS, passVelocity, predictCrossing, shotVelocity } from './ball';
import { isInsideGoal, touchGoal } from './goal-frame';
import { Keeper } from './keeper';
import { Passer } from './passer';
import type { GoalPlace } from './shooting-view';

/** Somebody who walks across the pitch, `pace` in metres per second. */
export interface Walker extends Point {
  pace: number;
}

export type TrainingEvent = 'greeting' | 'passToPlayer' | 'save' | 'goal' | 'post' | 'miss';

export type TrainingStep =
  | 'atPasser'
  | 'toKeeper'
  | 'atKeeper'
  | 'toPasser'
  | 'toPlayer'
  | 'atPlayer'
  | 'shot'
  | 'afterShot'
  | 'keeperFetches'
  | 'passerFetches';

/** Where everybody stands, in metres from the middle of the goal line. */
export interface TrainingLayout {
  passer: Point;
  /** From here the player shoots. */
  shotFrom: Point;
  spareBalls: readonly Point[];
}

/** A pass this near is there. */
const ARRIVED_DISTANCE = 0.2;
const SHOT_SPEED = 17;
const LONGEST_SHOT = 4;
const PATIENCE_SECONDS = 9;
const NO_WALKER: Walker = { x: 1e6, z: 1e6, pace: 0 };
/** How long the two wait, alone and while the player takes part. */
const PAUSE = { beforePass: { alone: 1.1, playing: 0.3 }, afterShot: { alone: 1.9, playing: 0.8 } };
/** From here the ball is still worth a run. */
const FETCH_AREA = { halfWidth: 20, nearest: 1, farthest: 27 };

const isIn = ({ x, z }: Point, area: typeof FETCH_AREA): boolean =>
  Math.abs(x) < area.halfWidth && z > area.nearest && z < area.farthest;

/**
 * Passing and shooting practice with a goalkeeper: the ball wanders between passer and keeper.
 * For a player who takes part it comes to the spot for the shot and waits there.
 */
export class Training {
  readonly keeper: Keeper;
  readonly passer: Passer;
  readonly balls: readonly Ball[];
  /** The ball in play. */
  ball: Ball;
  readonly tally: Record<TrainingEvent | 'shot', number> = {
    greeting: 0,
    passToPlayer: 0,
    shot: 0,
    save: 0,
    goal: 0,
    post: 0,
    miss: 0,
  };
  step: TrainingStep = 'atPasser';
  #layout: TrainingLayout;
  #random: () => number;
  #isBlocked: (place: Point) => boolean;
  #clock = 0;
  #events: TrainingEvent[] = [];
  #walker = NO_WALKER;
  #hasOutcome = false;
  #isPlaying = false;
  #joined = false;

  constructor(
    layout: TrainingLayout,
    random = Math.random,
    isBlocked: (place: Point) => boolean = () => false,
  ) {
    this.#layout = layout;
    this.#random = random;
    this.#isBlocked = isBlocked;
    this.keeper = new Keeper(random);
    this.passer = new Passer(layout.passer);
    this.ball = new Ball(this.passer.foot);
    this.balls = [this.ball, ...layout.spareBalls.map((place) => new Ball(place))];
  }

  /** True while the player takes part. */
  get isPlaying(): boolean {
    return this.#isPlaying;
  }

  /** True while the ball lies ready for the shot. */
  get canShoot(): boolean {
    return this.#isPlaying && this.step === 'atPlayer';
  }

  /** The player takes part from now on. The passer has the ball, so the first pass comes at once. */
  join(): void {
    this.#isPlaying = true;
    this.keeper.isHolding = false;
    Object.assign(this.passer.place, this.passer.home);
    const { x, z } = this.passer.foot;
    this.ball.carryTo({ x, y: BALL_RADIUS, z });
    this.#go('atPasser');
    this.#joined = true;
  }

  /** The two practise alone again. */
  leave(): void {
    this.#isPlaying = false;
    if (this.step === 'atPlayer' || this.step === 'toPlayer') this.#go('passerFetches');
  }

  /** Shoots at a place in the goal. Returns false while no ball is ready. */
  shoot(target: GoalPlace): boolean {
    if (!this.canShoot) return false;
    const { ball } = this;
    ball.kick(shotVelocity(ball.place, { ...target, z: 0 }, SHOT_SPEED));
    this.keeper.react(predictCrossing(ball, this.keeper.place.z));
    this.#hasOutcome = false;
    this.#go('shot');
    this.tally.shot++;
    return true;
  }

  /** Moves everything on and tells what happened. `walker` is a player who walks between the balls. */
  update(seconds: number, walker: Walker | null): TrainingEvent[] {
    this.#events = [];
    this.#clock += seconds;
    this.#walker = walker ?? NO_WALKER;
    if (this.#joined) this.#tell('greeting');
    this.#joined = false;
    this.#moveBalls(seconds);
    this.#moveKeeper(seconds);
    this.passer.update(seconds);
    this.#steps[this.step](seconds);
    return this.#events;
  }

  readonly #steps: Record<TrainingStep, (seconds: number) => void> = {
    atPasser: (seconds) => {
      this.#waitAtPasser(seconds);
    },
    toKeeper: () => {
      if (this.ball.place.z < this.keeper.place.z + 0.5) this.#giveToKeeper();
      else if (!this.ball.isMoving) this.#go('passerFetches');
    },
    atKeeper: () => {
      if (this.#clock > 1.3 && !this.keeper.dive) this.#rollOut();
    },
    toPasser: (seconds) => {
      const isHome = this.passer.goHome(this.ball.place, seconds);
      if (distanceBetween(this.ball.place, this.passer.place) < 0.75 && isHome) this.#go('atPasser');
      else if (!this.ball.isMoving || this.#clock > PATIENCE_SECONDS) this.#go('passerFetches');
    },
    toPlayer: (seconds) => {
      this.passer.goHome(this.ball.place, seconds);
      const isThere = distanceBetween(this.ball.place, this.#layout.shotFrom) < ARRIVED_DISTANCE;
      if (isThere || !this.ball.isMoving || this.#clock > PATIENCE_SECONDS) this.#layReady();
    },
    atPlayer: (seconds) => {
      this.passer.goHome(this.ball.place, seconds);
    },
    shot: (seconds) => {
      this.passer.goHome(this.ball.place, seconds);
      const isOver = !this.ball.isMoving || this.ball.place.z < -0.4 || this.#clock > LONGEST_SHOT;
      if (isOver) this.#finishShot('miss');
    },
    afterShot: (seconds) => {
      this.passer.goHome(this.ball.place, seconds);
      if (this.#isPlaying) {
        if (this.#clock > PAUSE.afterShot.playing) this.#takeNextBall();
      } else if (this.#clock > PAUSE.afterShot.alone && !this.keeper.dive) this.#bringBallBack();
    },
    keeperFetches: (seconds) => {
      const target = { x: this.ball.place.x, z: Math.max(-1.45, this.ball.place.z) };
      const hasBall = this.keeper.runTo(target, 2.6, seconds);
      if (hasBall || distanceBetween(this.keeper.place, this.ball.place) < 0.45) this.#giveToKeeper();
    },
    passerFetches: (seconds) => {
      const isLost = !isIn(this.ball.place, FETCH_AREA) || this.#clock > PATIENCE_SECONDS;
      if (isLost) this.#takeSpareBall();
      else if (this.passer.fetch(this.ball.place, seconds)) this.#go('atPasser');
    },
  };

  #go(step: TrainingStep): void {
    this.step = step;
    this.#clock = 0;
  }

  #tell(event: TrainingEvent): void {
    this.tally[event]++;
    this.#events.push(event);
  }

  #moveBalls(seconds: number): void {
    for (const ball of this.balls) {
      const isActive = ball === this.ball;
      ball.advance(seconds, (moved, before) => {
        const contact = touchGoal(moved, before);
        if (!isActive || this.step !== 'shot') return;
        if (contact === 'wood') this.#tell('post');
        if (contact === 'goal') this.#finishShot('goal');
        const { z } = this.keeper.place;
        if (before.z > z && moved.place.z <= z) this.#letKeeperSave();
      });
      if (ball.isMoving && this.#isBlocked(ball.place)) {
        ball.kick({ x: -ball.velocity.x * 0.4, y: ball.velocity.y, z: -ball.velocity.z * 0.4 });
      }
      if (!isActive) this.#nudge(ball);
    }
  }

  /** Balls lying around roll away when the walker walks into them. */
  #nudge(ball: Ball): void {
    const distance = distanceBetween(ball.place, this.#walker);
    if (distance > 0.45 || distance === 0 || this.#walker.pace < 0.5) return;
    const speed = 1.2 * this.#walker.pace;
    const { x, z } = this.#walker;
    ball.kick({
      x: ((ball.place.x - x) / distance) * speed,
      y: 0,
      z: ((ball.place.z - z) / distance) * speed,
    });
  }

  #moveKeeper(seconds: number): void {
    const { keeper, ball } = this;
    if (!keeper.updateDive(seconds) && this.step !== 'keeperFetches') keeper.guard(ball.place, seconds);
    if (keeper.isHolding) ball.carryTo(keeper.gloves);
  }

  #waitAtPasser(seconds: number): void {
    const isPlaying = this.#isPlaying;
    const target = isPlaying ? this.#layout.shotFrom : this.keeper.place;
    const isHome = this.passer.goHome(target, seconds);
    this.passer.lead(this.ball, seconds);
    const pause = isPlaying ? PAUSE.beforePass.playing : PAUSE.beforePass.alone;
    if (!isHome || this.#clock < pause || !this.passer.isLookingAt(target)) return;
    this.passer.startKick();
    this.ball.kick(passVelocity(this.ball.place, target, isPlaying ? 1.4 : 2.5));
    this.#go(isPlaying ? 'toPlayer' : 'toKeeper');
    if (isPlaying) this.#tell('passToPlayer');
  }

  #giveToKeeper(): void {
    this.keeper.isHolding = true;
    this.#go('atKeeper');
  }

  #rollOut(): void {
    this.keeper.isHolding = false;
    const { x, z } = this.keeper.ahead(0.5);
    this.ball.carryTo({ x, y: BALL_RADIUS, z });
    this.ball.kick(passVelocity(this.ball.place, this.passer.home, 1.6));
    this.#go('toPasser');
  }

  #layReady(): void {
    this.ball.carryTo({ ...this.#layout.shotFrom, y: BALL_RADIUS });
    this.#go('atPlayer');
  }

  #letKeeperSave(): void {
    const save = this.keeper.dive?.save;
    if (!save || this.#hasOutcome) return;
    if (save === 'catch') this.keeper.isHolding = true;
    else {
      const { side } = this.keeper.dive ?? { side: 1 };
      this.ball.kick({ x: side * (1.5 + 2 * this.#random()), y: 1.5, z: 3.5 + 2.5 * this.#random() });
    }
    this.#finishShot('save');
  }

  #finishShot(outcome: 'goal' | 'save' | 'miss'): void {
    if (this.#hasOutcome) return;
    this.#hasOutcome = true;
    this.#tell(outcome);
    this.#go('afterShot');
  }

  #bringBallBack(): void {
    if (this.keeper.isHolding) this.#go('atKeeper');
    else if (isInsideGoal(this.ball.place)) this.#go('keeperFetches');
    else this.#go('passerFetches');
  }

  /** While the player takes part nobody fetches balls: the passer has enough of them beside him. */
  #takeNextBall(): void {
    const { keeper } = this;
    if (keeper.isHolding) {
      keeper.isHolding = false;
      this.ball.kick({ x: -4, y: 2.5, z: 3 });
    }
    this.ball = this.#nextBall();
    const { x, z } = this.passer.foot;
    this.ball.carryTo({ x, y: BALL_RADIUS, z });
    this.#go('atPasser');
  }

  #nextBall(): Ball {
    return this.balls[(this.balls.indexOf(this.ball) + 1) % this.balls.length] ?? this.ball;
  }

  /** The ball is too far away, so the next one comes from the pile. After a round the lost ones are back there. */
  #takeSpareBall(): void {
    this.ball = this.#nextBall();
    const next = this.balls.indexOf(this.ball);
    const pile = this.#layout.spareBalls;
    const { x, z } = pile[next % pile.length] ?? this.passer.foot;
    if (!isIn(this.ball.place, FETCH_AREA)) this.ball.carryTo({ x, y: BALL_RADIUS, z });
    this.#go('passerFetches');
  }
}
