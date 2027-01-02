import type { EngineSound } from '../domain/audio/engine-sound';
import type { Studio } from './studio';

/** Small speakers swallow the low tones, a higher filter keeps the engine audible. */
const SMALL_SPEAKER_CUTOFF = 2.2;

/** A running engine: two waves an octave apart through a lowpass, and a tremble in idle. */
export class Engine {
  #studio: Studio;
  #cutoffFactor: number;
  #volume: GainNode;
  #filter: BiquadFilterNode;
  #high: OscillatorNode;
  #low: OscillatorNode;
  #tremble: OscillatorNode;
  #trembleDepth: GainNode;

  constructor(studio: Studio, isSmallSpeaker: boolean) {
    const { context } = studio;
    this.#studio = studio;
    this.#cutoffFactor = isSmallSpeaker ? SMALL_SPEAKER_CUTOFF : 1;
    this.#volume = studio.createGain(0, studio.effectsBus);
    this.#filter = new BiquadFilterNode(context, { type: 'lowpass', Q: 1.2 });
    this.#filter.connect(this.#volume);
    this.#high = new OscillatorNode(context, { type: 'sawtooth' });
    this.#high.connect(studio.createGain(0.5, this.#filter));
    this.#low = new OscillatorNode(context, { type: 'square' });
    this.#low.connect(studio.createGain(0.42, this.#filter));
    this.#tremble = new OscillatorNode(context);
    this.#trembleDepth = studio.createGain(0, this.#volume.gain);
    this.#tremble.connect(this.#trembleDepth);
    for (const oscillator of [this.#high, this.#low, this.#tremble]) oscillator.start();
  }

  set({ hertz, cutoff, volume, tremble }: EngineSound): void {
    const studio = this.#studio;
    studio.glide(this.#high.frequency, hertz * 2, 0.06);
    studio.glide(this.#low.frequency, hertz, 0.06);
    studio.glide(this.#filter.frequency, cutoff * this.#cutoffFactor, 0.08);
    studio.glide(this.#volume.gain, volume, 0.08);
    studio.glide(this.#tremble.frequency, hertz / 3, 0.1);
    studio.glide(this.#trembleDepth.gain, tremble, 0.1);
  }

  silence(): void {
    this.#studio.glide(this.#volume.gain, 0, 0.08);
    this.#studio.glide(this.#trembleDepth.gain, 0, 0.05);
  }
}
