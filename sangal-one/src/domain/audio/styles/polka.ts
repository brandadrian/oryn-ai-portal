import type { Song, SongBar } from '../song';
import type { Instrument } from '../sound';
import { crash, snare } from './drums';
import type { Step } from './style';
import { playBass, playOffbeat, playSongNotes } from './wind-band';

const INTRODUCTION = 'I';
/** Sections that open with a cymbal. */
const MAIN_SECTIONS = ['A', 'T'];

/** Polka with eight steps per bar: bass on the beat, chords between. */
export function playPolka(song: Song, to: Instrument, step: Step): void {
  const bar = song.barAt(step.bar);
  const { at, seconds } = step;
  if (step.step % 4 === 0) {
    const isSecond = step.step > 0;
    playBass(to, bar, isSecond, isSecond ? 0.3 : 0.4, { at, seconds: seconds * 1.8 });
  }
  if (step.step % 4 === 2) {
    playOffbeat(to, bar.chord, bar.shift, { at, seconds: seconds * 1.3, volume: 0.03 });
  }
  playDrums(to, bar, step);
  playSongNotes(to, song, bar, step, { isBrass: bar.round % 3 === 1, volume: 0.06, share: 0.9 });
}

function playDrums(to: Instrument, bar: SongBar, { at, step }: Step): void {
  const isFill = (bar.isLast && step >= 4) || (bar.section === INTRODUCTION && bar.index === 0);
  if (isFill) snare(to, at, 0.05 + step * 0.015);
  else if (step % 4 === 2) snare(to, at, 0.07);
  const isOpening = step === 0 && bar.index === 0 && !bar.isRepeat;
  if (isOpening && MAIN_SECTIONS.includes(bar.section)) crash(to, at);
}
