const SEMITONES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const DEEPEST_BASS = 38;

/** Notes are MIDI numbers: 69 is a' with 440 hertz, 12 more is one octave higher. */
export interface ScoreNote {
  /** Steps since the start of the bar. */
  at: number;
  note: number;
  steps: number;
}

export const hertzOf = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** Position of a note within its octave, 0 is c. */
export const pitchClassOf = (note: number): number => ((note % 12) + 12) % 12;

/** The same tone in the octave that starts at `lowest`. */
export const fromLowest = (note: number, lowest: number): number => lowest + pitchClassOf(note - lowest);

export const bassNote = (note: number): number => fromLowest(note, DEEPEST_BASS);

/** The fifth in the alternating bass, below the root where there is room for it. */
export const fifthOf = (bass: number): number => (bass > 43 ? bass - 5 : bass + 7);

/** Distance down to the second voice: a third that belongs to the scale. */
export const thirdBelow = (note: number, scale: readonly number[]): number =>
  [-3, -4].find((distance) => scale.includes(pitchClassOf(note + distance))) ?? -4;

/** Reads a bar such as `d5/2 eb5 r f#5/3`. */
export function readScore(score: string): ScoreNote[] {
  const notes: ScoreNote[] = [];
  let at = 0;
  for (const word of score.trim().split(/\s+/)) {
    const [name = '', length = '1'] = word.split('/');
    const [, letter = '', sign, octave] = /^([a-g])([#b]?)(\d)$/.exec(name) ?? [];
    const semitone = SEMITONES[letter];
    if (semitone !== undefined) {
      const shift = sign === '#' ? 1 : sign === 'b' ? -1 : 0;
      notes.push({ at, note: semitone + shift + 12 * (Number(octave) + 1), steps: Number(length) });
    }
    at += Number(length);
  }
  return notes;
}
