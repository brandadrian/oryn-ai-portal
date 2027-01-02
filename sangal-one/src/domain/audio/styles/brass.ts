import type { Song, SongBar } from '../song';
import type { Instrument } from '../sound';
import { crash, hat, snare } from './drums';
import type { Step } from './style';
import { playBass, playOffbeat, playSongNotes } from './wind-band';

/** Volume of the snare drum per step: seven eighths counted 2 2 3. */
const SNARE: Partial<Record<number, number>> = { 2: 0.035, 4: 0.11, 6: 0.035, 10: 0.08, 12: 0.11 };
const OFFBEATS = [4, 10, 12];

/** Fast brass band in seven eighths, fourteen steps per bar. */
export function playBrassBand(song: Song, to: Instrument, step: Step): void {
  const bar = song.barAt(step.bar);
  const { at, seconds } = step;
  // In every third round clarinet and brass change places
  const isBrass = bar.isForClarinet === (bar.round % 3 === 1);
  if (step.step === 0 || step.step === 8) {
    const isSecond = step.step === 8;
    playBass(to, bar, isSecond, isSecond ? 0.42 : 0.52, { at, seconds: seconds * 3.2 });
  }
  if (OFFBEATS.includes(step.step)) {
    playOffbeat(to, bar.chord, bar.shift, { at, seconds: seconds * 2, volume: 0.028 });
  }
  playDrums(to, bar, step, bar.round > 0);
  playSongNotes(to, song, bar, step, { isBrass, volume: 0.055, share: 0.92 });
}

function playDrums(to: Instrument, bar: SongBar, { at, step }: Step, withHat: boolean): void {
  const isFill = bar.isLast && step >= (bar.isRepeat ? 6 : 8);
  const volume = isFill ? 0.05 + (step - 5) * 0.018 : SNARE[step];
  if (volume !== undefined) snare(to, at, volume);
  if (withHat && step % 2 === 0) hat(to, at, 0.03, 0.03);
  if (step === 0 && bar.index === 0 && !bar.isRepeat) crash(to, at);
}
