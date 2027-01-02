import type { Instrument, Random } from './sound';

export const BELL_RANGE = 175;

/** Partials of a church bell, out of tune on purpose: pitch, volume and seconds to fade. */
const BELL_PARTIALS = [
  [0.5, 0.5, 5],
  [1, 0.55, 3.6],
  [1.19, 0.4, 2.8],
  [1.5, 0.25, 2.2],
  [2, 0.42, 2],
  [2.66, 0.16, 1.1],
  [3.01, 0.12, 0.8],
] as const;

export function playBell(instrument: Instrument, hertz: number, at: number, volume: number): void {
  for (const [pitch, share, release] of BELL_PARTIALS) {
    const partial = { hertz: hertz * pitch, volume: volume * share, release };
    instrument.tone({ wave: 'sine', at, seconds: 0.02, attack: 0.004, ...partial });
  }
  const clapper = { hertz: hertz * 5, resonance: 2, volume: volume * 0.25 };
  instrument.burst({ filter: 'bandpass', at, seconds: 0.04, ...clapper });
}

/** Rings the low or the high bells and returns the time of the next ringing. */
export function playBells(
  instrument: Instrument,
  bells: { low: readonly number[]; high: readonly number[] },
  distance: number,
  at: number,
  random: Random,
): number {
  const volume = 0.17 * (1 - distance / 190) ** 1.5 + 0.012;
  const strokes = 6 + Math.floor(random() * 5);
  const isLow = random() < 0.5;
  const chosen = isLow ? bells.low : bells.high;
  const pause = isLow ? 1.5 : 1.05;
  for (let i = 0; i < strokes; i++) {
    const hertz = chosen[i % chosen.length] ?? 0;
    playBell(instrument, hertz, at + 0.4 + i * pause, volume * (0.8 + random() * 0.2));
  }
  return at + strokes * 1.5 + 40 + random() * 35;
}

/** A bird sings a few notes. */
export function playBird(instrument: Instrument, at: number, random: Random): void {
  const pitch = 2600 + random() * 1700;
  const notes = 2 + Math.floor(random() * 5);
  const volume = 0.006 + random() * 0.01;
  for (let i = 0; i < notes; i++) {
    const hertz = pitch * (1 + random() * 0.12);
    const glideTo = pitch * (0.75 + random() * 0.5);
    instrument.tone({
      wave: 'sine',
      hertz,
      glideTo,
      at: at + i * 0.11,
      seconds: 0.05,
      volume,
      release: 0.03,
    });
  }
}
