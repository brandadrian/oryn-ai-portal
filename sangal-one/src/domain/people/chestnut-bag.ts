/** Metres from the counter within which the player can buy. */
const COUNTER_REACH = 1.7;
const EATING_SECONDS = 24;
const NEXT_BAG_AFTER = 8;

export interface BuyerView {
  /** Metres from the player to the front of the counter. */
  distance: number;
  isDriving: boolean;
  /** A window covers the game or another question is open. */
  isBusy: boolean;
}

/** The bag of chestnuts: when it can be bought and how long the player eats from it. */
export class ChestnutBag {
  #left = 0;

  get isEating(): boolean {
    return this.#left > 0;
  }

  /** Seconds of eating that are left. */
  get left(): number {
    return this.#left;
  }

  canBuy({ distance, isDriving, isBusy }: BuyerView): boolean {
    const hasJustBought = this.#left > EATING_SECONDS - NEXT_BAG_AFTER;
    return !isDriving && !isBusy && !hasJustBought && distance < COUNTER_REACH;
  }

  buy(): void {
    this.#left = EATING_SECONDS;
  }

  /** Whoever gets into a vehicle puts the bag away. */
  update(seconds: number, isDriving: boolean): void {
    this.#left = isDriving ? 0 : Math.max(0, this.#left - seconds);
  }
}
