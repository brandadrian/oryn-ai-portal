import type { MustardContent } from '../../content/schemas/mustard';

const ASKING_DISTANCE = 10;
/** Whoever goes further away than this starts a new visit. */
const FORGET_DISTANCE = 30;
const REPLY_AFTER = 2;
const WAITING_PAUSE = 20;

export type GuestSpeaker = 'guest' | 'seller';

export interface GuestView {
  /** Metres from the player to the guest. */
  distance: number;
  isDriving: boolean;
  /** Wurst-Trudi stands behind this counter. */
  isSellerThere: boolean;
  isSellerTalking: boolean;
}

export interface GuestTalk {
  lines: MustardContent['guest']['lines'];
  /** Says a line and returns how long it takes, in seconds. */
  say: (speaker: GuestSpeaker, text: string) => number;
  random: () => number;
}

type Step = 'quiet' | 'asked' | 'answered';

/** When the hungry guest asks for a sausage, what Trudi answers and what he says while he waits. */
export class HungryGuest {
  #talk: GuestTalk;
  #step: Step = 'quiet';
  #hasAsked = false;
  #wait = 0;

  constructor(talk: GuestTalk) {
    this.#talk = talk;
  }

  /** While true, the seller does not call the player, so that the lines never overlap. */
  get isTalking(): boolean {
    return this.#step !== 'quiet';
  }

  update(view: GuestView, dt: number): void {
    this.#wait = Math.max(0, this.#wait - dt);
    if (view.distance > FORGET_DISTANCE) this.#forget();
    else if (this.#step === 'asked') this.#answer(view);
    else if (this.#step === 'answered') this.#agree();
    else this.#callOrWait(view);
  }

  #forget(): void {
    this.#hasAsked = false;
    this.#step = 'quiet';
  }

  #answer(view: GuestView): void {
    if (this.#wait > 0) return;
    if (!view.isSellerThere) {
      this.#step = 'quiet';
      this.#wait = WAITING_PAUSE;
      return;
    }
    this.#wait = this.#talk.say('seller', this.#talk.lines.reply);
    this.#step = 'answered';
  }

  #agree(): void {
    if (this.#wait > 0) return;
    const seconds = this.#talk.say('guest', this.#talk.lines.agree);
    this.#step = 'quiet';
    this.#wait = seconds + WAITING_PAUSE;
  }

  #callOrWait(view: GuestView): void {
    if (view.distance > ASKING_DISTANCE || view.isDriving || view.isSellerTalking) return;
    if (!this.#hasAsked) {
      this.#talk.say('guest', this.#talk.lines.call);
      this.#hasAsked = true;
      this.#step = 'asked';
      this.#wait = REPLY_AFTER;
      return;
    }
    if (this.#wait > 0) return;
    const { waiting } = this.#talk.lines;
    const line = waiting[Math.floor(this.#talk.random() * waiting.length)] ?? '';
    this.#wait = this.#talk.say('guest', line) + WAITING_PAUSE;
  }
}
