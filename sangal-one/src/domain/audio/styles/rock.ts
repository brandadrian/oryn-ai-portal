import { hertzOf } from '../notes';
import type { Instrument } from '../sound';
import { crash, hat, kick, snare } from './drums';
import type { Improvisation, ImprovisedStyle, Step } from './style';

/** Steps of the bar on which the guitar strikes, eighths with a push before the third beat */
const STRUMS = [0, 2, 4, 7, 8, 10, 12, 14];

/** Straight rock: loud drums, bass in eighths, distorted power chords and a lead guitar. */
export const playRock: ImprovisedStyle = (step, improvisation) => {
  playDrums(step, improvisation.band.dry);
  playGuitarAndBass(step, improvisation);
  playLead(step, improvisation);
};

function playDrums({ at, step, bar }: Step, drums: Instrument): void {
  if (step === 0 || step === 8 || step === 10) kick(drums, at, 0.5);
  const isFill = bar % 8 === 7 && step >= 12;
  if (step === 4 || step === 12 || isFill) snare(drums, at, 0.2);
  if (step % 2 === 0) hat(drums, at, 0.05);
  if (step === 0 && bar % 8 === 0) crash(drums, at);
}

function playGuitarAndBass({ at, step, seconds }: Step, { band: { dry }, chord }: Improvisation): void {
  const [root = 0] = chord;
  if (step % 2 === 0) {
    const bass = { hertz: hertzOf(root - 12), at, seconds: seconds * 1.7, lowpass: 600 };
    dry.tone({ wave: 'sawtooth', volume: 0.16, ...bass });
  }
  if (!STRUMS.includes(step)) return;
  // Root, fifth and octave, slightly out of tune against each other, sound like a distorted guitar
  for (const [interval, detune] of [
    [0, -9],
    [7, 8],
    [12, -5],
  ] as const) {
    const string = { hertz: hertzOf(root + interval), at, seconds: seconds * 1.6, detune };
    const tone = { volume: 0.05, lowpass: 2800, resonance: 4, isHeld: true, ...string };
    dry.tone({ wave: 'sawtooth', ...tone });
    dry.tone({ wave: 'square', ...tone, volume: 0.025, detune: -detune });
  }
}

/** The lead guitar rests during the first four of sixteen bars. */
function playLead({ at, step, bar, seconds }: Step, { band, chord, melody }: Improvisation): void {
  const note = melody.noteAt(bar, step, chord);
  if (note === null || bar % 16 < 4) return;
  const tone = { wave: 'sawtooth', hertz: hertzOf(note + 12), at, lowpass: 3400, release: 0.1 } as const;
  band.dry.tone({ ...tone, seconds: seconds * 1.5, volume: 0.05 });
  band.echo.tone({ ...tone, seconds, volume: 0.025 });
}
