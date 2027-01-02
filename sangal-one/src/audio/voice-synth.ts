// Made-up voices: a sawtooth through four formant filters, plus noise for h, s, t ...

/** Sound: [F1, F2, F3, strength of the voice, length, noise in Hertz, strength of the noise, 1 if it starts with a pause]. */
type Sound = readonly number[];

export const SOUNDS: Partial<Record<string, Sound>> = {
  a: [780, 1250, 2550, 1, 0.1],
  e: [430, 2000, 2600, 0.9, 0.085],
  E: [620, 1750, 2500, 0.95, 0.09],
  i: [290, 2250, 3000, 0.85, 0.08],
  o: [440, 820, 2500, 1, 0.1],
  u: [320, 760, 2350, 0.9, 0.085],
  y: [290, 1750, 2250, 0.85, 0.085],
  O: [420, 1500, 2350, 0.9, 0.085],
  x: [480, 1400, 2500, 0.7, 0.06],
  m: [260, 950, 2200, 0.42, 0.07],
  n: [270, 1550, 2550, 0.42, 0.065],
  l: [340, 1250, 2700, 0.55, 0.06],
  r: [430, 1250, 1750, 0.5, 0.055],
  w: [300, 800, 2300, 0.4, 0.06],
  h: [0, 0, 0, 0, 0.07, 1500, 0.5],
  s: [0, 0, 0, 0, 0.09, 6200, 0.3],
  S: [0, 0, 0, 0, 0.1, 2900, 0.42],
  f: [0, 0, 0, 0, 0.08, 4800, 0.16],
  c: [0, 0, 0, 0, 0.08, 1900, 0.34],
  t: [0, 0, 0, 0, 0.075, 4200, 0.5, 1],
  k: [0, 0, 0, 0, 0.075, 1900, 0.5, 1],
  p: [0, 0, 0, 0, 0.075, 900, 0.5, 1],
  b: [250, 800, 2200, 0.22, 0.055, 900, 0.12, 1],
  d: [250, 1600, 2600, 0.22, 0.055, 3600, 0.2, 1],
  g: [250, 1900, 2400, 0.22, 0.055, 1900, 0.2, 1],
};

export interface VoiceLook {
  hz: number;
  size: number;
  vol: number;
  slow: number;
  vib: number;
  soft?: number;
}

export const VOICES: Partial<Record<string, VoiceLook>> = {
  pipo: { hz: 196, size: 1.13, vol: 0.4, slow: 1.14, vib: 20 },
  mann: { hz: 112, size: 0.97, vol: 0.48, slow: 0.95, vib: 5, soft: 1900 },
};

interface Chain {
  osc: OscillatorNode;
  vib: OscillatorNode;
  breath: AudioBufferSourceNode;
  voice: GainNode;
  air: GainNode;
  band: BiquadFilterNode;
  formants: BiquadFilterNode[];
}

const FORMANT_GAINS = [1, -1.1, 0.85, -0.3];
const FORMANT_Q = [5, 9, 11, 11];
const FORMANT_HZ = [500, 1400, 2500, 3600];

function buildChain(ctx: AudioContext, to: AudioNode, look: VoiceLook): Chain {
  const bus = ctx.createGain();
  const last = ctx.createBiquadFilter();
  const voice = ctx.createGain();
  const osc = ctx.createOscillator();
  const vib = ctx.createOscillator();
  const depth = ctx.createGain();
  const breath = ctx.createBufferSource();
  const air = ctx.createGain();
  const band = ctx.createBiquadFilter();
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  bus.gain.value = look.vol;
  last.type = 'lowpass';
  last.frequency.value = look.soft === undefined || look.soft === 0 ? 7000 : look.soft;
  last.connect(bus);
  bus.connect(to);
  osc.type = 'sawtooth';
  osc.connect(voice);
  vib.frequency.value = 5.6;
  depth.gain.value = look.vib === 0 ? 14 : look.vib;
  vib.connect(depth);
  depth.connect(osc.detune);
  voice.gain.value = 0;
  breath.buffer = noise;
  breath.loop = true;
  breath.connect(band);
  band.type = 'bandpass';
  band.Q.value = 1.4;
  band.connect(air);
  air.connect(last);
  air.gain.value = 0;
  const formants = FORMANT_GAINS.map((gain, i) => {
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    filter.type = 'bandpass';
    filter.Q.value = FORMANT_Q[i] ?? 0;
    filter.frequency.value = (FORMANT_HZ[i] ?? 0) * look.size;
    amp.gain.value = gain;
    voice.connect(filter);
    filter.connect(amp);
    amp.connect(last);
    return filter;
  });
  return { osc, vib, breath, voice, air, band, formants };
}

/** One word of the phonetic line: the sound, how often it is repeated (length) and the pitch in half tones. */
type Word = [string, number, string];

function parseLine(line: string): Word[] {
  return line
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      const match = /^([a-zA-Z_])\1*/.exec(word);
      const run = match ? match[0] : '';
      return [run.charAt(0), run.length, word.slice(run.length)];
    });
}

/** Moves the formant filters to the next vowel so that they already fit before it starts. */
function prepareFormants(chain: Chain, words: Word[], from: number, end: number, look: VoiceLook): void {
  const next = words
    .slice(from + 1)
    .map((word) => SOUNDS[word[0]])
    .find((sound) => sound?.[3]);
  if (!next) return;
  chain.formants.slice(0, 3).forEach((filter, index) => {
    filter.frequency.linearRampToValueAtTime((next[index] ?? 0) * look.size, end);
  });
}

function shapeNoise(chain: Chain, sound: Sound, time: number, len: number, end: number): void {
  const { air, band } = chain;
  const stop = sound[7];
  const from = stop ? time + len * 0.55 : time;
  const peak = sound[6] ?? 0;
  band.frequency.setValueAtTime(sound[5] ?? 0, from);
  air.gain.setValueAtTime(0, from);
  air.gain.linearRampToValueAtTime(peak, from + (stop ? 0.004 : 0.025));
  air.gain.setValueAtTime(peak, end - (stop ? 0.012 : 0.02));
  air.gain.linearRampToValueAtTime(0, end + 0.012);
}

function sayWord(
  chain: Chain,
  words: Word[],
  index: number,
  state: { time: number; tone: number },
  look: VoiceLook,
): void {
  const { osc, voice, formants } = chain;
  const [letter, repeats, pitch] = words[index] ?? ['', 0, ''];
  const time = state.time;
  if (letter === '_') {
    voice.gain.linearRampToValueAtTime(0, time + 0.03);
    state.time += 0.09 * repeats * look.slow;
    voice.gain.setValueAtTime(0, state.time);
    return;
  }
  const sound = SOUNDS[letter] ?? [];
  const len = ((sound[4] ?? 0) + (repeats - 1) * 0.075) * look.slow;
  const end = time + len;
  const move = Math.min(0.05, len * 0.6);
  if (pitch !== '') state.tone = +pitch;
  osc.frequency.linearRampToValueAtTime(look.hz * 2 ** (state.tone / 12), time + len * 0.7);
  osc.frequency.setValueAtTime(look.hz * 2 ** (state.tone / 12), end);
  if (sound[3]) {
    formants.slice(0, 3).forEach((filter, index) => {
      filter.frequency.linearRampToValueAtTime((sound[index] ?? 0) * look.size, time + move);
      filter.frequency.setValueAtTime((sound[index] ?? 0) * look.size, end);
    });
  } else prepareFormants(chain, words, index, end, look);
  voice.gain.linearRampToValueAtTime(sound[3] ?? 0, time + Math.min(0.035, len / 2));
  voice.gain.setValueAtTime(sound[3] ?? 0, end - 0.012);
  if (sound[5]) shapeNoise(chain, sound, time, len, end);
  state.time = end;
}

/**
 * Speaks a line in phonetic writing: 'h o0 iii7 m i4' is sound, length by repetition, half tones above
 * the base note. Returns the duration in seconds.
 */
export function utter(ctx: AudioContext, to: AudioNode, at: number, line: string, look: VoiceLook): number {
  const chain = buildChain(ctx, to, look);
  const words = parseLine(line);
  const state = { time: at, tone: 0 };
  chain.osc.frequency.setValueAtTime(look.hz, at);
  chain.voice.gain.setValueAtTime(0, at);
  chain.air.gain.setValueAtTime(0, at);
  for (let i = 0; i < words.length; i++) sayWord(chain, words, i, state, look);
  chain.voice.gain.linearRampToValueAtTime(0, state.time + 0.07);
  for (const node of [chain.osc, chain.vib, chain.breath]) {
    node.start(at);
    node.stop(state.time + 0.15);
  }
  return state.time - at;
}

/** What `speak` needs from the game. */
export interface VoiceWorld {
  isPlaying: () => boolean;
  context: () => AudioContext;
  /** A gain node that leads to the effects bus. */
  gainNode: (volume: number) => GainNode;
  output: () => AudioNode;
  /** The player: place and direction. */
  listener: () => { x: number; z: number; angle: number };
}

/** Lets a made-up voice speak from a place in the city: louder when near, panned to the side it comes from. */
export function speak(world: VoiceWorld, who: string, line: string, x: number, z: number): void {
  if (!world.isPlaying() || !line) return;
  const me = world.listener();
  const distance = Math.hypot(x - me.x, z - me.z);
  const volume = Math.max(0, 1 - distance / 38) ** 1.6;
  if (volume < 0.01) return;
  const ctx = world.context();
  const to = world.gainNode(volume);
  const pan = (ctx.createStereoPanner as (() => StereoPannerNode) | undefined)?.call(ctx);
  if (pan) {
    to.disconnect();
    to.connect(pan);
    pan.connect(world.output());
    const side = ((x - me.x) * Math.cos(me.angle) + (z - me.z) * Math.sin(me.angle)) / (distance + 2);
    pan.pan.value = Math.max(-0.7, Math.min(0.7, side));
  }
  const look = VOICES[who];
  if (!look) return;
  const seconds = utter(ctx, to, ctx.currentTime + 0.03, line, look);
  setTimeout(
    () => {
      to.disconnect();
      pan?.disconnect();
    },
    seconds * 1000 + 500,
  );
}
