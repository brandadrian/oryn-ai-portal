import { hertzOf } from '../notes';
import { hat, kick, snare } from './drums';
import type { Improvisation, ImprovisedStyle, Step } from './style';

const ARPEGGIO = [0, 2, 1, 3, 2, 1, 3, 2];

/** Driving bass, wide pads and a broken chord that fades in the reverb. */
export const playSynthwave: ImprovisedStyle = (step, improvisation) => {
  playDrums(step, improvisation);
  playBass(step, improvisation);
  playPad(step, improvisation);
  playArpeggio(step, improvisation);
  playMelody(step, improvisation);
};

function playDrums({ at, step }: Step, { band }: Improvisation): void {
  if (step % 8 === 0) kick(band.dry, at, 0.42);
  if (step === 4 || step === 12) {
    snare(band.dry, at, 0.14);
    band.echo.burst({ filter: 'bandpass', hertz: 1500, resonance: 0.5, at, seconds: 0.12, volume: 0.14 });
  }
  if (step % 2 === 0) hat(band.dry, at, 0.028);
}

function playBass({ at, step, seconds }: Step, { band: { dry }, chord: [root = 0] }: Improvisation): void {
  if (step % 2 !== 0) return;
  const hertz = hertzOf(root - 24 + (step % 8 === 6 ? 12 : 0));
  const filter = { lowpass: 900, lowpassTo: 220, resonance: 4 };
  dry.tone({ wave: 'sawtooth', hertz, at, seconds: seconds * 1.2, volume: 0.17, ...filter });
}

/** Lies under the whole bar and opens slowly. */
function playPad({ at, step, seconds }: Step, { band: { dry }, chord }: Improvisation): void {
  if (step !== 0) return;
  const shape = { isHeld: true, attack: 0.5, release: 0.7, lowpass: 700, lowpassTo: 1500 };
  for (const note of chord) {
    for (const detune of [-8, 8]) {
      const tone = { hertz: hertzOf(note), at, seconds: seconds * 15, volume: 0.02, detune };
      dry.tone({ wave: 'sawtooth', ...tone, ...shape });
    }
  }
}

function playArpeggio({ at, step, seconds }: Step, { band: { echo }, chord }: Improvisation): void {
  const note = chord[ARPEGGIO[step % ARPEGGIO.length] ?? 0] ?? 0;
  const tone = { hertz: hertzOf(note + 12), at, seconds: seconds * 0.7, volume: 0.035, release: 0.1 };
  echo.tone({ wave: 'triangle', ...tone });
}

function playMelody({ at, step, bar, seconds }: Step, { band, chord, melody }: Improvisation): void {
  const note = melody.noteAt(bar, step, chord);
  if (note === null || bar % 8 <= 1) return;
  const shape = { release: 0.3, attack: 0.03, lowpass: 1700 };
  for (const instrument of [band.dry, band.echo]) {
    const tone = { hertz: hertzOf(note + 12), at, seconds: seconds * 2.4, volume: 0.035 };
    instrument.tone({ wave: 'square', ...tone, ...shape });
  }
}
