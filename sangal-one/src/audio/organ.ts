import type { SoundsContent } from '../content/schemas/sounds';
import { nearness } from '../domain/audio/loudness';
import { hertzOf, PRELUDE_BARS, PRELUDE_FIGURE } from '../domain/audio/organ-piece';
import { distanceBetween, type Point } from '../shared/geometry';
import type { Studio } from './studio';

const VOLUME = 0.1;
const NOTE_SECONDS = 0.21;
const NOTE_VOLUME = 0.12;
const PEDAL_VOLUME = 0.14;
const BAR_SECONDS = NOTE_SECONDS * PRELUDE_FIGURE.length * 2;
const PORTAL_RANGE = 14;
/** Pipes of a stop: multiple of the note and share of the volume */
const PIPES = [
  [1, 1],
  [2, 0.45],
  [3, 0.18],
  [4, 0.12],
] as const;

interface Note {
  hertz: number;
  at: number;
  seconds: number;
  volume: number;
}

interface Playing {
  input: GainNode;
  filter: BiquadFilterNode;
}

/** An organ in a church: heard through the walls nearby, clearest at the portal. */
export class Organ {
  readonly #organ: SoundsContent['organ'];
  #playing: Playing | null = null;
  #next = 0;
  #bar = 0;

  constructor(organ: SoundsContent['organ']) {
    this.#organ = organ;
  }

  update(studio: Studio, listener: Point | null): void {
    const {
      place: [x, z],
      portal: [portalX, portalZ],
      range,
    } = this.#organ;
    const level = listener ? nearness(distanceBetween({ x, z }, listener), range) : 0;
    const atPortal = listener
      ? nearness(distanceBetween({ x: portalX, z: portalZ }, listener), PORTAL_RANGE)
      : 0;
    const volume = VOLUME * Math.min(1, level + atPortal);
    if (volume <= 0) {
      this.#end(studio);
      return;
    }
    this.#playing ??= this.#start(studio);
    // Slow, so that it fades in and out
    studio.glide(this.#playing.input.gain, volume, 0.8);
    studio.glide(this.#playing.filter.frequency, 350 + 2600 * atPortal, 0.5);
    if (this.#next < studio.now + 0.5) this.#playBar(studio, this.#playing.input);
  }

  #playBar(studio: Studio, to: AudioNode): void {
    const at = Math.max(this.#next, studio.now + 0.05);
    const chord = PRELUDE_BARS[this.#bar % PRELUDE_BARS.length];
    if (!chord) return;
    for (let half = 0; half < 2; half++)
      for (const [step, index] of PRELUDE_FIGURE.entries()) {
        const start = at + (half * PRELUDE_FIGURE.length + step) * NOTE_SECONDS;
        this.#note(studio, to, {
          hertz: hertzOf(chord[index]),
          at: start,
          seconds: NOTE_SECONDS * 1.3,
          volume: NOTE_VOLUME,
        });
      }
    // The pedal holds the lowest note, one octave down
    this.#note(studio, to, { hertz: hertzOf(chord[0] - 12), at, seconds: BAR_SECONDS, volume: PEDAL_VOLUME });
    this.#bar++;
    // A breath before the piece starts again
    const pause = this.#bar % PRELUDE_BARS.length === 0 ? BAR_SECONDS : 0;
    this.#next = at + BAR_SECONDS + pause;
  }

  #note(studio: Studio, to: AudioNode, { hertz, at, seconds, volume }: Note): void {
    const edge = studio.createGain(0, to);
    edge.gain.setValueAtTime(0, at);
    edge.gain.linearRampToValueAtTime(volume, at + 0.04);
    edge.gain.setValueAtTime(volume, at + seconds);
    edge.gain.linearRampToValueAtTime(0, at + seconds + 0.12);
    for (const [multiple, share] of PIPES) {
      const pipe = new OscillatorNode(studio.context, { frequency: hertz * multiple });
      const part = studio.createGain(share, edge);
      pipe.connect(part);
      pipe.onended = () => {
        part.disconnect();
        if (multiple === 1) edge.disconnect();
      };
      pipe.start(at);
      pipe.stop(at + seconds + 0.15);
    }
  }

  #start(studio: Studio): Playing {
    const filter = new BiquadFilterNode(studio.context, { type: 'lowpass', frequency: 350 });
    filter.connect(studio.effectsBus);
    this.#next = 0;
    this.#bar = 0;
    return { input: studio.createGain(0, filter), filter };
  }

  #end(studio: Studio): void {
    const ended = this.#playing;
    if (!ended) return;
    this.#playing = null;
    studio.glide(ended.input.gain, 0, 0.3);
    setTimeout(() => {
      ended.input.disconnect();
      ended.filter.disconnect();
    }, 1500);
  }
}
