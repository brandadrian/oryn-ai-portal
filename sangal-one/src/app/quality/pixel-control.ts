/** Pixels per CSS pixel, and factor for the view of the small parts of facades */
export type PixelStep = readonly [pixels: number, detail: number];

/** Breaks while loading and changes between windows do not count */
const BREAK_MS = 400;
const WARM_UP_FRAMES = 90;
const FRAMES = 100;
const TOO_SLOW_MS = 21;
const FAST_MS = 17.2;
/** This many times faster a step has to be to count as a gain */
const GAIN = 1.06;
/** Measurements without a change after a step, and after all steps did not help */
const REST = { step: 1, gaveUp: 400 };
const CALM_BEFORE_BETTER = 12;

/**
 * Draws fewer pixels when a device is too slow. Screens round to 60 or 30 pictures a second, so a gain often
 * shows only after several steps. If even the lowest step does not help, the limit lies elsewhere, for example
 * in a battery saver, and the best picture comes back.
 */
export class PixelControl {
  readonly #steps: readonly PixelStep[];
  readonly #apply: (step: PixelStep) => void;
  #index: number;
  #frames: number[] = [];
  #warm = 0;
  #rest = 0;
  #calm = 0;
  /** Steps up to here were too slow before */
  #ceiling = 0;
  #tried: { time: number; from: number } | null = null;

  constructor(steps: readonly PixelStep[], start: number, apply: (step: PixelStep) => void) {
    this.#steps = steps;
    this.#index = start;
    this.#apply = apply;
  }

  get index(): number {
    return this.#index;
  }

  applyAgain(): void {
    this.#change(this.#index);
  }

  /** Takes the time since the last picture. */
  measure(ms: number): void {
    if (this.#steps.length < 2) return;
    if (ms > BREAK_MS) {
      this.#frames = [];
      this.#warm = 0;
    } else if (this.#warm < WARM_UP_FRAMES) this.#warm++;
    else {
      this.#frames.push(ms);
      if (this.#frames.length >= FRAMES) this.#decide();
    }
  }

  #decide(): void {
    const time = this.#frames.reduce((sum, frame) => sum + frame, 0) / FRAMES;
    this.#frames = [];
    if (this.#rest > 0) {
      this.#rest--;
      return;
    }
    if (this.#tried && this.#giveUp(this.#tried, time)) return;
    const isLowest = this.#index === this.#steps.length - 1;
    if (time > TOO_SLOW_MS && !isLowest) this.#goLower(time);
    else if (time < FAST_MS && this.#index > this.#ceiling && ++this.#calm > CALM_BEFORE_BETTER) {
      this.#calm = 0;
      this.#change(this.#index - 1);
      this.#rest = REST.step;
    }
  }

  /** Returns true if no step helped. */
  #giveUp(tried: { time: number; from: number }, time: number): boolean {
    const hasHelped = tried.time / time > GAIN;
    if (!hasHelped && this.#index !== this.#steps.length - 1) return false;
    this.#tried = null;
    if (hasHelped) return false;
    this.#change(tried.from);
    this.#rest = REST.gaveUp;
    return true;
  }

  #goLower(time: number): void {
    this.#tried ??= { time, from: this.#index };
    this.#change(this.#index + 1);
    this.#ceiling = this.#index;
    this.#calm = 0;
    this.#rest = REST.step;
  }

  #change(index: number): void {
    const step = this.#steps[index];
    if (!step) return;
    this.#index = index;
    this.#apply(step);
  }
}
