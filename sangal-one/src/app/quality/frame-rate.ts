// Limit and measurement of the pictures per second, see FR-101

/** 0 is no limit: one picture for each refresh of the screen */
export const FRAME_LIMITS = [30, 40, 50, 60, 0] as const;
export type FrameLimit = (typeof FRAME_LIMITS)[number];

const LIMIT_KEY = 'bilderProSekunde';
const COUNTER_KEY = 'bilderAnzeige';
/** A screen does not refresh at exactly even times */
const EARLY_MS = 2;
const MEASURE_MS = 500;

/** Lets only so many refreshes of the screen through, that the average meets the limit. */
export class FrameLimiter {
  #due = 0;

  isDue(now: number, limit: FrameLimit): boolean {
    if (limit === 0) return true;
    if (now < this.#due - EARLY_MS) return false;
    const interval = 1000 / limit;
    // After a break nothing is caught up
    this.#due = now - this.#due > interval ? now + interval : this.#due + interval;
    return true;
  }
}

/** Counts the pictures and tells the rate twice a second. */
export class FrameMeter {
  #since: number | null = null;
  #count = 0;

  count(now: number): number | null {
    if (this.#since === null) {
      this.#since = now;
      return null;
    }
    this.#count++;
    const passed = now - this.#since;
    if (passed < MEASURE_MS) return null;
    const rate = Math.round((this.#count * 1000) / passed);
    this.#since = now;
    this.#count = 0;
    return rate;
  }
}

export type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** The chosen limit and whether the rate is shown. Both are kept, if the browser allows it. */
export class FrameRate {
  limit: FrameLimit = 0;
  isShown = false;
  readonly #store: () => Store;

  constructor(store: () => Store) {
    this.#store = store;
    this.#access((kept) => {
      const limit = Number(kept.getItem(LIMIT_KEY));
      this.limit = FRAME_LIMITS.find((known) => known === limit) ?? 0;
      this.isShown = kept.getItem(COUNTER_KEY) === '1';
    });
  }

  setLimit(limit: number): void {
    this.limit = FRAME_LIMITS.find((known) => known === limit) ?? 0;
    this.#access((kept) => {
      kept.setItem(LIMIT_KEY, String(this.limit));
    });
  }

  setShown(isShown: boolean): void {
    this.isShown = isShown;
    this.#access((kept) => {
      kept.setItem(COUNTER_KEY, isShown ? '1' : '0');
    });
  }

  /** Without storage, as in some private windows, the game only forgets the choice. */
  #access(use: (kept: Store) => void): void {
    try {
      use(this.#store());
    } catch {
      // Nothing to do
    }
  }
}
