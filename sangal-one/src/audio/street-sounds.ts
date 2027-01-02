import type { Random } from '../shared/random';
import type { ScooterMixer } from './scooter-sounds';

type StreetMixer = Pick<ScooterMixer, 'context' | 'effects' | 'isPlaying' | 'tone' | 'burst'>;

const QUIETEST_CLICK = 0.01;
/** Overtones of a coin that is caught: frequency, volume, seconds after the start. */
const COIN_TONES: [number, number, number][] = [
  [2350, 0.05, 0],
  [3920, 0.035, 0],
  [5600, 0.018, 0],
  [2640, 0.05, 0.09],
  [4400, 0.035, 0.09],
  [6300, 0.016, 0.09],
];

/** Small sounds of the people in the street. `loudness` is 1 next to the player and 0 out of earshot. */
export class StreetSounds {
  readonly #mixer: StreetMixer;
  readonly #random: Random;

  constructor(mixer: StreetMixer, random: Random) {
    this.#mixer = mixer;
    this.#random = random;
  }

  cameraClick(loudness: number): void {
    const { isPlaying, context, effects, burst } = this.#mixer;
    if (!isPlaying() || loudness <= QUIETEST_CLICK) return;
    const at = context().currentTime;
    burst(effects(), { at, duration: 0.03, volume: 0.16 * loudness, filter: 'highpass', frequency: 3200 });
    burst(effects(), {
      at: at + 0.07,
      duration: 0.04,
      volume: 0.11 * loudness,
      filter: 'bandpass',
      frequency: 1700,
    });
  }

  coin(): void {
    const { isPlaying, context, effects, tone } = this.#mixer;
    if (!isPlaying()) return;
    const start = context().currentTime;
    for (const [frequency, volume, delay] of COIN_TONES)
      tone(effects(), {
        wave: 'sine',
        frequency,
        at: start + delay,
        duration: 0.03,
        volume,
        envelope: { r: 0.38, a: 0.002 },
      });
  }

  footstep(loudness: number): void {
    const { isPlaying, context, effects, burst } = this.#mixer;
    if (!isPlaying()) return;
    burst(effects(), {
      at: context().currentTime,
      duration: 0.06,
      volume: 0.05 * loudness,
      filter: 'bandpass',
      frequency: 520 + this.#random() * 250,
      quality: 1.1,
    });
  }
}
