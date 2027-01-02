import { hertzOf } from '../notes';
import { hat, kick, snare } from './drums';
import type { Improvisation, ImprovisedStyle, Step } from './style';

/** Slow swinging beat, electric piano and the crackle of an old record. */
export const playLofi: ImprovisedStyle = (step, improvisation) => {
  playDrums(step, improvisation);
  playPiano(step, improvisation);
  playBass(step, improvisation);
  playMelody(step, improvisation);
  playCrackle(step, improvisation);
};

function playDrums({ at, step }: Step, { band: { dry }, random }: Improvisation): void {
  if (step === 0 || step === 7 || step === 10) kick(dry, at, step ? 0.3 : 0.42);
  if (step % 8 === 4) snare(dry, at, 0.13);
  if (step % 2 === 0) hat(dry, at, 0.03 + random() * 0.02);
}

/** The fingers touch the keys one after the other. */
function playPiano({ at: start, step, seconds }: Step, { band: { dry }, chord }: Improvisation): void {
  if (step !== 0 && step !== 6) return;
  const length = seconds * (step ? 8 : 5);
  for (const [finger, note] of chord.entries()) {
    const at = start + finger * 0.012;
    dry.tone({
      wave: 'sine',
      hertz: hertzOf(note),
      at,
      seconds: length,
      volume: 0.085,
      release: 0.5,
      attack: 0.01,
    });
    dry.tone({
      wave: 'triangle',
      hertz: hertzOf(note + 12),
      at,
      seconds: length * 0.5,
      volume: 0.022,
      release: 0.3,
      lowpass: 1800,
    });
  }
}

function playBass({ at, step, seconds }: Step, { band: { dry }, chord: [root = 0] }: Improvisation): void {
  if (step !== 0 && step !== 10) return;
  dry.tone({
    wave: 'triangle',
    hertz: hertzOf(root - 24),
    at,
    seconds: seconds * (step ? 4 : 7),
    volume: 0.28,
    isHeld: true,
    attack: 0.02,
    lowpass: 500,
  });
}

function playMelody({ at, step, bar, seconds }: Step, { band, chord, melody }: Improvisation): void {
  const note = melody.noteAt(bar, step, chord);
  if (note === null) return;
  for (const instrument of [band.dry, band.echo]) {
    instrument.tone({
      wave: 'sine',
      hertz: hertzOf(note + 12),
      at,
      seconds: seconds * 1.5,
      volume: 0.06,
      release: 0.35,
      attack: 0.012,
      detune: -6,
    });
  }
}

function playCrackle({ at, seconds }: Step, { band: { dry }, random }: Improvisation): void {
  if (random() >= 0.3) return;
  dry.burst({ filter: 'highpass', hertz: 3500, at: at + random() * seconds, seconds: 0.008, volume: 0.035 });
}
