// When somebody behind a counter greets. Once per visit, and never with the same words twice in a row
const LEFT_M = 6;
/** Time to come through the door first */
const DELAY_S = 0.6;

export interface ShopVisit {
  isInside: boolean;
  /** From the door to the player */
  distance: number;
  canSpeak: boolean;
}

export class ShopHost {
  readonly #greetings: readonly string[];
  readonly #say: (line: string) => void;
  #next = 0;
  #inside = 0;
  #hasGreeted = false;

  constructor(greetings: readonly string[], say: (line: string) => void) {
    this.#greetings = greetings;
    this.#say = say;
  }

  update(seconds: number, { isInside, distance, canSpeak }: ShopVisit): void {
    if (!isInside) {
      this.#inside = 0;
      // Who only steps to the door and back is still the same guest
      if (distance > LEFT_M) this.#hasGreeted = false;
      return;
    }
    this.#inside += seconds;
    if (this.#hasGreeted || this.#inside < DELAY_S || !canSpeak) return;
    this.#hasGreeted = true;
    const line = this.#greetings[this.#next % this.#greetings.length];
    this.#next++;
    if (line) this.#say(line);
  }
}
