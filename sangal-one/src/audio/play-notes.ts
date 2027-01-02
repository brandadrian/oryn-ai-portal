import type { Burst, Instrument, Random, Tone } from '../domain/audio/sound';
import { NOISE_SECONDS } from './noise';

/** Exponential ramps cannot reach zero, this is the last value before silence. */
const ALMOST_SILENT = 0.0004;

export function playTone(context: BaseAudioContext, to: AudioNode, tone: Tone): void {
  const { at, seconds } = tone;
  const end = at + seconds + (tone.release ?? 0.06);
  const oscillator = new OscillatorNode(context, { type: tone.wave, detune: tone.detune ?? 0 });
  oscillator.frequency.setValueAtTime(tone.hertz, at);
  if (tone.glideTo !== undefined) {
    oscillator.frequency.exponentialRampToValueAtTime(tone.glideTo, at + (tone.glideSeconds ?? seconds));
  }
  const envelope = createEnvelope(context, tone, end);
  if (tone.lowpass === undefined) oscillator.connect(envelope);
  else oscillator.connect(createLowpass(context, tone, tone.lowpass)).connect(envelope);
  envelope.connect(to);
  oscillator.start(at);
  oscillator.stop(end + 0.02);
}

function createEnvelope(context: BaseAudioContext, tone: Tone, end: number): GainNode {
  const { at, seconds, volume, attack = 0.006, isHeld } = tone;
  const envelope = new GainNode(context);
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(volume, at + attack);
  if (isHeld) envelope.gain.setValueAtTime(volume, at + Math.max(attack, seconds));
  envelope.gain.exponentialRampToValueAtTime(ALMOST_SILENT, end);
  envelope.gain.linearRampToValueAtTime(0, end + 0.01);
  return envelope;
}

function createLowpass(context: BaseAudioContext, tone: Tone, cutoff: number): BiquadFilterNode {
  const filter = new BiquadFilterNode(context, { type: 'lowpass', Q: tone.resonance ?? 0.8 });
  filter.frequency.setValueAtTime(cutoff, tone.at);
  if (tone.lowpassTo !== undefined) {
    filter.frequency.exponentialRampToValueAtTime(tone.lowpassTo, tone.at + tone.seconds);
  }
  return filter;
}

/** Plays a random part of `noise`, so that no two bursts sound the same. */
export function playBurst(noise: AudioBuffer, to: AudioNode, burst: Burst, random: Random): void {
  const { at, seconds, volume } = burst;
  const { context } = to;
  const source = new AudioBufferSourceNode(context, { buffer: noise });
  const filter = new BiquadFilterNode(context, {
    type: burst.filter,
    frequency: burst.hertz,
    Q: burst.resonance ?? 0.8,
  });
  const envelope = new GainNode(context);
  envelope.gain.setValueAtTime(volume, at);
  envelope.gain.exponentialRampToValueAtTime(ALMOST_SILENT, at + seconds);
  source.connect(filter).connect(envelope).connect(to);
  source.start(at, random() * (NOISE_SECONDS - 0.2), seconds + 0.02);
}

export function createInstrument(to: AudioNode, noise: AudioBuffer, random: Random): Instrument {
  return {
    tone: (tone) => {
      playTone(to.context, to, tone);
    },
    burst: (burst) => {
      playBurst(noise, to, burst, random);
    },
  };
}
