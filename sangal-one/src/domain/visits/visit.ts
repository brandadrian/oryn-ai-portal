import type { VisitSettings } from '../../content/schemas/phone';
import { directionTo, distanceBetween, turnBetween, type Point } from '../../shared/geometry';

export type VisitState = 'coming' | 'staying' | 'leaving' | 'gone';
export type VisitEvent = 'arrived' | 'farewell' | 'gone';

/** What a visitor needs to know about the surroundings. */
export interface VisitSurroundings {
  player: Point & { isDriving: boolean };
  /** The way to the player, empty if there is none. */
  pathToPlayer: (from: Point) => Point[];
  isLineFree: (from: Point, to: Point) => boolean;
  canStandAt: (place: Point, from: Point) => boolean;
  isSeen: (place: Point) => boolean;
  /** A place near the player that nobody sees, or null. */
  hiddenPlace: () => Point | null;
}

const PLAN_INTERVAL = 0.7;
const TURN_RATE = 7;
const LOST_DISTANCE = 34;
const STUCK_SECONDS = 3;
/** After this time the visitor appears again even if somebody looks. */
const LONGEST_WALK = 18;
const FOLLOW_DISTANCE = 5;
const PARTING_DISTANCE = 70;
const SLOW_DOWN_DISTANCE = 4;
const LONGEST_DEPARTURE = 25;
const SHORTEST_DEPARTURE = 3;
const WAYPOINTS_AHEAD = 16;
const DETOURS = [0, 0.6, -0.6, 1.2, -1.2];

/** Somebody who was called: comes to the player, stays for a while, follows a little and leaves again. */
export class Visit {
  readonly place: Point;
  direction: number;
  speed = 0;
  #settings: VisitSettings;
  #state: VisitState = 'coming';
  #secondsInState = 0;
  #secondsToPlan = 0;
  #stuckSeconds = 0;
  #path: Point[] = [];
  #isFollowing = true;

  constructor(start: Point, direction: number, settings: VisitSettings) {
    this.place = { x: start.x, z: start.z };
    this.direction = direction;
    this.#settings = settings;
  }

  get state(): VisitState {
    return this.#state;
  }

  update(seconds: number, around: VisitSurroundings): VisitEvent | null {
    this.#secondsInState += seconds;
    this.#secondsToPlan -= seconds;
    if (this.#state === 'coming') return this.#come(seconds, around);
    if (this.#state === 'staying') return this.#stay(seconds, around);
    if (this.#state === 'leaving') return this.#leave(seconds, around);
    return null;
  }

  sendAway(): void {
    if (this.#state === 'coming' || this.#state === 'staying') this.#enter('leaving');
  }

  #come(seconds: number, around: VisitSurroundings): VisitEvent | null {
    const distance = distanceBetween(this.place, around.player);
    if (distance <= this.#settings.stopDistance && !around.player.isDriving) {
      this.#enter('staying');
      return 'arrived';
    }
    const isLost =
      distance > LOST_DISTANCE || this.#stuckSeconds > STUCK_SECONDS || this.#secondsInState > LONGEST_WALK;
    if (isLost) this.#startAgain(around);
    this.#walkToPlayer(seconds, distance, around);
    return null;
  }

  #stay(seconds: number, around: VisitSurroundings): VisitEvent | null {
    const distance = distanceBetween(this.place, around.player);
    if (distance > PARTING_DISTANCE) return this.#vanish();
    if (this.#secondsInState > this.#settings.staySeconds) {
      this.#enter('leaving');
      return 'farewell';
    }
    if (distance > FOLLOW_DISTANCE) this.#isFollowing = true;
    else if (distance <= this.#settings.stopDistance) this.#isFollowing = false;
    if (this.#isFollowing) this.#walkToPlayer(seconds, distance, around);
    else {
      this.speed = 0;
      this.#turnTowards(around.player, seconds);
    }
    return null;
  }

  #leave(seconds: number, around: VisitSurroundings): VisitEvent | null {
    const isHidden = this.#secondsInState > SHORTEST_DEPARTURE && !around.isSeen(this.place);
    if (isHidden || this.#secondsInState > LONGEST_DEPARTURE) return this.#vanish();
    if (this.#path.length === 0) {
      const target = around.hiddenPlace();
      if (target) this.#path = around.pathToPlayer(target).reverse();
    }
    this.#followPath(this.#settings.speed * 0.6, seconds, around);
    return null;
  }

  #walkToPlayer(seconds: number, distance: number, around: VisitSurroundings): void {
    if (this.#secondsToPlan <= 0) {
      this.#secondsToPlan = PLAN_INTERVAL;
      this.#path = around.pathToPlayer(this.place);
      if (this.#path.length === 0) this.#path = [{ x: around.player.x, z: around.player.z }];
    }
    const share = Math.min(1, distance / SLOW_DOWN_DISTANCE);
    this.#followPath(this.#settings.speed * (0.4 + 0.6 * share), seconds, around);
  }

  #followPath(topSpeed: number, seconds: number, around: VisitSurroundings): void {
    this.#dropReachedWaypoints(around);
    const target = this.#path[0];
    if (!target) {
      this.speed = 0;
      return;
    }
    const before = { ...this.place };
    this.#turnTowards(target, seconds);
    const turn = Math.abs(turnBetween(this.direction, directionTo(this.place, target)));
    this.#step(target, topSpeed * Math.max(0.25, Math.cos(turn)) * seconds, around);
    const moved = distanceBetween(before, this.place);
    this.speed = seconds > 0 ? moved / seconds : 0;
    this.#stuckSeconds = this.speed < 0.2 ? this.#stuckSeconds + seconds : 0;
  }

  /** Goes straight to the farthest point of the path that is not behind a corner. */
  #dropReachedWaypoints(around: VisitSurroundings): void {
    const last = this.#path.length - 1;
    for (let i = Math.min(last, WAYPOINTS_AHEAD); i > 0; i--) {
      const waypoint = this.#path[i];
      if (waypoint && around.isLineFree(this.place, waypoint)) {
        this.#path.splice(0, i);
        break;
      }
    }
    while (this.#path[0] && distanceBetween(this.place, this.#path[0]) < 0.35) this.#path.shift();
  }

  #step(target: Point, length: number, around: VisitSurroundings): void {
    const step = Math.min(length, distanceBetween(this.place, target));
    const straight = directionTo(this.place, target);
    for (const detour of DETOURS) {
      const next = {
        x: this.place.x + Math.sin(straight + detour) * step,
        z: this.place.z + Math.cos(straight + detour) * step,
      };
      if (!around.canStandAt(next, this.place)) continue;
      this.place.x = next.x;
      this.place.z = next.z;
      return;
    }
  }

  /** Too far away or stuck: appears again nearer to the player, where nobody looks. */
  #startAgain(around: VisitSurroundings): void {
    const isOverdue = this.#secondsInState > LONGEST_WALK;
    if (around.player.isDriving || (around.isSeen(this.place) && !isOverdue)) return;
    const place = around.hiddenPlace();
    if (!place) return;
    Object.assign(this.place, place);
    this.#secondsInState = 0;
    this.#path = [];
    this.#secondsToPlan = 0;
    this.#stuckSeconds = 0;
  }

  #turnTowards(target: Point, seconds: number): void {
    const turn = turnBetween(this.direction, directionTo(this.place, target));
    this.direction += turn * Math.min(1, seconds * TURN_RATE);
  }

  #enter(state: VisitState): void {
    this.#state = state;
    this.#secondsInState = 0;
    this.#path = [];
    this.#isFollowing = false;
    this.speed = 0;
  }

  #vanish(): VisitEvent {
    this.#enter('gone');
    return 'gone';
  }
}
