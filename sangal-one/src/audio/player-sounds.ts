import type { Instrument } from '../domain/audio/sound';

interface RunningSound {
  effects: Instrument;
  now: number;
}

const GRUMBLE_PULSES = 7;

/** Sounds of the player's figure: punching and grumbling. */
export class PlayerSounds {
  #running: () => RunningSound | null;

  /** `running` returns null while the sound is off. */
  constructor(running: () => RunningSound | null) {
    this.#running = running;
  }

  /** The fist goes through the air. */
  swing(): void {
    const sound = this.#running();
    sound?.effects.burst({
      filter: 'bandpass',
      hertz: 900,
      at: sound.now,
      seconds: 0.12,
      volume: 0.12,
      resonance: 0.7,
    });
  }

  hit(): void {
    const sound = this.#running();
    if (!sound) return;
    const { effects, now } = sound;
    effects.burst({ filter: 'lowpass', hertz: 700, at: now, seconds: 0.1, volume: 0.5 });
    effects.tone({ wave: 'sine', hertz: 170, glideTo: 60, at: now, seconds: 0.12, volume: 0.4 });
    effects.tone({
      wave: 'triangle',
      hertz: 900,
      glideTo: 1500,
      at: now + 0.02,
      seconds: 0.25,
      volume: 0.06,
    });
  }

  /** A rolling «prrr» that ends in a «c». */
  grumble(): void {
    const sound = this.#running();
    if (!sound) return;
    const { effects, now } = sound;
    for (let i = 0; i < GRUMBLE_PULSES; i++)
      effects.tone({
        wave: 'sawtooth',
        hertz: 92 - i * 2,
        at: now + 0.06 + i * 0.033,
        seconds: 0.016,
        volume: 0.1,
        lowpass: 620,
        release: 0.012,
      });
    effects.burst({ filter: 'lowpass', hertz: 500, at: now, seconds: 0.05, volume: 0.12 });
    effects.burst({
      filter: 'bandpass',
      hertz: 4300,
      at: now + 0.31,
      seconds: 0.17,
      volume: 0.09,
      resonance: 1.2,
    });
  }
}
