import { bassNote, fifthOf, fromLowest, hertzOf, thirdBelow } from '../notes';
import type { Song, SongChord } from '../song';
import type { Instrument } from '../sound';
import { kick } from './drums';
import type { Step } from './style';

type SongBarNow = ReturnType<Song['barAt']>;

/** When and how loud somebody plays. */
export interface Timing {
  at: number;
  seconds: number;
  volume: number;
}

/** Tuba and bass drum: the root first, then the fifth. */
export function playBass(
  to: Instrument,
  { chord, shift }: SongBarNow,
  isSecond: boolean,
  drumVolume: number,
  { at, seconds }: Omit<Timing, 'volume'>,
): void {
  const root = bassNote(chord.root + shift);
  kick(to, at, drumVolume);
  const note = { hertz: hertzOf(isSecond ? fifthOf(root) : root), at, seconds, attack: 0.01, release: 0.06 };
  to.tone({ ...note, wave: 'sawtooth', volume: 0.17, lowpass: 560, lowpassTo: 220 });
  to.tone({ ...note, wave: 'triangle', volume: 0.22 });
}

/** Short chord of the horns between the beats. */
export function playOffbeat(to: Instrument, chord: SongChord, shift: number, timing: Timing): void {
  const filter = { lowpass: 1900, lowpassTo: 900 };
  for (const step of chord.steps) {
    const hertz = hertzOf(fromLowest(chord.root + shift + step, 57));
    const colour = { attack: 0.008, release: 0.04, detune: step % 2 ? 6 : -6 };
    to.tone({ wave: 'sawtooth', hertz, ...timing, ...filter, ...colour });
  }
}

/** Plays the notes of the song that start on this step. `share` is the sounding part of their length. */
export function playSongNotes(
  to: Instrument,
  song: Song,
  { notes, shift }: SongBarNow,
  { at, step, seconds }: Step,
  { isBrass, volume, share }: { isBrass: boolean; volume: number; share: number },
): void {
  for (const note of notes) {
    if (note.at !== step) continue;
    const timing = { at, seconds: note.steps * seconds * share, volume };
    if (isBrass) playBrass(to, note.note + shift, thirdBelow(note.note, song.scale), timing);
    else playClarinet(to, note.note + shift, timing);
  }
}

/** Two trumpets, the second one `third` semitones away. */
function playBrass(to: Instrument, note: number, third: number, timing: Timing): void {
  const first = { lowpass: 3300, lowpassTo: 1700, attack: 0.012, release: 0.05 };
  const second = { lowpass: 3000, lowpassTo: 1500, attack: 0.014, release: 0.05 };
  to.tone({ wave: 'sawtooth', hertz: hertzOf(note), ...timing, ...first });
  const volume = timing.volume * 0.85;
  to.tone({ wave: 'sawtooth', hertz: hertzOf(note + third), ...timing, ...second, volume });
}

/** Clarinet with an accordion behind it. */
function playClarinet(to: Instrument, note: number, timing: Timing): void {
  const hertz = hertzOf(note);
  const colour = { lowpass: 2300, lowpassTo: 1500, attack: 0.01, release: 0.05 };
  to.tone({ wave: 'square', hertz, ...timing, ...colour });
  for (const detune of [-11, 11]) {
    const reed = { volume: timing.volume * 0.3, lowpass: 2600, attack: 0.015, release: 0.05, detune };
    to.tone({ wave: 'sawtooth', hertz, ...timing, ...reed });
  }
}
