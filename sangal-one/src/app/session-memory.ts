export interface Spot {
  x: number;
  z: number;
  angle: number;
}

interface StoredSession {
  spot: Spot;
  /** The player left the page, for example by a reload. Without this the browser threw it away. */
  left: boolean;
  restarts: number;
}

const STORAGE_KEY = 'sangal.session';
const MAX_RESTARTS = 2;
const STABLE_AFTER_MS = 60_000;

/**
 * Remembers the place of the player, so that the game goes on there after the page is loaded again.
 * One place per year of the city.
 */
export class SessionMemory {
  readonly #storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  readonly #key: string;
  readonly #now: () => number;
  readonly #startedAt: number;
  #restarts = 0;

  constructor(
    storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
    year: string,
    now: () => number = Date.now,
  ) {
    this.#storage = storage;
    this.#key = `${STORAGE_KEY}.${year}`;
    this.#now = now;
    this.#startedAt = now();
  }

  /**
   * The place to go on at, or null. The place stays stored, in case this page is interrupted before it saves
   * again. After several interruptions in a row the start screen is safer.
   */
  takeSaved(): Spot | null {
    const stored = this.#read();
    if (!stored || (!stored.left && stored.restarts >= MAX_RESTARTS)) {
      this.#forget();
      return null;
    }
    this.#restarts = stored.left ? 0 : stored.restarts + 1;
    this.#write({ spot: stored.spot, left: false, restarts: this.#restarts });
    return stored.spot;
  }

  remember(spot: Spot): void {
    if (this.#now() - this.#startedAt > STABLE_AFTER_MS) this.#restarts = 0;
    this.#write({ spot, left: false, restarts: this.#restarts });
  }

  /** The page is left on purpose, which does not count as an interruption. */
  leave(): void {
    const stored = this.#read();
    if (stored) this.#write({ ...stored, left: true, restarts: 0 });
  }

  #write(session: StoredSession): void {
    try {
      this.#storage.setItem(this.#key, JSON.stringify(session));
    } catch {
      // Private browsing without storage: the game works, it only forgets the place
    }
  }

  #forget(): void {
    try {
      this.#storage.removeItem(this.#key);
    } catch {
      // See #write()
    }
  }

  /** Null if nothing is stored or the entry cannot be used. */
  #read(): StoredSession | null {
    try {
      const stored = JSON.parse(this.#storage.getItem(this.#key) ?? 'null') as StoredSession | null;
      const { x, z, angle } = stored?.spot ?? {};
      return [x, z, angle].every(Number.isFinite) ? stored : null;
    } catch {
      return null;
    }
  }
}
