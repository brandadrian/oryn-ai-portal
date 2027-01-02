/** Returns the next number from 0 up to, but not including 1. */
export type Random = () => number;

const MULTIPLIER = 16807;
const MODULUS = 2147483647;

/** Start of the sequence that all painted surfaces share. Another value changes the look of the whole city. */
export const CITY_SEED = 98;

/** The same seed always gives the same sequence, so the city looks the same after every start. */
export function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * MULTIPLIER) % MODULUS;
    return state / MODULUS;
  };
}

export function pickFrom<Item>(items: readonly [Item, ...Item[]], random: Random): Item {
  return items[Math.floor(random() * items.length)] ?? items[0];
}
