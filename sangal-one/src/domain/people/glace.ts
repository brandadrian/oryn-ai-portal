// The Glace from the Milchhüsli: when it can be fetched, how long it lasts and what ends it

/** Less than 30 seconds, see FR-110 */
export const EATING_SECONDS = 28;
export const COUNTER_REACH_M = 1.8;

export interface GlaceEater {
  distanceToCounter: number;
  isDriving: boolean;
  isInWater: boolean;
}

export class Glace {
  #left = 0;

  get secondsLeft(): number {
    return this.#left;
  }

  canOrder({ distanceToCounter, isDriving, isInWater }: GlaceEater): boolean {
    return this.#left === 0 && !isDriving && !isInWater && distanceToCounter < COUNTER_REACH_M;
  }

  take(): void {
    this.#left = EATING_SECONDS;
  }

  /** Water or a vehicle end the Glace at once. The first picture of the game can lie before its clock, `seconds` is negative then */
  update(seconds: number, { isDriving, isInWater }: Omit<GlaceEater, 'distanceToCounter'>): void {
    this.#left = isDriving || isInWater ? 0 : Math.max(0, this.#left - Math.max(0, seconds));
  }
}
