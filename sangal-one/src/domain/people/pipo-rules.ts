import type { TalkContent } from '../../content/schemas/talk';
import type { Random } from '../../shared/random';

export type PipoMode =
  'gaze' | 'greet' | 'binoculars' | 'wave' | 'hop' | 'photo' | 'stand' | 'cheer' | 'point' | 'listen';

type Lines = TalkContent['pipo'];
type Gesture = Lines['chat'][number]['gesture'];
export type SoundedLine = Lines['hello'];

/** What Pipo notices around him. */
export interface PipoView {
  /** Distance to the player in metres and the direction to them. */
  distance: number;
  towardsPlayer: number;
  /** The player is not on a bridge above or in an underpass below. */
  isSameLevel: boolean;
  /** Sound is off, or the browser already allows it. */
  isSoundReady: boolean;
  /** The greeting at the start of the game is about to come or was just said. */
  isHelloHeld: boolean;
  /** Direction to the flying rescue helicopter, null if there is none nearby. */
  helicopter: number | null;
}

const HEAR_DISTANCE = 14;
const GREET_DISTANCE = 16;
const FORGET_DISTANCE = 20;
const CHEER_DISTANCE = 60;
const PAUSE_BETWEEN_GREETINGS = 10;
/** So long he waits for the browser to allow sound before he greets without it. */
const PATIENCE_WITH_SOUND = 20;
const SHOW_MS = 2900;
const HELLO_MS = 3200;

const MODE_OF_GESTURE: Record<Gesture, PipoMode> = {
  zeigen: 'point',
  hüpfen: 'hop',
  foto: 'photo',
  lauschen: 'listen',
};
const PASTIMES: PipoMode[] = ['gaze', 'gaze', 'binoculars', 'wave', 'hop', 'photo', 'stand'];
/** In these modes he looks into the sky and not at the player. */
const LOOKS_UP: PipoMode[] = ['gaze', 'binoculars', 'photo', 'point'];

/** When Pipo calls, what he does with his time and where he looks. */
export class PipoRules {
  readonly #home: number;
  readonly #lines: Lines;
  readonly #random: Random;
  readonly #say: (line: SoundedLine, milliseconds: number) => void;
  #mode: PipoMode = 'gaze';
  #clock = 0;
  #modeSeconds = 0;
  #modeLeft = 2;
  #greetedAt = -99;
  #isPlayerAway = true;
  #nextLineAt = 0;
  /** Counts his calls while the helicopter flies, 0 without one. */
  #cheers = 0;
  #nextPhotoAt = 0;

  /** `home` is the direction he looks when nothing happens. */
  constructor(
    home: number,
    lines: Lines,
    random: Random,
    say: (line: SoundedLine, milliseconds: number) => void,
  ) {
    this.#home = home;
    this.#lines = lines;
    this.#random = random;
    this.#say = say;
  }

  get mode(): PipoMode {
    return this.#mode;
  }

  get clock(): number {
    return this.#clock;
  }

  /** The player is far away or Pipo is not at his place: he greets again next time. */
  forgetPlayer(): void {
    this.#isPlayerAway = true;
  }

  /** The greeting at the start of the game, with a wave, instead of the usual call. */
  greetStart(line: SoundedLine): void {
    this.#greetedAt = this.#clock;
    this.#isPlayerAway = false;
    this.#enter('greet', 3.4);
    this.#speak(line, HELLO_MS);
  }

  /** Lets time pass and returns the direction he wants to look. */
  step(view: PipoView, seconds: number): number {
    this.#clock += seconds;
    this.#modeSeconds += seconds;
    this.#modeLeft -= seconds;
    if (view.distance > FORGET_DISTANCE) this.forgetPlayer();
    const isClose = view.distance < HEAR_DISTANCE && view.isSameLevel;
    if (view.helicopter !== null) {
      this.#watchHelicopter(view.distance);
      return view.helicopter;
    }
    this.#cheers = 0;
    this.#passTime(view, isClose);
    return this.#mode === 'greet' || (isClose && !LOOKS_UP.includes(this.#mode))
      ? view.towardsPlayer
      : this.#home + 0.7 * Math.sin(this.#clock * 0.31);
  }

  /** Does the camera click now? `raised` is how far it is at his eyes, 0 to 1. */
  takesPhoto(raised: number): boolean {
    if (this.#mode !== 'photo' || this.#modeSeconds <= this.#nextPhotoAt || raised <= 0.8) return false;
    this.#nextPhotoAt = this.#modeSeconds + 0.45 + this.#random() * 0.7;
    return true;
  }

  #enter(mode: PipoMode, seconds: number): void {
    this.#mode = mode;
    this.#modeLeft = seconds;
    this.#modeSeconds = 0;
    this.#nextPhotoAt = 0.9;
  }

  #speak(line: SoundedLine | undefined, milliseconds = SHOW_MS): void {
    if (!line) return;
    this.#say(line, milliseconds);
    this.#nextLineAt = this.#clock + 13 + this.#random() * 12;
  }

  #pick<Item>(items: readonly Item[]): Item | undefined {
    return items[Math.floor(this.#random() * items.length)];
  }

  /** Cheering, pointing and taking photos in turn. */
  #watchHelicopter(distance: number): void {
    if (this.#cheers === 0) {
      this.#cheers = 1;
      this.#enter('cheer', 2.6);
      this.#nextLineAt = 0;
    } else if (this.#modeLeft < 0) {
      if (this.#mode === 'cheer') this.#enter('point', 2.6);
      else if (this.#mode === 'point') this.#enter('photo', 4.5);
      else this.#enter('cheer', 2.6);
    }
    if (this.#clock <= this.#nextLineAt || distance >= CHEER_DISTANCE) return;
    const { cheer, watch } = this.#lines;
    const isCheerDue = this.#cheers++ % 3 === 1;
    this.#speak(isCheerDue ? cheer : this.#pick([cheer, ...watch]));
    this.#nextLineAt = this.#clock + 5 + this.#random() * 4;
  }

  #passTime(view: PipoView, isClose: boolean): void {
    // Whoever was near while the call waited has been greeted with it
    if (view.isHelloHeld && view.distance < GREET_DISTANCE) this.#isPlayerAway = false;
    if (this.#shouldGreet(view)) {
      this.#greetedAt = this.#clock;
      this.#isPlayerAway = false;
      this.#enter('greet', 3.4);
      this.#speak(this.#lines.hello, HELLO_MS);
      return;
    }
    if (this.#modeLeft >= 0) return;
    if (isClose && this.#clock > this.#nextLineAt) {
      const line = this.#pick(this.#lines.chat);
      if (line) this.#enter(MODE_OF_GESTURE[line.gesture], 3);
      this.#speak(line);
      return;
    }
    this.#enter(this.#pick(PASTIMES) ?? 'gaze', 2.5 + this.#random() * 2.5);
  }

  #shouldGreet(view: PipoView): boolean {
    return (
      !view.isHelloHeld &&
      view.distance < GREET_DISTANCE &&
      view.isSameLevel &&
      this.#isPlayerAway &&
      this.#clock - this.#greetedAt > PAUSE_BETWEEN_GREETINGS &&
      (view.isSoundReady || this.#clock > PATIENCE_WITH_SOUND)
    );
  }
}
