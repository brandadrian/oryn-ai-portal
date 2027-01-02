import type { Instrument, Random } from './sound';

/** Quieter horns are not worth the work of the sound card. */
const QUIETEST_HORN = 0.004;

/** Start and length in seconds of each blast of a stranger's horn: cars twice short, the bus once long */
export const HORN_BLASTS: Record<string, [number, number][]> & { usual: [number, number][] } = {
  usual: [
    [0, 0.18],
    [0.28, 0.18],
  ],
  van: [[0, 0.6]],
  bus: [[0, 1]],
};

/** `near` is the nearness of a stranger's vehicle, or 'own' for the vehicle of the player. */
export function playHorn(
  instrument: Instrument,
  chord: readonly number[],
  at: number,
  near: number | 'own',
  blasts = HORN_BLASTS.usual,
): void {
  const isOwn = near === 'own';
  const volume = isOwn ? 0.16 : 0.3 * near;
  if (volume < QUIETEST_HORN) return;
  for (const [after, seconds] of isOwn ? [[0, 0.42] as const] : blasts)
    for (const hertz of chord) {
      const note = { hertz, at: at + after, seconds, isHeld: true, attack: 0.015 };
      instrument.tone({ ...note, wave: 'sawtooth', volume: volume * 0.5, lowpass: 2100 });
      instrument.tone({ ...note, wave: 'square', volume: volume * 0.28, lowpass: 1500 });
    }
}

/** Two glasses touch: short high tones that ring out. */
export function playClink(instrument: Instrument, volume: number, at: number, random: Random): void {
  const hertz = 2300 + random() * 900;
  for (const [after, share] of [
    [0, 1],
    [0.07, 0.7],
  ] as const)
    for (const [partial, part] of [
      [1, 1],
      [2.4, 0.5],
    ] as const)
      instrument.tone({
        wave: 'sine',
        hertz: hertz * partial,
        at: at + after,
        seconds: 0.25,
        volume: volume * share * part,
      });
}

export function playDoor(instrument: Instrument, at: number): void {
  instrument.burst({ filter: 'lowpass', hertz: 420, at, seconds: 0.12, volume: 0.3 });
  instrument.tone({ wave: 'sine', hertz: 110, glideTo: 55, at, seconds: 0.1, volume: 0.25 });
  instrument.burst({ filter: 'highpass', hertz: 2500, at: at + 0.03, seconds: 0.05, volume: 0.08 });
}

/** A vehicle hits something with `speed` metres per second. */
export function playBump(instrument: Instrument, speed: number, at: number): void {
  const weight = Math.min(1, speed / 12);
  instrument.burst({ filter: 'lowpass', hertz: 500, at, seconds: 0.18, volume: 0.2 + 0.4 * weight });
  instrument.tone({ wave: 'sine', hertz: 95, glideTo: 42, at, seconds: 0.14, volume: 0.3 * weight + 0.1 });
}

/** `swing` from 0 to 1: how far the legs swing. */
export function playFootstep(instrument: Instrument, swing: number, at: number, random: Random): void {
  const hertz = 500 + random() * 350;
  const volume = 0.05 + swing * 0.05;
  instrument.burst({ filter: 'bandpass', hertz, resonance: 1.1, at, seconds: 0.06, volume });
  instrument.burst({ filter: 'highpass', hertz: 2400, at: at + 0.02, seconds: 0.03, volume: 0.018 });
}
