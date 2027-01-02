import type { Instrument, Random } from '../domain/audio/sound';
import { createEchoTail, createNoise } from './noise';
import { createInstrument } from './play-notes';

/** Endless filtered noise, silent until its gain is raised. */
export interface NoiseLoop {
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
}

export interface Levels {
  master: number;
  effects: number;
}

/** All fixed nodes of the running sound. Exists from the first input of the player on. */
export class Studio {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly effectsBus: GainNode;
  readonly radioBus: GainNode;
  readonly noise: AudioBuffer;
  readonly echoTail: AudioBuffer;
  #echo: { send: GainNode; room: ConvolverNode } | null = null;
  /** Plays single sounds of the city and the vehicles. */
  readonly effects: Instrument;
  readonly random: Random;

  constructor(context: AudioContext, levels: Levels, random: Random) {
    this.context = context;
    this.random = random;
    const limiter = new DynamicsCompressorNode(context, { threshold: -12, ratio: 6 });
    this.master = new GainNode(context, { gain: levels.master });
    this.master.connect(limiter).connect(context.destination);
    this.effectsBus = this.createGain(levels.effects, this.master);
    this.radioBus = this.createGain(0, this.master);
    this.noise = createNoise(context, random);
    this.echoTail = createEchoTail(context, random);
    this.effects = this.createInstrument(this.effectsBus);
  }

  get now(): number {
    return this.context.currentTime;
  }

  /** How much the sounds of the city echo, 0 in the open. */
  setEcho(amount: number): void {
    if (!this.#echo && amount <= 0) return;
    if (!this.#echo) {
      const room = new ConvolverNode(this.context, { buffer: this.echoTail });
      const send = this.createGain(0, room);
      this.effectsBus.connect(send);
      room.connect(this.master);
      this.#echo = { send, room };
    }
    this.glide(this.#echo.send.gain, amount, 0.3);
  }

  createGain(gain: number, to?: AudioNode | AudioParam): GainNode {
    const node = new GainNode(this.context, { gain });
    if (to instanceof AudioParam) node.connect(to);
    else if (to) node.connect(to);
    return node;
  }

  createInstrument(to: AudioNode): Instrument {
    return createInstrument(to, this.noise, this.random);
  }

  createNoiseLoop(
    type: BiquadFilterType,
    frequency: number,
    resonance: number,
    to: AudioNode = this.effectsBus,
  ): NoiseLoop {
    const source = new AudioBufferSourceNode(this.context, { buffer: this.noise, loop: true });
    const filter = new BiquadFilterNode(this.context, { type, frequency, Q: resonance });
    const gain = this.createGain(0, to);
    source.connect(filter).connect(gain);
    source.start(0, this.random() * 2);
    return { source, filter, gain };
  }

  /** Moves a value smoothly, jumps would click. `seconds` is the time constant. */
  glide(param: AudioParam, value: number, seconds: number): void {
    param.setTargetAtTime(value, this.now, seconds);
  }
}
