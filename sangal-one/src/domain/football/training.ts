import { distanceBetween, type Point } from '../../shared/geometry';
import { aimShot, shotSpeed, type FootballPlayer } from './aim';
import { Ball, BALL_RADIUS, passVelocity, predictCrossing, shotVelocity, type Place3 } from './ball';
import { isInsideGoal, touchGoal } from './goal-frame';
import { Keeper } from './keeper';
import { Passer } from './passer';

export type TrainingEvent =
  'greeting' | 'passToPlayer' | 'passReceived' | 'shot' | 'save' | 'goal' | 'post' | 'miss';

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
  spareBalls: readonly Point[];
}

const NOTICE_DISTANCE = 13;
const FORGET_DISTANCE = 32;
/** The ball stops in front of the player, and can be shot from this far. */
const TOUCH_DISTANCE = 1.1;
const SHOOTING_DISTANCE = 2;
const LOST_DISTANCE = 7;
const LONGEST_SHOT = 4;
const PATIENCE_SECONDS = 9;
const NO_PLAYER: FootballPlayer = { x: 1e6, z: 1e6, direction: 0, pace: 0 };
/** From here the ball is still worth a run. */
const FETCH_AREA = { halfWidth: 20, nearest: 1, farthest: 27 };
const PLAY_AREA = { halfWidth: 15, nearest: 4, farthest: 24 };

const isIn = ({ x, z }: Point, area: typeof FETCH_AREA): boolean =>
  Math.abs(x) < area.halfWidth && z > area.nearest && z < area.farthest;

/**
 * Passing and shooting practice with a goalkeeper: the ball wanders between passer and keeper.
 * A player who has joined gets it, and it waits there until the player shoots.
 */
export class Training {
  readonly keeper: Keeper;
  readonly passer: Passer;
  readonly balls: readonly Ball[];
  /** The ball in play. */
  ball: Ball;
  readonly tally: Record<TrainingEvent, number> = {
    greeting: 0,
    passToPlayer: 0,
    passReceived: 0,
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
  #player = NO_PLAYER;
  #hasGreeted = false;
  #hasOutcome = false;
  #isPlaying = false;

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

  /** True while the ball lies in front of the player. */
  get canShoot(): boolean {
    return (
      this.#isPlaying &&
      this.step === 'atPlayer' &&
      distanceBetween(this.ball.place, this.#player) < SHOOTING_DISTANCE
    );
  }

  /** The player takes part from now on. The passer has the ball, so the first pass comes at once. */
  join(): void {
    this.#isPlaying = true;
    this.#hasGreeted = true;
    this.keeper.isHolding = false;
    Object.assign(this.passer.place, this.passer.home);
    const { x, z } = this.passer.foot;
    this.ball.carryTo({ x, y: BALL_RADIUS, z });
    this.#go('atPasser');
  }

  /** The two practise alone again. */
  leave(): void {
    this.#isPlaying = false;
    if (this.step === 'atPlayer' || this.step === 'toPlayer') this.#go('passerFetches');
  }

  /** The only way a ball of the player is shot. Returns false if there is none to shoot. */
  shoot(): boolean {
    if (!this.canShoot) return false;
    this.#shoot();
    return true;
  }

  /** Moves everything on and tells what happened. Without a player the two practise alone. */
  update(seconds: number, player: FootballPlayer | null): TrainingEvent[] {
    this.#events = [];
    this.#clock += seconds;
    this.#player = player ?? NO_PLAYER;
    this.#greet();
    this.#moveBalls(seconds);
    this.#moveKeeper(seconds);
    this.passer.update(seconds);
    this.#steps[this.step](seconds);
    this.#letPlayerTouch();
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
      const isPlayerGone =
        distanceBetween(this.ball.place, this.#player) > LOST_DISTANCE && !this.ball.isMoving;
      if (isPlayerGone || this.#clock > PATIENCE_SECONDS) this.#go('passerFetches');
    },
    atPlayer: (seconds) => {
      this.passer.goHome(this.ball.place, seconds);
      if (distanceBetween(this.ball.place, this.#player) > LOST_DISTANCE) this.#go('passerFetches');
    },
    shot: (seconds) => {
      this.passer.goHome(this.ball.place, seconds);
      const isOver = !this.ball.isMoving || this.ball.place.z < -0.4 || this.#clock > LONGEST_SHOT;
      if (isOver) this.#finishShot('miss');
    },
    afterShot: (seconds) => {
      this.passer.goHome(this.ball.place, seconds);
      if (this.#clock > 1.9 && !this.keeper.dive) this.#bringBallBack();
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

  #greet(): void {
    const distance = Math.min(
      distanceBetween(this.#player, this.passer.place),
      distanceBetween(this.#player, this.keeper.place),
    );
    if (distance > FORGET_DISTANCE) this.#hasGreeted = false;
    if (this.#hasGreeted || distance > NOTICE_DISTANCE) return;
    this.#hasGreeted = true;
    this.#tell('greeting');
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

  /** Balls lying around roll away when the player walks into them. */
  #nudge(ball: Ball): void {
    const distance = distanceBetween(ball.place, this.#player);
    if (distance > 0.45 || distance === 0 || this.#player.pace < 0.5) return;
    const speed = 1.2 * this.#player.pace;
    const { x, z } = this.#player;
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
    const isPlayerReady = this.#isPlaying && isIn(this.#player, PLAY_AREA);
    const target = isPlayerReady ? this.#player : this.keeper.place;
    const isHome = this.passer.goHome(target, seconds);
    this.passer.lead(this.ball, seconds);
    if (!isHome || this.#clock < 1.1 || !this.passer.isLookingAt(target)) return;
    this.passer.startKick();
    this.ball.kick(passVelocity(this.ball.place, target, isPlayerReady ? 1.4 : 2.5));
    this.#go(isPlayerReady ? 'toPlayer' : 'toKeeper');
    if (isPlayerReady) this.#tell('passToPlayer');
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

  /** A pass stops in front of the player and waits there. */
  #letPlayerTouch(): void {
    const { ball } = this;
    if (this.step !== 'toPlayer' || distanceBetween(ball.place, this.#player) > TOUCH_DISTANCE) return;
    ball.carryTo({ ...ball.place, y: BALL_RADIUS });
    this.#go('atPlayer');
    this.#tell('passReceived');
  }

  #shoot(): void {
    const { ball } = this;
    const from: Place3 = { ...ball.place };
    ball.kick(shotVelocity(from, aimShot(this.#player, from, this.#random), shotSpeed(this.#player.pace)));
    this.keeper.react(predictCrossing(ball, this.keeper.place.z));
    this.#hasOutcome = false;
    this.#go('shot');
    this.#tell('shot');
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
    else if (this.#isPlaying) this.#takeSpareBall();
    else if (isInsideGoal(this.ball.place)) this.#go('keeperFetches');
    else this.#go('passerFetches');
  }

  /** The ball is too far away, so the next one comes from the pile. After a round the lost ones are back there. */
  #takeSpareBall(): void {
    const next = (this.balls.indexOf(this.ball) + 1) % this.balls.length;
    this.ball = this.balls[next] ?? this.ball;
    const pile = this.#layout.spareBalls;
    const { x, z } = pile[next % pile.length] ?? this.passer.foot;
    if (!isIn(this.ball.place, FETCH_AREA)) this.ball.carryTo({ x, y: BALL_RADIUS, z });
    this.#go('passerFetches');
  }
}
