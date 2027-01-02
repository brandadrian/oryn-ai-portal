import type { Burst, Instrument, Tone } from '../../src/domain/audio/sound';

/** An instrument that only writes down what it should play. */
export function createRecorder(): Instrument & { tones: Tone[]; bursts: Burst[] } {
  const tones: Tone[] = [];
  const bursts: Burst[] = [];
  return {
    tones,
    bursts,
    tone: (tone) => {
      tones.push(tone);
    },
    burst: (burst) => {
      bursts.push(burst);
    },
  };
}

/** Random numbers that are the same in every run. */
export function createRandom(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
