import type { StreetPeopleContent } from '../../content/schemas/street-people';
import { directionTo, distanceBetween, turnBetween, type Point } from '../../shared/geometry';
import {
  avoidPassers,
  findArrival,
  findWayOut,
  findWayTo,
  isStepBlocked,
  nextGoal,
  type ManSpace,
  type Watcher,
} from './asking-man-path';
import type { Standing } from './clear-people';
import { resetStandIn, type StandIn } from './stand-in';
import { isWayOpen } from './walk-net';

export type ManState = 'away' | 'coming' | 'asking' | 'thanking' | 'greeting' | 'leaving';

export interface ManWorld extends ManSpace {
  /** Speed in metres per second. */
  player: () => Watcher & { speed: number; isDriving: boolean };
  area: StreetPeopleContent['askingMan']['area'];
  /** A full-screen view covers the game. */
  isCovered: () => boolean;
  /** The player is neither on a bridge nor in an underpass. */
  isPlayerOnGround: () => boolean;
  groundAt: (x: number, z: number) => number;
  say: (line: keyof StreetPeopleContent['askingMan']['lines'], milliseconds: number) => void;
  setQuestionOpen: (isOpen: boolean) => void;
  takeCoin: () => void;
  footstep: () => void;
  /** Takes the figure out of the picture. */
  hide: () => void;
}

/** What the figure needs to know for one picture. */
export interface ManPose {
  gesture: 'none' | 'asking' | 'thanking' | 'greeting';
  gestureSeconds: number;
  /** Metres per second */
  pace: number;
  distance: number;
  player: Point;
}

const FIRST_WAIT = 120;
const LOSE_DISTANCE = 75;
const SHOW_MS = { ask: 6000, thanks: 3200, refused: 3000 };

/** The man who asks for a franc: when he comes, how he walks up to the player, and how he leaves again. */
export class AskingMan implements Point {
  readonly standIn: StandIn & Standing;
  x = 0;
  z = 0;
  yaw = 0;
  /** The direction the figure shows. After he appears it is the last one until he turns for the first time. */
  shownYaw = 0;
  /** Angle of the walking cycle and how far the legs swing. */
  stride = 0;
  swing = 0;
  readonly #world: ManWorld;
  #state: ManState = 'away';
  #stateSeconds = 0;
  #wait = FIRST_WAIT;
  #way: Point[] = [];
  #planIn = 0;
  #stillSeconds = 0;
  /** He gave up before he could ask, so he comes back sooner. */
  #gaveUp = false;
  #lastStep = -1;

  constructor(world: ManWorld, standIn: Standing) {
    this.#world = world;
    this.standIn = resetStandIn(standIn, 0, 0);
  }

  get state(): ManState {
    return this.#state;
  }

  appear(): boolean {
    const player = this.#world.player();
    const place = findArrival(player, this.#world);
    if (!place) return false;
    this.x = place.x;
    this.z = place.z;
    this.yaw = directionTo(this, player);
    this.#enter('coming');
    this.#stillSeconds = 0;
    resetStandIn(this.standIn, this.x, this.z);
    this.#placeStandIn();
    this.standIn.group.visible = true;
    const passers = this.#world.passers();
    if (!passers.includes(this.standIn)) passers.push(this.standIn);
    return true;
  }

  /** `seconds`: how long he stays away, four to seven minutes if nothing else is given. */
  vanish(seconds?: number): void {
    const passers = this.#world.passers();
    const index = passers.indexOf(this.standIn);
    if (index >= 0) passers.splice(index, 1);
    this.#world.hide();
    this.#world.setQuestionOpen(false);
    this.#state = 'away';
    this.#wait = seconds ?? 240 + this.#world.random() * 180;
  }

  answer(isGiving: boolean): void {
    if (this.#state !== 'asking') return;
    this.#world.setQuestionOpen(false);
    this.#stateSeconds = 0;
    this.#state = isGiving ? 'thanking' : 'greeting';
    if (isGiving) this.#world.takeCoin();
    const line = isGiving ? 'thanks' : 'refused';
    this.#world.say(line, SHOW_MS[line]);
  }

  /** Lets time pass. Returns how the figure stands now, null if there is nothing new to draw. */
  step(seconds: number): ManPose | null {
    if (this.#state === 'away') {
      this.#waitForTurn(seconds);
      return null;
    }
    // A vehicle has thrown him over
    if (this.standIn.home !== null) {
      this.vanish(60);
      return null;
    }
    this.#takePush();
    const player = this.#world.player();
    const distance = distanceBetween(this, player);
    const wasAsking = this.#state === 'asking';
    this.#stateSeconds += seconds;
    if (distance > LOSE_DISTANCE) {
      this.vanish(120);
      return null;
    }
    this.#world.setQuestionOpen(wasAsking && !this.#world.isCovered());
    if (!seconds) return null;
    const pace = this.#walk(distance, seconds);
    if (pace === null) return null;
    const gesture = this.#talk(wasAsking, distance, seconds);
    this.#moveLegs(pace, seconds);
    this.#placeStandIn();
    return { ...gesture, pace, distance, player };
  }

  #waitForTurn(seconds: number): void {
    const world = this.#world;
    if (!seconds || world.player().isDriving || world.isCovered()) return;
    this.#wait -= seconds;
    if (this.#wait < 0 && this.#isPlayerInArea() && world.isPlayerOnGround() && !this.appear())
      this.#wait = 3;
  }

  #isPlayerInArea(): boolean {
    const { x, z } = this.#world.player();
    const { minX, maxX, minZ, maxZ } = this.#world.area;
    return x > minX && x < maxX && z > minZ && z < maxZ;
  }

  #enter(state: 'coming' | 'leaving'): void {
    this.#state = state;
    this.#stateSeconds = 0;
    this.#way = [];
    this.#planIn = 0;
  }

  #takePush(): void {
    const { standIn } = this;
    this.x += standIn.ox;
    this.z += standIn.oz;
    standIn.ox = standIn.oz = standIn.still = 0;
    standIn.turn = false;
  }

  #placeStandIn(): void {
    const { standIn, x, z } = this;
    standIn.X = x;
    standIn.Z = z;
    Object.assign(standIn.group.position, { x, y: this.#world.groundAt(x, z), z });
  }

  #turnTo(yaw: number, seconds: number, rate = 5): void {
    this.yaw += turnBetween(this.yaw, yaw) * Math.min(1, seconds * rate);
    this.shownYaw = this.yaw;
  }

  /** Plans and walks. Returns the pace, null if he has vanished. */
  #walk(distance: number, seconds: number): number | null {
    if (this.#state !== 'coming' && this.#state !== 'leaving') return this.#standStill(seconds);
    this.#planIn -= seconds;
    if (this.#state === 'coming') this.#planApproach(distance);
    else if (this.#planIn < 0 && this.#planLeaving(distance)) return null;
    const goal = nextGoal(this.#way, this, this.#world);
    if (!goal || (this.standIn.waits && this.#stillSeconds < 5)) return this.#standStill(seconds);
    return this.#walkTowards(goal, this.#chosenPace(distance), seconds);
  }

  #planApproach(distance: number): void {
    const player = this.#world.player();
    const isMoving = Math.abs(player.speed) > 1;
    if (player.isDriving || this.#stateSeconds > 50 || !this.#isPlayerInArea()) {
      const planIn = this.#planIn;
      this.#enter('leaving');
      this.#planIn = planIn;
      this.#gaveUp = true;
    } else if (distance < 1.7 || (distance < 2.6 && isMoving && isWayOpen(this, player, this.#world))) {
      this.#state = 'asking';
      this.#stateSeconds = 0;
      this.#gaveUp = false;
      this.#world.say('ask', SHOW_MS.ask);
    } else if (this.#planIn < 0) {
      this.#planIn = 0.7;
      this.#way = findWayTo(player, this, this.#world);
    }
  }

  /** Looks for a way out of sight. Returns true if nobody saw him any more and he has vanished. */
  #planLeaving(distance: number): boolean {
    this.#planIn = 0.5;
    const isOutOfSight = distance > 13 && this.#stateSeconds > 4 && !this.#world.isSeen(this.x, this.z, 1.5);
    if (isOutOfSight || distance > 48) {
      this.vanish(this.#gaveUp ? 90 : undefined);
      return true;
    }
    if (this.#way.length === 0) this.#way = findWayOut(this, this.#world.player(), this.#world);
    return false;
  }

  #chosenPace(distance: number): number {
    if (this.#state !== 'coming') return 1.45;
    if (distance < 4) return 1.2;
    return distance > 7 && Math.abs(this.#world.player().speed) > 1 ? 2.2 : 1.45;
  }

  #standStill(seconds: number): number {
    this.#stillSeconds += seconds;
    this.standIn.U = this.x;
    this.standIn.V = this.z;
    return 0;
  }

  #walkTowards(goal: Point, fullPace: number, seconds: number): number {
    this.#stillSeconds = 0;
    const direction = directionTo(this, goal);
    this.#turnTo(direction, seconds, 6);
    let pace = fullPace * Math.max(0.2, Math.cos(turnBetween(this.yaw, direction)));
    const ahead = {
      x: this.x + Math.sin(this.yaw) * pace * seconds,
      z: this.z + Math.cos(this.yaw) * pace * seconds,
    };
    const next = avoidPassers(ahead, this.standIn, this.#world, seconds);
    if (isStepBlocked(next, this, this.#world.player(), this.#world)) {
      this.#planIn = Math.min(this.#planIn, 0.1);
      pace = 0;
    } else {
      this.x = next.x;
      this.z = next.z;
    }
    this.standIn.U = this.x + Math.sin(this.yaw);
    this.standIn.V = this.z + Math.cos(this.yaw);
    return pace;
  }

  /** Asking, thanking and greeting. He faces the player meanwhile. */
  #talk(wasAsking: boolean, distance: number, seconds: number): Pick<ManPose, 'gesture' | 'gestureSeconds'> {
    const player = this.#world.player();
    const towardsPlayer = directionTo(this, player);
    if (wasAsking) {
      this.#turnTo(towardsPlayer, seconds);
      if (distance > 5.5 || player.isDriving || this.#stateSeconds > 25) this.answer(false);
      else return { gesture: 'asking', gestureSeconds: this.#stateSeconds };
    }
    const gestureSeconds = this.#stateSeconds;
    if (this.#state !== 'thanking' && this.#state !== 'greeting') return { gesture: 'none', gestureSeconds };
    const gesture = this.#state;
    this.#turnTo(towardsPlayer, seconds);
    if (gestureSeconds > (gesture === 'thanking' ? 2.6 : 2.2)) this.#enter('leaving');
    return { gesture, gestureSeconds };
  }

  #moveLegs(pace: number, seconds: number): void {
    this.stride += pace * seconds * 2.5;
    this.swing += ((pace > 0.3 ? 0.46 : 0) - this.swing) * Math.min(1, seconds * 8);
    if (this.#state !== 'coming' && this.#state !== 'leaving') return;
    const step = Math.floor(this.stride / Math.PI);
    if (step === this.#lastStep) return;
    this.#lastStep = step;
    if (pace > 0.3) this.#world.footstep();
  }
}
