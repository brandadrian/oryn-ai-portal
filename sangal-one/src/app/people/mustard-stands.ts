import type { Group } from 'three';
import {
  CHASE,
  distanceBetween,
  enterState,
  startChase,
  updateChase,
  type Chaser,
  type ChasedPlayer,
  type Spot,
} from '../../domain/chase/chase';
import { readingSeconds } from '../../domain/phone/phone-call';
import type { MustardContent } from '../../content/schemas/mustard';
import { HungryGuest, type GuestSpeaker } from '../../domain/people/hungry-guest';
import type { PosedFigure } from '../../world/people/figure-builder';
import type { Trudi } from '../../world/people/wurst-trudi';
import type { StandEntry } from '../../world/people/mustard-props';

const COUNTER_REACH = 1.7;
const EATING_SECONDS = 26;
const NEXT_ORDER_AFTER = 8;
const SCOLDING_SECONDS = 7;
const CAUGHT_DISTANCE = 1.9;
const ACTIVE_DISTANCE = 400;
const STAND_VISIBLE = 220;
const ASKING_DISTANCE = 7;
/** Whoever goes further away than this is asked again next time. */
const FORGET_DISTANCE = 12;
const PAUSE_BETWEEN_SCOLDINGS = 4;
const WALK_TO_COUNTER_SPEED = 1.5;

/** The figure of the hungry guest at one of the stands. */
export interface GuestFigure {
  stand: Stand;
  place: Spot;
  figure: PosedFigure;
  update: (seconds: number) => void;
}

export interface Stand extends StandEntry {
  group: Group;
  turn: number;
  pointAt: (right: number, front: number) => Spot;
  counter: Spot;
  trudiPlace: Spot;
  /** From her place at the grill around the counter into the street. */
  wayOut: [Spot, Spot, Spot];
}

/** Everything the stands need from the game. */
export interface MustardWorld {
  content: MustardContent;
  player: () => ChasedPlayer & { isDriving: boolean };
  /** A place where somebody can stand. */
  isFree: (x: number, z: number) => boolean;
  groundAt: (x: number, z: number) => number;
  createStand: (entry: MustardContent['stands'][number]) => Stand;
  createTrudi: () => Trudi;
  createGuest: (stands: readonly Stand[]) => GuestFigure;
  createBratwurst: () => { wurst: Group; mustardStripe: Group };
  createChoice: (pick: (withMustard: boolean) => void) => { open: boolean };
  /** A full-screen view or the start screen covers the game. */
  isCovered: () => boolean;
  isAsking: () => boolean;
  heroArm: () => Group;
  talk: (figure: PosedFigure, text: string, milliseconds: number) => void;
  /** `at` follows the speaker while the line is heard. */
  sayLine: (text: string, at: () => [number, number]) => void;
  playSizzle: (withMustard: boolean) => void;
  random: () => number;
}

type Lines = MustardContent['lines'];

/** The bratwurst stands with Wurst-Trudi: selling, the question about mustard, eating and the chase. */
export class MustardStands {
  readonly stands: Stand[];
  #world: MustardWorld;
  #trudi: Trudi;
  #parts: ReturnType<MustardWorld['createBratwurst']>;
  #choice: { open: boolean };
  #lines: Lines;
  #nearest: Stand;
  #wayOutMetres: number;
  #eatingLeft = 0;
  #chaser: Chaser | null = null;
  #nextLineAt = 0;
  #scoldedSeconds = 0;
  #clock = 0;
  #hasAsked = false;
  /** Metres she has walked from the grill around the counter. */
  #metresOut = 0;
  #isTrudiAway = false;
  #guest: GuestFigure;
  #guestRules: HungryGuest;
  #talkingUntil = 0;

  constructor(world: MustardWorld) {
    this.#world = world;
    this.#lines = world.content.lines;
    this.stands = world.content.stands.map((entry) => world.createStand(entry));
    const first = this.stands[0];
    if (!first) throw new Error('The year has no bratwurst stand');
    this.#nearest = first;
    this.#wayOutMetres =
      distanceBetween(first.wayOut[0], first.wayOut[1]) + distanceBetween(first.wayOut[1], first.wayOut[2]);
    this.#trudi = world.createTrudi();
    this.#guest = world.createGuest(this.stands);
    this.#guestRules = new HungryGuest({
      lines: world.content.guest.lines,
      say: (speaker, line) => this.#sayAs(speaker, line),
      random: world.random,
    });
    this.#parts = world.createBratwurst();
    this.#choice = world.createChoice((withMustard) => {
      this.order(withMustard);
    });
  }

  get chaser(): Chaser | null {
    return this.#chaser;
  }

  /** A bratwurst without mustard, brought by Wurst-Trudi. */
  giveBratwurst(): void {
    this.#eatingLeft = EATING_SECONDS;
    this.#parts.mustardStripe.visible = false;
    this.#parts.wurst.visible = true;
    this.#world.playSizzle(false);
  }

  /** She was called and is not at her stand. */
  setTrudiAway(isAway: boolean): void {
    this.#isTrudiAway = isAway;
  }

  get trudi(): Trudi {
    return this.#trudi;
  }

  order(withMustard: boolean): void {
    this.#choice.open = false;
    this.#eatingLeft = EATING_SECONDS;
    this.#parts.mustardStripe.visible = withMustard;
    this.#parts.wurst.visible = true;
    this.#world.playSizzle(withMustard);
    if (!withMustard || this.#chaser) {
      this.#say(this.#world.random() < 0.5 ? this.#lines.praise : this.#lines.sold);
      return;
    }
    this.#chaser = startChase(this.#nearest.trudiPlace, Math.PI - this.#trudi.figure.yaw);
    this.#scoldedSeconds = 0;
    this.#say(this.#lines.noticed);
  }

  update(dt: number): void {
    this.#clock += dt;
    const player = this.#world.player();
    if (!this.#chaser) {
      this.#nearest = this.stands.reduce((best, stand) =>
        distanceBetween(stand, player) < distanceBetween(best, player) ? stand : best,
      );
    }
    for (const stand of this.stands) this.#updateStand(stand);
    this.#updateGuest(dt);
    this.#updateTrudi(dt);
    this.#updateEating(dt);
    this.#choice.open = this.#canOrder();
  }

  #say(list: readonly string[]): void {
    const line = list[Math.floor(this.#world.random() * list.length)] ?? '';
    const seconds = this.#sayAs('seller', line);
    this.#nextLineAt = this.#clock + seconds + PAUSE_BETWEEN_SCOLDINGS * (0.8 + this.#world.random() * 0.6);
  }

  #sayAs(speaker: GuestSpeaker, line: string): number {
    const figure = speaker === 'seller' ? this.#trudi.figure : this.#guest.figure;
    const seconds = readingSeconds(line);
    this.#world.talk(figure, line, seconds * 1000);
    if (speaker === 'seller') this.#talkingUntil = this.#clock + seconds;
    const { position } = figure.group;
    this.#world.sayLine(line, () => [position.x, position.z]);
    return seconds;
  }

  #updateGuest(dt: number): void {
    const { stand, place, figure, update } = this.#guest;
    figure.group.visible = stand.group.visible;
    // The rules run even far away, so that an unfinished exchange is forgotten
    if (stand.group.visible) update(dt);
    if (this.#world.isCovered()) return;
    const player = this.#world.player();
    this.#guestRules.update(
      {
        distance: distanceBetween(place, player),
        isDriving: player.isDriving,
        isSellerThere:
          stand === this.#nearest && !this.#chaser && !this.#isTrudiAway && this.#metresOut === 0,
        isSellerTalking: this.#clock < this.#talkingUntil,
      },
      dt,
    );
  }

  #placeOnWayOut(): Spot {
    const [grill, corner, street] = this.#nearest.wayOut;
    const toCorner = distanceBetween(grill, corner);
    const metres = this.#metresOut;
    const [from, to, along] =
      metres < toCorner ? [grill, corner, metres] : [corner, street, metres - toCorner];
    const share = Math.min(1, along / distanceBetween(from, to));
    return { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share };
  }

  #isOpen = (from: Spot, to: Spot): boolean => {
    const length = distanceBetween(from, to);
    if (length > 40) return false;
    for (let along = 0.4; along < length; along += 0.4) {
      const share = along / length;
      if (!this.#world.isFree(from.x + (to.x - from.x) * share, from.z + (to.z - from.z) * share))
        return false;
    }
    return true;
  };

  #scoldWhileChasing(chaser: Chaser, dt: number): void {
    if (distanceBetween(chaser, this.#world.player()) < CAUGHT_DISTANCE) this.#scoldedSeconds += dt;
    if (this.#clock > this.#nextLineAt)
      this.#say(this.#scoldedSeconds > 1.5 ? this.#lines.caught : this.#lines.chasing);
    if (this.#scoldedSeconds < SCOLDING_SECONDS) return;
    this.#parts.mustardStripe.visible = false;
    enterState(chaser, 'walkHome');
  }

  #updateChaser(chaser: Chaser, dt: number): void {
    const before = { x: chaser.x, z: chaser.z, state: chaser.state };
    updateChase(chaser, this.#world.player(), dt, { isFree: this.#world.isFree, isOpen: this.#isOpen });
    if (chaser.state === 'chase') this.#scoldWhileChasing(chaser, dt);
    if (chaser.state === 'exhausted' && before.state !== 'exhausted') this.#say(this.#lines.exhausted);
    const speed = dt ? distanceBetween(before, chaser) / dt : 0;
    if (chaser.state === 'notice') {
      const rate = this.#wayOutMetres / CHASE.noticeSeconds;
      this.#metresOut += rate * dt;
      this.#trudi.update(this.#placeOnWayOut(), Math.PI - chaser.angle, 'chase', rate, dt);
    } else {
      this.#metresOut = this.#wayOutMetres;
      this.#trudi.update(chaser, Math.PI - chaser.angle, chaser.state, speed, dt);
    }
    if (chaser.state === 'done') this.#chaser = null;
  }

  #updateTrudi(dt: number): void {
    const figure = this.#trudi.figure;
    if (distanceBetween(this.#nearest, this.#world.player()) > ACTIVE_DISTANCE) {
      this.#chaser = null;
      figure.group.visible = false;
      return;
    }
    if (this.#chaser) {
      this.#updateChaser(this.#chaser, dt);
      return;
    }
    if (this.#isTrudiAway) {
      figure.group.visible = false;
      return;
    }
    if (this.#metresOut > 0) this.#walkBehindCounter(dt);
    else this.#sellAtCounter(dt);
  }

  #walkBehindCounter(dt: number): void {
    const before = this.#placeOnWayOut();
    this.#metresOut = Math.max(0, this.#metresOut - WALK_TO_COUNTER_SPEED * dt);
    const place = this.#placeOnWayOut();
    const facing = dt ? Math.atan2(place.x - before.x, place.z - before.z) : this.#trudi.figure.yaw;
    this.#trudi.update(place, facing, 'waiting', WALK_TO_COUNTER_SPEED, dt);
  }

  #sellAtCounter(dt: number): void {
    const player = this.#world.player();
    const nearest = this.#nearest;
    const place = this.#placeOnWayOut();
    const distance = distanceBetween(nearest.counter, player);
    const look = 0.5 * Math.sin(Math.atan2(player.x - place.x, player.z - place.z) - nearest.turn);
    this.#trudi.update(place, nearest.turn + (distance < ASKING_DISTANCE ? look : 0), 'selling', 0, dt);
    if (distance > FORGET_DISTANCE) this.#hasAsked = false;
    if (distance > ASKING_DISTANCE || this.#hasAsked || player.isDriving || this.#guestRules.isTalking)
      return;
    this.#say(this.#lines.calling);
    this.#hasAsked = true;
  }

  #updateStand(stand: Stand): void {
    stand.group.visible = distanceBetween(stand, this.#world.player()) < STAND_VISIBLE;
    stand.group.position.set(stand.x, this.#world.groundAt(stand.x, stand.z), stand.z);
  }

  #updateEating(dt: number): void {
    if (this.#eatingLeft <= 0) return;
    const { wurst } = this.#parts;
    this.#eatingLeft = this.#world.player().isDriving ? 0 : this.#eatingLeft - dt;
    const arm = this.#world.heroArm();
    if (this.#eatingLeft <= 0) {
      wurst.visible = false;
      arm.rotation.z = 0;
      return;
    }
    if (wurst.parent !== arm) arm.add(wurst);
    const bite = Math.max(0, Math.sin(this.#eatingLeft * 1.6) - 0.4) / 0.6;
    arm.rotation.x = -1.15 - 0.75 * bite;
    arm.rotation.z = -0.1 - 0.35 * bite;
  }

  #canOrder(): boolean {
    const player = this.#world.player();
    const stillEating = this.#eatingLeft > EATING_SECONDS - NEXT_ORDER_AFTER;
    return (
      !(player.isDriving || this.#world.isCovered()) &&
      !stillEating &&
      !this.#chaser &&
      !this.#isTrudiAway &&
      this.#metresOut === 0 &&
      !this.#world.isAsking() &&
      distanceBetween(this.#nearest.counter, player) < COUNTER_REACH
    );
  }
}
