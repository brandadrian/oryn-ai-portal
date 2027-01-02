import type { FootballContent } from '../../content/schemas/football';
import type { PitchFrame } from '../../domain/football/pitch-frame';
import {
  nearestInGoal,
  placeInGoal,
  shootingView,
  type GoalPlace,
  type PicturePoint,
} from '../../domain/football/shooting-view';
import type { Training, TrainingEvent } from '../../domain/football/training';
import type { Point } from '../../shared/geometry';
import { ShootingScreen } from '../../ui/football/shooting-screen';
import type { FootballWorld } from './football-world';

/** From the middle of the ball to the player: waiting beside it and at the moment of the shot. */
const WAITING = { x: 1.2, z: 0.6 };
const KICKING = { x: 0.45, z: 0.4 };
const RUN_UP_SECONDS = 0.2;
const KICK_SECONDS = 0.5;
/** Soon out of the way again, so that the flight of the ball is seen */
const STEP_BACK = { after: 0.2, seconds: 0.35 };
const KEY_PACE_M = 3.5;
const FIRST_TARGET: GoalPlace = { x: 0, y: 1.1 };
/** So long the last goal is seen before the normal game goes on. */
const SECONDS_AFTER_LAST_GOAL = 2.6;

/** The player takes part: one fixed view from behind the ball, a target in the goal and the shot. */
export class ShootingRound {
  readonly #content: FootballContent;
  readonly #world: FootballWorld;
  readonly #frame: PitchFrame;
  readonly #training: Training;
  readonly #screen: ShootingScreen;
  #target: GoalPlace = FIRST_TARGET;
  /** Seconds since the player has started the shot */
  #shotClock = Infinity;
  #secondsLeft = Infinity;
  #hasHitPost = false;

  constructor(content: FootballContent, world: FootballWorld, frame: PitchFrame, training: Training) {
    this.#content = content;
    this.#world = world;
    this.#frame = frame;
    this.#training = training;
    this.#screen = new ShootingScreen(content.shooting, {
      aim: (point) => {
        this.#aim(point);
      },
      shoot: (point) => {
        this.#startShot(point);
      },
      stop: () => {
        this.stop();
      },
    });
  }

  get isRunning(): boolean {
    return this.#screen.isOpen;
  }

  get target(): GoalPlace | null {
    return this.isRunning ? this.#target : null;
  }

  start(): void {
    this.#target = FIRST_TARGET;
    this.#shotClock = this.#secondsLeft = Infinity;
    this.#world.releaseControls();
    this.#screen.setOpen(true);
    this.#training.join();
    this.#world.mission.join();
  }

  /** The player stands at the pitch again and everything works as usual. */
  stop(): void {
    if (!this.isRunning) return;
    this.#screen.setOpen(false);
    this.#training.leave();
    this.#hold(WAITING);
    this.#world.releaseControls();
    this.#world.showView(null);
    this.#world.mission.leave();
  }

  /** The mission is done: the last goal is still seen, then the normal game goes on. */
  finish(): void {
    this.#secondsLeft = SECONDS_AFTER_LAST_GOAL;
    this.#screen.flash(this.#content.shooting.done);
  }

  /** Once per frame after the training has moved on. */
  update(seconds: number): void {
    if (!this.isRunning) return;
    this.#secondsLeft -= seconds;
    if (this.#secondsLeft <= 0) {
      this.stop();
      return;
    }
    const { right, up } = this.#screen.push;
    const way = KEY_PACE_M * seconds;
    if (this.#canAim)
      this.#target = nearestInGoal({ x: this.#target.x + right * way, y: this.#target.y + up * way });
    this.#moveShot(seconds);
    this.#showView();
  }

  /** Shows how a shot ended. */
  show(events: readonly TrainingEvent[]): void {
    const { results } = this.#content.shooting;
    if (events.includes('post')) this.#hasHitPost = true;
    if (events.includes('goal')) this.#screen.flash(results.goal);
    else if (events.includes('save')) this.#screen.flash(results.save);
    else if (events.includes('miss')) this.#screen.flash(this.#hasHitPost ? results.post : results.miss);
  }

  /** During the run-up and the flight the target stays where the shot goes. */
  get #canAim(): boolean {
    return this.#shotClock > RUN_UP_SECONDS && this.#training.step !== 'shot';
  }

  #aim(point: PicturePoint): void {
    if (this.#canAim) this.#target = placeInGoal(this.#view, point);
  }

  #startShot(point?: PicturePoint): void {
    if (point) this.#aim(point);
    if (!this.#training.canShoot || !this.#canAim || this.#secondsLeft < Infinity) return;
    this.#hasHitPost = false;
    this.#shotClock = 0;
  }

  /** A short run-up, the kick, and back to the place beside the ball. */
  #moveShot(seconds: number): void {
    const before = this.#shotClock;
    this.#shotClock += seconds;
    if (before < RUN_UP_SECONDS && this.#shotClock >= RUN_UP_SECONDS) this.#training.shoot(this.#target);
    const isRunningUp = this.#shotClock < RUN_UP_SECONDS;
    const back = Math.max(0, this.#shotClock - RUN_UP_SECONDS - STEP_BACK.after) / STEP_BACK.seconds;
    const share = isRunningUp ? this.#shotClock / RUN_UP_SECONDS : Math.max(0, 1 - back);
    this.#hold({
      x: WAITING.x + (KICKING.x - WAITING.x) * share,
      z: WAITING.z + (KICKING.z - WAITING.z) * share,
    });
    // The leg is in the middle of its swing when the ball leaves
    const kick = (this.#shotClock - RUN_UP_SECONDS) / KICK_SECONDS + 0.3;
    if (kick > 0 && before < KICK_SECONDS + RUN_UP_SECONDS) this.#world.showPlayerKick(Math.min(1, kick));
  }

  get #view() {
    return shootingView(this.#content.shotFrom, this.#screen.aspect);
  }

  #showView(): void {
    const view = this.#view;
    const { origin, facing } = this.#frame;
    this.#world.showView({
      ...this.#frame.toWorld(view),
      y: this.#world.groundAt(origin.x, origin.z) + view.y,
      pitch: view.pitch,
      yaw: facing,
      halfHeight: view.halfHeight,
    });
  }

  /** Nothing else moves the player meanwhile. */
  #hold({ x, z }: Point): void {
    const { shotFrom } = this.#content;
    const place = this.#frame.toWorld({ x: shotFrom.x + x, z: shotFrom.z + z });
    this.#world.holdPlayer(place, Math.PI + this.#frame.facing);
  }
}
