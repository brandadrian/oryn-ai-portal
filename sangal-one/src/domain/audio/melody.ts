import type { ImprovisedStation } from '../../content/schemas/radio';
import type { Random } from './sound';

const LOWEST = -3;
const HIGHEST = 5;

type Motif = (number | null)[];

/** A made-up tune over eight bars. Its motifs come back in the order A B A C, so that it sounds composed. */
export class Melody {
  #settings: ImprovisedStation['melody'];
  #bars: Motif[];
  #start: number;
  /** Steps of the scale above the start. */
  #height = 0;

  constructor(settings: ImprovisedStation['melody'], stepsPerBar: number, random: Random) {
    this.#settings = settings;
    const motif = () => createMotif(stepsPerBar, settings.density, random);
    const main = motif();
    const second = motif();
    const third = motif();
    this.#bars = [main, second, main, third, main, second, third, main];
    this.#start = Math.floor(random() * 3) + 2;
  }

  /** The note on this step or null. Every call moves the tune on, so ask exactly once per step. */
  noteAt(bar: number, step: number, chord: readonly number[]): number | null {
    const move = this.#bars[bar % this.#bars.length]?.[step] ?? null;
    if (move === null) return null;
    this.#height = Math.max(LOWEST, Math.min(HIGHEST, this.#height + move));
    const { scale, root } = this.#settings;
    const index = this.#start + this.#height;
    const octave = Math.floor(index / scale.length);
    const note = (scale[index - octave * scale.length] ?? 0) + 12 * octave + root;
    return step % 4 === 0 ? nearestChordNote(note, chord) : note;
  }
}

/** One entry per step: null is silence, a number moves the tune up or down the scale. */
function createMotif(steps: number, density: number, random: Random): Motif {
  return Array.from({ length: steps }, (_, step) => {
    const chance = step % 4 === 0 ? density : density * (step % 2 ? 0.25 : 0.62);
    return random() < chance ? Math.floor(random() * 5) - 2 : null;
  });
}

/** The chord note, in any octave, that lies closest. The first one wins a tie. */
export function nearestChordNote(note: number, chord: readonly number[]): number {
  let nearest = note;
  let smallest = 9;
  for (const chordNote of chord) {
    for (let shift = -24; shift <= 36; shift += 12) {
      const distance = Math.abs(chordNote + shift - note);
      if (distance < smallest) {
        smallest = distance;
        nearest = chordNote + shift;
      }
    }
  }
  return nearest;
}
