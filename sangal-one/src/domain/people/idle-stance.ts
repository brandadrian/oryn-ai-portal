import { createRandomFor } from '../../shared/random';
import type { CharacterId } from './player-character';

/** How somebody stands who has nothing to do. */
export interface IdleStance {
  /** 0 breathed out, 1 breathed in */
  breath: number;
  /** Where the hips are, in metres to the left of the figure. The leg on that side carries the weight. */
  shift: number;
  /** Where the head looks, in radians */
  turn: number;
  nod: number;
}

interface Manner {
  breathSeconds: number;
  /** How long the weight stays on a leg and how long the change takes */
  weight: { every: number; takes: number; reach: number };
  look: { every: number; takes: number; reach: number; nod: number };
  seed: number;
}

/** Saba stands at ease and looks around slowly, Ueli stands upright and is curious. */
const MANNERS: Record<CharacterId, Manner> = {
  saba: {
    breathSeconds: 4.6,
    weight: { every: 7.5, takes: 1.6, reach: 0.045 },
    look: { every: 5.2, takes: 1.3, reach: 0.34, nod: 0.05 },
    seed: 11,
  },
  ueli: {
    breathSeconds: 3.7,
    weight: { every: 10.5, takes: 1.1, reach: 0.024 },
    look: { every: 3.4, takes: 0.55, reach: 0.5, nod: 0.09 },
    seed: 52,
  },
};
/** The weight always changes by a good part, a small step would look like trembling. */
const LEAST_SHIFT = 0.55;
/** Every third look goes straight ahead. */
const LOOKS = 3;
const NOD_SEED = 5000;

const smooth = (share: number): number => {
  const part = Math.min(1, Math.max(0, share));
  return part * part * (3 - 2 * part);
};

/** Stays at a place for a while and then moves on smoothly to the next one. */
function wander(
  seconds: number,
  { every, takes }: { every: number; takes: number },
  placeOf: (turn: number) => number,
): number {
  const turn = Math.floor(seconds / every);
  const before = placeOf(turn - 1);
  return before + (placeOf(turn) - before) * smooth((seconds - turn * every) / takes);
}

export function idleStance(id: CharacterId, seconds: number): IdleStance {
  const { breathSeconds, weight, look, seed } = MANNERS[id];
  const chance = (turn: number, offset = 0): number => createRandomFor(seed + offset + turn)();
  return {
    breath: (1 - Math.cos((seconds / breathSeconds) * 2 * Math.PI)) / 2,
    shift: wander(seconds, weight, (turn) => {
      const side = turn % 2 === 0 ? 1 : -1;
      return side * weight.reach * (LEAST_SHIFT + (1 - LEAST_SHIFT) * chance(turn));
    }),
    turn: wander(seconds, look, (turn) => (turn % LOOKS === 0 ? 0 : look.reach * (2 * chance(turn) - 1))),
    nod: wander(seconds, look, (turn) => look.nod * (2 * chance(turn, NOD_SEED) - 1)),
  };
}

const SECONDS_TO_REST = 0.9;
const SECONDS_TO_START = 0.15;

/** How much of the stance shows, 0 to 1: it comes slowly and goes at once when the figure moves. */
export const easeCalm = (calm: number, isStill: boolean, seconds: number): number =>
  Math.min(1, Math.max(0, calm + (isStill ? seconds / SECONDS_TO_REST : -seconds / SECONDS_TO_START)));
