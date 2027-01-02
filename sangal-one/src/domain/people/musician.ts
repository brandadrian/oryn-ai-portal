/** When a street musician plays, pauses and speaks. Distances in metres, times in seconds. */
export interface MusicianView {
  distance: number;
  /** Nobody near the player is speaking. */
  canSpeak: boolean;
}

export type MusicianLine = 'near' | 'tuneEnd';

const NEAR = 4;
const STAY_SECONDS = 3;
const NEW_VISIT = 30;
/** Who steps this far away has not heard the tune to its end. */
const LEFT_TUNE = 8;

export class MusicianRules {
  /** Which tune is played or was played last. */
  tune = 0;
  isPlaying = true;
  /** Seconds since the tune or the pause began. */
  elapsed = 0;
  #lengths: readonly number[];
  #pause: number;
  #say: (line: MusicianLine) => void;
  #stayed = 0;
  #hasGreeted = false;
  #heardAll = false;
  #owesThanks = false;

  constructor(lengths: readonly number[], pauseSeconds: number, say: (line: MusicianLine) => void) {
    this.#lengths = lengths;
    this.#pause = pauseSeconds;
    this.#say = say;
  }

  step(seconds: number, view: MusicianView): void {
    this.elapsed += seconds;
    if (view.distance > NEW_VISIT) this.#hasGreeted = false;
    if (view.distance > LEFT_TUNE) {
      this.#heardAll = false;
      this.#owesThanks = false;
    }
    this.#advance(view);
    this.#stayed = view.distance <= NEAR ? this.#stayed + seconds : 0;
    this.#speak(view);
  }

  #advance(view: MusicianView): void {
    if (this.isPlaying && this.elapsed >= (this.#lengths[this.tune] ?? 0)) {
      this.isPlaying = false;
      this.elapsed = 0;
      this.#owesThanks = this.#heardAll;
    } else if (!this.isPlaying && this.elapsed >= this.#pause) {
      this.isPlaying = true;
      this.elapsed = 0;
      this.tune = (this.tune + 1) % this.#lengths.length;
      this.#heardAll = view.distance <= LEFT_TUNE;
      this.#owesThanks = false;
    }
  }

  #speak({ canSpeak }: MusicianView): void {
    if (!canSpeak) return;
    if (this.#owesThanks) {
      this.#owesThanks = false;
      this.#say('tuneEnd');
    } else if (!this.#hasGreeted && this.#stayed >= STAY_SECONDS) {
      this.#hasGreeted = true;
      this.#say('near');
    }
  }
}

const FULL = 5;
const SILENT = 35;
/** With the car radio on or while somebody speaks, the other is clearly louder. */
const UNDER_OTHERS = 0.35;

/** 1 up to 5 m, 0 from 35 m on. */
export function musicLoudness(distance: number, isCovered: boolean): number {
  const near = Math.min(1, Math.max(0, (SILENT - distance) / (SILENT - FULL))) ** 2;
  return near * (isCovered ? UNDER_OTHERS : 1);
}
