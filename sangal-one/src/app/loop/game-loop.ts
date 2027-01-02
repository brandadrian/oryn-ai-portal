export interface GameLoopParts {
  /** False lets a refresh of the screen pass without a picture */
  isDue: (now: number) => boolean;
  /** An open window stops everything */
  isPaused: () => boolean;
  /** The large map stops the city, but the displays go on */
  isMapOpen: () => boolean;
  /** Gets the time since the last picture in milliseconds */
  measure: (gap: number) => void;
  /** Moves everything. `dt` is in seconds, 0 while the map is open */
  advance: (dt: number, now: number) => void;
  draw: (dt: number, now: number) => void;
}

/** After a break nothing may jump further than in this time */
const LONGEST_STEP_S = 0.08;

export class GameLoop {
  readonly #parts: GameLoopParts;
  #last: number;

  constructor(parts: GameLoopParts, now: number) {
    this.#parts = parts;
    this.#last = now;
  }

  /** Time of the last picture */
  get last(): number {
    return this.#last;
  }

  start(): void {
    const run = (now: number) => {
      // An error in one picture must not stop the game
      try {
        this.tick(now);
      } catch (error) {
        console.error(error);
      }
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }

  /** Called for each refresh of the screen. */
  tick(now: number): void {
    if (this.#parts.isDue(now)) this.step(now);
  }

  step(now: number): void {
    const { isPaused, isMapOpen, measure, advance, draw } = this.#parts;
    const gap = now - this.#last;
    this.#last = now;
    if (isPaused()) return;
    const isOpen = isMapOpen();
    if (!isOpen) measure(gap);
    const dt = isOpen ? 0 : Math.min(LONGEST_STEP_S, gap / 1000);
    advance(dt, now);
    // Somebody may have opened or closed the map in the meantime
    if (!isMapOpen()) draw(dt, now);
  }
}
