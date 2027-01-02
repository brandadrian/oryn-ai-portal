import type { SongContent } from '../../content/schemas/radio';
import { readScore, type ScoreNote } from './notes';

export type SongChord = SongContent['chords'][string];

export interface SongBar {
  chord: SongChord;
  notes: ScoreNote[];
  isForClarinet: boolean;
  section: string;
  /** Position within the section. */
  index: number;
  isRepeat: boolean;
  isLast: boolean;
}

const CLARINET = 'C:';
/** The last of three rounds is played a whole tone higher. */
const KEY_CHANGES = [0, 0, 2];

/** A composed piece, written out bar by bar. */
export class Song {
  readonly scale: readonly number[];
  readonly #bars: SongBar[];

  constructor(content: SongContent) {
    this.scale = content.scale;
    const played = new Set<string>();
    this.#bars = content.order.flatMap((name) => {
      const bars = writeOut(content, name, played.has(name));
      played.add(name);
      return bars;
    });
  }

  /** The bar, how often the song was played before and by how many semitones it is moved up. */
  barAt(bar: number): SongBar & { round: number; shift: number } {
    const found = this.#bars[bar % this.#bars.length];
    if (!found) throw new Error('The song has no bars');
    const round = Math.floor(bar / this.#bars.length);
    return { ...found, round, shift: KEY_CHANGES[round % KEY_CHANGES.length] ?? 0 };
  }
}

function writeOut({ sections, chords }: SongContent, name: string, isRepeat: boolean): SongBar[] {
  const section = sections[name];
  if (!section) throw new Error(`The song has no section ${name}`);
  const names = section.chords.split(' ');
  return names.map((chordName, index) => {
    const chord = chords[chordName];
    if (!chord) throw new Error(`The song has no chord ${chordName}`);
    const score = (isRepeat ? section.repeat?.[index] : undefined) ?? section.bars[index] ?? '';
    const isForClarinet = score.startsWith(CLARINET);
    return {
      chord,
      notes: readScore(isForClarinet ? score.slice(CLARINET.length) : score),
      isForClarinet,
      section: name,
      index,
      isRepeat,
      isLast: index === names.length - 1,
    };
  });
}
