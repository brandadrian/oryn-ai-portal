/** So long after the greeting Pipo does not call «Hoi mitänaaaand» on top of it. */
const QUIET_SECONDS = 30;

/** Pipo's «Hoi mitenand»: asked for when the game starts, said once, as soon as it can be heard. */
export class StartGreeting {
  readonly #greet: () => void;
  #state: 'idle' | 'pending' | 'said' = 'idle';
  #quietLeft = 0;

  constructor(greet: () => void) {
    this.#greet = greet;
  }

  /** While true, the usual call of Pipo waits. */
  get holdsHello(): boolean {
    return this.#state === 'pending' || this.#quietLeft > 0;
  }

  /** The game starts. Only the first time counts. */
  start(): void {
    if (this.#state === 'idle') this.#state = 'pending';
  }

  update(canBeHeard: boolean, seconds: number): void {
    this.#quietLeft = Math.max(0, this.#quietLeft - seconds);
    if (this.#state !== 'pending' || !canBeHeard) return;
    this.#state = 'said';
    this.#quietLeft = QUIET_SECONDS;
    this.#greet();
  }
}
