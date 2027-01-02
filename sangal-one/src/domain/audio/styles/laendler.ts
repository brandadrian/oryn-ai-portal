import { hertzOf } from '../notes';
import type { Instrument } from '../sound';
import type { Improvisation, ImprovisedStyle, Step } from './style';

/** Triads up and down, as the yodel does it. */
const TRIAD = [0, 1, 2, 1, 2, 0];

/** Waltz for accordion: bass, two chords, and every eight bars a long last note. */
export const playLaendler: ImprovisedStyle = (step, improvisation) => {
  playAccompaniment(step, improvisation);
  playMelody(step, improvisation);
};

/** Two reeds slightly out of tune make the sound of an accordion. */
function playReed(to: Instrument, hertz: number, at: number, seconds: number, volume: number): void {
  const note = { hertz, at, seconds, isHeld: true, attack: 0.02 };
  for (const detune of [-9, 9]) {
    to.tone({ ...note, wave: 'sawtooth', volume, lowpass: 2300, detune, release: 0.05 });
  }
  to.tone({ ...note, wave: 'square', volume: volume * 0.5, lowpass: 1500 });
}

function playAccompaniment({ at, step, bar, seconds }: Step, { band: { dry }, chord }: Improvisation): void {
  const [root = 0, , fifth = 0] = chord;
  if (step === 0) {
    const hertz = hertzOf(bar % 2 ? fifth - 24 : root - 12);
    const colour = { release: 0.15, lowpass: 900 };
    dry.tone({ wave: 'triangle', hertz, at, seconds: seconds * 1.7, volume: 0.3, ...colour });
    dry.burst({ filter: 'lowpass', hertz: 300, at, seconds: 0.03, volume: 0.05 });
  } else if (step % 2 === 0) {
    for (const note of chord) {
      playReed(dry, hertzOf(note + 12 > 70 ? note : note + 12), at, seconds * 0.8, 0.02);
    }
  }
}

function playMelody(step: Step, { band: { dry }, chord, melody }: Improvisation): void {
  const isEnd = step.bar % 8 === 7;
  if (isEnd && step.step > 0) return;
  if (step.bar % 2 === 1 && step.step % 2) return;
  const note = isEnd ? (chord[0] ?? 0) + 24 : melodyNote(step, chord, melody);
  if (note === null) return;
  const length = step.seconds * (isEnd ? 4 : step.bar % 2 ? 1.7 : 0.85);
  playReed(dry, hertzOf(note), step.at, length, 0.05);
  if (step.bar % 16 > 7 && step.step % 2 === 0) {
    playReed(dry, hertzOf(secondVoice(note, chord)), step.at, length, 0.025);
  }
}

function melodyNote({ bar, step }: Step, chord: readonly number[], melody: Improvisation['melody']) {
  if (bar % 4 < 2) {
    const index = TRIAD[(step + bar) % TRIAD.length] ?? 0;
    return (chord[index] ?? 0) + 24 + (step === 5 ? 12 : 0);
  }
  const note = melody.noteAt(bar, step, chord);
  return note === null ? null : note + 12;
}

/** The chord note that lies closest to a third below the melody. */
function secondVoice(note: number, chord: readonly number[]): number {
  const wanted = note - 4;
  return chord.reduce(
    (best, chordNote) =>
      Math.abs(chordNote + 12 - wanted) < Math.abs(best - wanted) ? chordNote + 12 : best,
    (chord[0] ?? 0) + 12,
  );
}
