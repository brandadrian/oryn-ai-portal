// One Döner from the order to the hand of the player, see FR-133

/** Less than 4 seconds */
export const CUTTING_SECONDS = 3.4;

export interface OrderingGuest {
  isInside: boolean;
  /** Near enough to take the Döner from the hand of the man */
  isInReach: boolean;
}

export class DoenerOrder {
  #kind: number | null = null;
  #left = 0;

  get isRunning(): boolean {
    return this.#kind !== null;
  }

  get isCutting(): boolean {
    return this.isRunning && this.#left > 0;
  }

  start(kind: number): void {
    if (this.isRunning) return;
    this.#kind = kind;
    this.#left = CUTTING_SECONDS;
  }

  /** Returns the kind at the moment it is handed over. Whoever leaves the shop before gets nothing. */
  update(seconds: number, { isInside, isInReach }: OrderingGuest): number | null {
    if (!isInside) this.#kind = null;
    if (this.#kind === null) return null;
    this.#left = Math.max(0, this.#left - Math.max(0, seconds));
    if (this.#left > 0 || !isInReach) return null;
    const kind = this.#kind;
    this.#kind = null;
    return kind;
  }
}
