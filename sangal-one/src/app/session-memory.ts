export interface Spot {
  x: number;
  z: number;
  angle: number;
}

interface StoredSession {
  spot: Spot;
  savedAt: number;
  restarts: number;
}

const STORAGE_KEY = 'sangal.session';
const MAX_AGE_MS = 30 * 60_000;
const MAX_RESTARTS = 2;
const STABLE_AFTER_MS = 60_000;

/**
 * Remembers the place of the player, so that the game goes on there when the browser throws the page away,
 * for example because a phone runs out of memory. A page that is left on purpose starts with the start screen.
 */
export class SessionMemory {
  readonly #storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  readonly #now: () => number;
  readonly #startedAt: number;
  #restarts = 0;

  constructor(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, now: () => number = Date.now) {
    this.#storage = storage;
    this.#now = now;
    this.#startedAt = now();
  }

  /** The place of an interrupted game, or null. After several interruptions in a row the start screen is safer. */
  takeInterrupted(): Spot | null {
    const stored = this.#read();
    this.forget();
    if (!stored || this.#now() - stored.savedAt > MAX_AGE_MS || stored.restarts >= MAX_RESTARTS) return null;
    this.#restarts = stored.restarts + 1;
    return stored.spot;
  }

  remember(spot: Spot): void {
    const savedAt = this.#now();
    if (savedAt - this.#startedAt > STABLE_AFTER_MS) this.#restarts = 0;
    const session: StoredSession = { spot, savedAt, restarts: this.#restarts };
    try {
      this.#storage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Private browsing without storage: the game works, it only forgets the place
    }
  }

  forget(): void {
    try {
      this.#storage.removeItem(STORAGE_KEY);
    } catch {
      // See remember()
    }
  }

  #read(): StoredSession | null {
    try {
      return JSON.parse(this.#storage.getItem(STORAGE_KEY) ?? 'null') as StoredSession | null;
    } catch {
      return null;
    }
  }
}
