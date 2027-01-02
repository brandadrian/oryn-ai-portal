import { hertzOf } from '../notes';
import { hat, kick, snare } from './drums';
import type { Improvisation, ImprovisedStyle, Step } from './style';

const CHORD_STEPS = [0, 3, 6, 10, 13];

/** Straight beat, pumping bass between the beats and short chords. */
export const playHouse: ImprovisedStyle = (step, improvisation) => {
  playDrums(step, improvisation);
  playBassAndChords(step, improvisation);
  playMelody(step, improvisation);
};

function playDrums({ at, step, bar }: Step, { band: { dry } }: Improvisation): void {
  if (step % 4 === 0 && bar % 8 !== 7) kick(dry, at, 0.48);
  if (step % 8 === 4) {
    snare(dry, at, 0.13);
    dry.burst({ filter: 'bandpass', hertz: 1300, at: at + 0.012, seconds: 0.1, volume: 0.1 });
  }
  const isOffbeat = step % 4 === 2;
  hat(dry, at, isOffbeat ? 0.09 : 0.025, isOffbeat ? 0.07 : 0.025);
}

function playBassAndChords({ at, step, seconds }: Step, { band: { dry }, chord }: Improvisation): void {
  const [root = 0] = chord;
  if (step % 4 === 2 || step % 8 === 7) {
    const filter = { lowpass: 700, lowpassTo: 180, resonance: 3 };
    dry.tone({
      wave: 'sawtooth',
      hertz: hertzOf(root - 12),
      at,
      seconds: seconds * 1.1,
      volume: 0.2,
      ...filter,
    });
  }
  if (!CHORD_STEPS.includes(step)) return;
  for (const note of chord) {
    const colour = { lowpass: 2600, lowpassTo: 600, detune: note % 2 ? 7 : -7, release: 0.12 };
    dry.tone({
      wave: 'sawtooth',
      hertz: hertzOf(note + 12),
      at,
      seconds: seconds * 0.9,
      volume: 0.035,
      ...colour,
    });
  }
}

function playMelody({ at, step, bar, seconds }: Step, { band, chord, melody }: Improvisation): void {
  const note = melody.noteAt(bar, step, chord);
  if (note === null || bar % 16 <= 3) return;
  const tone = { wave: 'square', hertz: hertzOf(note + 12), at } as const;
  const filter = { lowpass: 3200, lowpassTo: 900, release: 0.1 };
  band.dry.tone({ ...tone, seconds: seconds * 0.8, volume: 0.045, ...filter });
  band.echo.tone({ ...tone, seconds: seconds * 0.6, volume: 0.03, lowpass: 1800 });
}
