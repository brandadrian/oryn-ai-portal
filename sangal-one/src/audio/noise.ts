import type { Random } from '../domain/audio/sound';

export const NOISE_SECONDS = 2;
const ECHO_SECONDS = 1.8;

export function createNoise(context: BaseAudioContext, random: Random): AudioBuffer {
  const length = context.sampleRate * NOISE_SECONDS;
  const buffer = new AudioBuffer({ length, sampleRate: context.sampleRate });
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) samples[i] = random() * 2 - 1;
  return buffer;
}

/** Reverb of a room: softened noise that dies away, different in both ears. */
export function createEchoTail(context: BaseAudioContext, random: Random): AudioBuffer {
  const length = Math.floor(context.sampleRate * ECHO_SECONDS);
  const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: context.sampleRate });
  let soft = 0;
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      soft += (random() * 2 - 1 - soft) * 0.35;
      samples[i] = soft * (1 - i / length) ** 2.6;
    }
  }
  return buffer;
}
