import type { TuneContent } from '../../content/schemas/street-musicians';

/** One sound of a tune. Times are in seconds from its start. */
export interface Note {
  at: number;
  seconds: number;
  hertz: number;
  part: 'melody' | 'bass' | 'chord' | 'tap';
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const A4 = 440;

/** `F#4` to hertz, A4 = 440. */
export function hertzOf(name: string): number {
  const [, letter = 'A', sharp = '', octave = '4'] = /^([A-G])(#?)(\d)$/.exec(name) ?? [];
  const halfSteps = (STEPS[letter] ?? 9) + (sharp ? 1 : 0) - 9 + (Number(octave) - 4) * 12;
  return A4 * 2 ** (halfSteps / 12);
}

/** Bass and the other two notes of a chord such as `D`, `Am` or `E7`. */
function chordOf(name: string): { bass: number; upper: number[] } {
  const [, root = 'A', minor = ''] = /^([A-G]#?)(m?)/.exec(name) ?? [];
  const low = hertzOf(`${root}2`);
  const step = (halfSteps: number) => low * 2 * 2 ** (halfSteps / 12);
  return { bass: low, upper: [step(minor ? 3 : 4), step(7)] };
}

const barsOf = (melody: string) =>
  melody.split('|').map((bar) =>
    bar
      .trim()
      .split(/\s+/)
      .map((note) => note.split('/') as [string, string]),
  );

/** Bass on the beat and a short chord after it, for each half of a bar. */
function accompany(chords: string, at: number, seconds: number): Note[] {
  if (chords === '-') return [];
  const halves = chords.split(',');
  const first = halves[0] ?? '';
  return [first, halves[1] ?? first].flatMap((name, half) => {
    const { bass, upper } = chordOf(name);
    const beat = at + (half * seconds) / 2;
    const length = seconds / 4;
    return [
      { at: beat, seconds: length * 0.8, hertz: bass, part: 'bass' as const },
      ...upper.map((hertz) => ({ at: beat + length, seconds: length * 0.5, hertz, part: 'chord' as const })),
    ];
  });
}

/** One tap of the foot at the start of each group of the bar. */
function tap(groups: string, at: number, sixteenth: number): Note[] {
  let start = at;
  return groups.split(',').map((length) => {
    const note = { at: start, seconds: 0.09, hertz: 260, part: 'tap' as const };
    start += Number(length) * sixteenth;
    return note;
  });
}

const groupsOf = (taps: string) => taps.split(',').reduce((sum, length) => sum + Number(length), 0);

/** All sounds of a tune, in the order they start, and how long it lasts. */
export function playTune({ melody, chords = '', taps, speed, times }: TuneContent): {
  notes: Note[];
  seconds: number;
} {
  const sixteenth = 60 / speed;
  const chordList = chords.split(/\s+/).filter(Boolean);
  const notes: Note[] = [];
  let at = 0;
  for (let round = 0; round < times; round++)
    barsOf(melody).forEach((bar, index) => {
      const start = at;
      for (const [name, length] of bar) {
        const seconds = Number(length) * sixteenth;
        if (name !== 'r') notes.push({ at, seconds, hertz: hertzOf(name), part: 'melody' });
        at += seconds;
      }
      notes.push(...accompany(chordList[index] ?? '-', start, at - start));
      // A pick-up is not counted
      if (taps && (index > 0 || at - start >= groupsOf(taps) * sixteenth))
        notes.push(...tap(taps, start, sixteenth));
    });
  return { notes: notes.sort((first, second) => first.at - second.at), seconds: at };
}
