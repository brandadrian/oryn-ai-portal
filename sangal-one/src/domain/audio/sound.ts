/** Number between 0 and 1, `Math.random` in the game. */
export type Random = () => number;

/** A single note. Times are in seconds on the clock of the sound card. */
export interface Tone {
  wave: 'sine' | 'square' | 'sawtooth' | 'triangle';
  hertz: number;
  at: number;
  seconds: number;
  volume: number;
  /** Pitch at the end of the slide. */
  glideTo?: number | undefined;
  glideSeconds?: number | undefined;
  /** Hundredths of a semitone. */
  detune?: number | undefined;
  attack?: number | undefined;
  release?: number | undefined;
  /** Keeps the volume until the end instead of fading from the start. */
  isHeld?: boolean | undefined;
  lowpass?: number | undefined;
  lowpassTo?: number | undefined;
  resonance?: number | undefined;
}

/** Filtered noise that dies away, for drums, steps and doors. */
export interface Burst {
  filter: 'lowpass' | 'highpass' | 'bandpass';
  hertz: number;
  at: number;
  seconds: number;
  volume: number;
  resonance?: number | undefined;
}

/** Whatever plays notes: the sound card in the game, a list in the tests. */
export interface Instrument {
  tone: (tone: Tone) => void;
  burst: (burst: Burst) => void;
}
