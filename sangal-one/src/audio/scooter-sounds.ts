import type { Burst, Tone } from '../domain/audio/sound';

/** Sounds of the rental scooter: quiet electric motor, bicycle bell and lock. The mixer comes from the game's sound. */
export interface ScooterMixer {
  context: () => AudioContext;
  /** Bus for sound effects */
  effects: () => AudioNode;
  isPlaying: () => boolean;
  /** The player listens on the phone: small speakers need a louder hum */
  isPhone: () => boolean;
  gainNode: (volume: number, target: AudioNode) => GainNode;
  tone: (target: AudioNode, note: Note) => void;
  burst: (target: AudioNode, noise: Noise) => void;
}

export interface Note {
  wave: Tone['wave'];
  frequency: number;
  at: number;
  duration: number;
  volume: number;
  /** Release and attack in seconds */
  envelope?: { r?: number; a?: number };
}

/** Filtered noise */
export interface Noise {
  at: number;
  duration: number;
  volume: number;
  filter: Burst['filter'];
  frequency: number;
  quality?: number;
}

export interface Riding {
  speed: number;
  topSpeed: number;
  isPushing: boolean;
}

const HUM_VOICES: { wave: OscillatorType; ratio: number; volume: number }[] = [
  { wave: 'triangle', ratio: 1, volume: 0.5 },
  { wave: 'sine', ratio: 2.01, volume: 0.3 },
  { wave: 'sine', ratio: 5.03, volume: 0.12 },
];
const HUM_BASE_HZ = 95;
const HUM_HZ_PER_MPS = 34;
const HUM_COASTING = 0.45;
const HUM_PHONE_BOOST = 1.6;

/** Bicycle bell: two strokes with bright overtones */
const BELL_TONES = [
  { frequency: 2093, volume: 0.11, ring: 0.5 },
  { frequency: 4230, volume: 0.05, ring: 0.3 },
  { frequency: 5610, volume: 0.025, ring: 0.16 },
];
const BELL_STROKES_S = [0, 0.17];

interface Hum {
  volume: GainNode;
  voices: { oscillator: OscillatorNode; ratio: number }[];
}

export class ScooterSounds {
  #mixer: ScooterMixer;
  #hum: Hum | null = null;

  constructor(mixer: ScooterMixer) {
    this.#mixer = mixer;
  }

  /** Higher with more speed; silent when off or standing */
  hum(isOn: boolean, riding: Riding): void {
    if (!this.#hum && !isOn) return;
    const { context } = this.#mixer;
    const hum = (this.#hum ??= this.#createHum());
    const speed = Math.abs(riding.speed);
    for (const { oscillator, ratio } of hum.voices)
      oscillator.frequency.setTargetAtTime(
        (HUM_BASE_HZ + speed * HUM_HZ_PER_MPS) * ratio,
        context().currentTime,
        0.07,
      );
    const load = riding.isPushing ? 1 : HUM_COASTING;
    const boost = this.#mixer.isPhone() ? HUM_PHONE_BOOST : 1;
    const loudness = (0.012 + 0.03 * Math.min(1, speed / riding.topSpeed)) * load * boost;
    hum.volume.gain.setTargetAtTime(isOn && speed > 0.15 ? loudness : 0, context().currentTime, 0.09);
  }

  ring(): void {
    const { isPlaying, tone, effects, context } = this.#mixer;
    if (!isPlaying()) return;
    for (const delay of BELL_STROKES_S)
      for (const { frequency, volume, ring } of BELL_TONES)
        tone(effects(), {
          wave: 'sine',
          frequency,
          at: context().currentTime + delay,
          duration: 0.01,
          volume,
          envelope: { r: ring, a: 0.002 },
        });
  }

  /** Click of the stand and two notes from the lock: up when rented, down when returned */
  lock(isRented: boolean): void {
    const { isPlaying, tone, burst, effects, context } = this.#mixer;
    if (!isPlaying()) return;
    const start = context().currentTime;
    burst(effects(), {
      at: start,
      duration: 0.05,
      volume: 0.16,
      filter: 'bandpass',
      frequency: 1700,
      quality: 1.4,
    });
    burst(effects(), {
      at: start + 0.07,
      duration: 0.04,
      volume: 0.1,
      filter: 'bandpass',
      frequency: 900,
      quality: 1.2,
    });
    const notes = isRented ? [880, 1320] : [1180, 790];
    notes.forEach((frequency, i) => {
      tone(effects(), {
        wave: 'sine',
        frequency,
        at: start + 0.14 + i * 0.1,
        duration: 0.07,
        volume: 0.05,
        envelope: { r: 0.08 },
      });
    });
  }

  #createHum(): Hum {
    const { context, gainNode, effects } = this.#mixer;
    const audio = context();
    const volume = gainNode(0, effects());
    const softener = audio.createBiquadFilter();
    softener.type = 'lowpass';
    softener.frequency.value = 1500;
    softener.connect(volume);
    const voices = HUM_VOICES.map(({ wave, ratio, volume: share }) => {
      const oscillator = audio.createOscillator();
      oscillator.type = wave;
      oscillator.connect(gainNode(share, softener));
      oscillator.start();
      return { oscillator, ratio };
    });
    return { volume, voices };
  }
}
