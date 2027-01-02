/** Draws the shadows less often on weak devices. `needsUpdate` is the switch of Three.js. */
export class ShadowTimer {
  readonly #gapMs: number;
  #drawnAt = -1e9;
  #isWaiting = false;

  constructor(gapMs: number) {
    this.#gapMs = gapMs;
  }

  /** Postpones a wish for new shadows until enough time has passed. */
  update(shadows: { needsUpdate: boolean }, now: number): void {
    if (!this.#gapMs || !(shadows.needsUpdate || this.#isWaiting)) return;
    const isTime = now - this.#drawnAt >= this.#gapMs;
    if (isTime) this.#drawnAt = now;
    this.#isWaiting = !isTime;
    shadows.needsUpdate = isTime;
  }
}
