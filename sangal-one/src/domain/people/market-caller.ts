/** Seconds after the start before the first call. */
const FIRST_CALL_AFTER = 1.5;

export interface CallerView {
  /** Metres from the player to the stall. */
  distance: number;
  /** Nobody else speaks and no window covers the game. */
  canCall: boolean;
}

export interface CallerSettings {
  calls: number;
  range: number;
  pause: readonly [shortest: number, longest: number];
  random: () => number;
  call: (index: number) => void;
}

/** When a seller calls: only with the player near, with a pause, the recordings in turn. */
export class MarketCaller {
  readonly #settings: CallerSettings;
  #wait = FIRST_CALL_AFTER;
  #next = 0;

  constructor(settings: CallerSettings) {
    this.#settings = settings;
  }

  update({ distance, canCall }: CallerView, seconds: number): void {
    const { calls, range, pause, random, call } = this.#settings;
    this.#wait = Math.max(0, this.#wait - seconds);
    if (this.#wait > 0 || distance > range || !canCall) return;
    call(this.#next);
    this.#next = (this.#next + 1) % calls;
    this.#wait = pause[0] + random() * (pause[1] - pause[0]);
  }
}
