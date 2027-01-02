import type { ImprovisedStation } from '../../../content/schemas/radio';
import { Melody } from '../melody';
import type { Instrument, Random } from '../sound';

/** The sound of the station goes out directly and, where wanted, into the reverb. */
export interface Band {
  dry: Instrument;
  echo: Instrument;
}

/** The smallest step of the music. `seconds` is its length. */
export interface Step {
  at: number;
  step: number;
  bar: number;
  seconds: number;
}

export interface StylePlayer {
  step: (step: Step) => void;
  /** Called every sixteen bars. */
  renew: () => void;
}

export interface Improvisation {
  band: Band;
  chord: readonly number[];
  melody: Melody;
  random: Random;
}

export type ImprovisedStyle = (step: Step, improvisation: Improvisation) => void;

/** Joins a style with the chords of the station and a tune that changes from time to time. */
export function improvise(
  station: ImprovisedStation,
  style: ImprovisedStyle,
  band: Band,
  random: Random,
): StylePlayer {
  const { chords, form, stepsPerBar } = station;
  const createMelody = () => new Melody(station.melody, stepsPerBar, random);
  let melody = createMelody();
  return {
    step(step) {
      const index = form ? form[step.bar % form.length] : step.bar % chords.length;
      style(step, { band, chord: chords[index ?? 0] ?? [], melody, random });
    },
    renew() {
      melody = createMelody();
    },
  };
}
