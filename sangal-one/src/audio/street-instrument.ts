import type { MusicianContent } from '../content/schemas/street-musicians';
import type { Note } from '../domain/music/tune';
import { playBurst, playTone } from './play-notes';
import type { Studio } from './studio';

/** Notes are handed to the sound card this far ahead, so that a busy picture does not make gaps. */
const AHEAD_SECONDS = 0.3;
const FOLLOW_SECONDS = 0.1;
/** Quiet enough that voices and murmur stay audible next to it. */
const VOLUMES = { melody: 0.055, bass: 0.05, chord: 0.016, tap: 0.05 };

type Instrument = MusicianContent['instrument'];

/** Two reeds a little out of tune give the Örgeli its shimmer, the clarinet sounds hollow and alone. */
const SOUNDS = {
  oergeli: { wave: 'sawtooth', detunes: [-7, 7], lowpass: 2600, attack: 0.025 },
  clarinet: { wave: 'square', detunes: [0], lowpass: 1700, attack: 0.04 },
} as const;

/** The instrument of one street musician. */
export class StreetInstrument {
  readonly #kind: Instrument;
  #gain: GainNode | null = null;
  #panner: StereoPannerNode | null = null;
  /** Number of the next note to hand over. */
  #next = 0;
  #position = 0;

  constructor(kind: Instrument) {
    this.#kind = kind;
  }

  /** `position` is where the tune stands in seconds. `gain` 0 leaves the notes out. */
  play(studio: Studio, notes: readonly Note[], position: number, gain: number, pan: number): void {
    if (position < this.#position) this.#next = 0;
    this.#position = position;
    const [out, panner] = this.#nodes(studio);
    studio.glide(out.gain, gain, FOLLOW_SECONDS);
    studio.glide(panner.pan, pan, FOLLOW_SECONDS);
    for (; (notes[this.#next]?.at ?? Infinity) < position + AHEAD_SECONDS; this.#next++) {
      const note = notes[this.#next];
      // Notes that are already over, for example after coming closer, are not played late
      if (note && gain > 0 && note.at > position - 0.1) this.#sound(studio, out, note, position);
    }
  }

  silence(studio: Studio): void {
    if (this.#gain) studio.glide(this.#gain.gain, 0, FOLLOW_SECONDS);
  }

  #sound(studio: Studio, to: AudioNode, { at, seconds, hertz, part }: Note, position: number): void {
    const start = studio.now + Math.max(0, at - position);
    // The tap of his foot
    if (part === 'tap') {
      const tap = { filter: 'lowpass', hertz, at: start, seconds, volume: VOLUMES.tap } as const;
      playBurst(studio.noise, to, tap, studio.random);
      return;
    }
    const { wave, detunes, lowpass, attack } = SOUNDS[this.#kind];
    for (const detune of part === 'melody' ? detunes : [0])
      playTone(studio.context, to, {
        wave: part === 'bass' ? 'triangle' : wave,
        hertz,
        at: start,
        seconds: seconds * 0.92,
        volume: VOLUMES[part],
        detune,
        attack,
        release: 0.05,
        isHeld: true,
        lowpass,
      });
  }

  #nodes(studio: Studio): [GainNode, StereoPannerNode] {
    if (!this.#gain || !this.#panner) {
      this.#panner = new StereoPannerNode(studio.context);
      this.#panner.connect(studio.effectsBus);
      this.#gain = studio.createGain(0, this.#panner);
    }
    return [this.#gain, this.#panner];
  }
}
