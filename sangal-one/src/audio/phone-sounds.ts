/** Sounds of a phone call, mixed in the browser. Without sound all methods do nothing. */
export interface AudioOutput {
  context: AudioContext;
  destination: AudioNode;
}

const RING_TONE_HZ = 425;
const RING_SECONDS = 1;
const HANG_UP_BEEPS = 3;
const LOWEST_VOICE_HZ = 420;
const HIGHEST_VOICE_HZ = 3000;

export class PhoneSounds {
  #output: () => AudioOutput | null;
  #earpiece: { node: AudioNode; context: AudioContext } | null = null;

  /** `output` returns null as long as the sound is off. */
  constructor(output: () => AudioOutput | null) {
    this.#output = output;
  }

  ring(): void {
    this.#beep(0, RING_SECONDS, 0.09);
  }

  hangUp(): void {
    for (let i = 0; i < HANG_UP_BEEPS; i++) this.#beep(i * 0.4, 0.2, 0.07);
  }

  /** Voices that go through this node sound as thin as on the phone. */
  earpiece(): AudioNode | null {
    const output = this.#output();
    if (!output) return null;
    const { context, destination } = output;
    if (this.#earpiece?.context !== context) {
      const highpass = new BiquadFilterNode(context, { type: 'highpass', frequency: LOWEST_VOICE_HZ });
      const lowpass = new BiquadFilterNode(context, { type: 'lowpass', frequency: HIGHEST_VOICE_HZ });
      highpass.connect(lowpass).connect(destination);
      this.#earpiece = { node: highpass, context };
    }
    return this.#earpiece.node;
  }

  #beep(delay: number, seconds: number, volume: number): void {
    const output = this.#output();
    if (!output) return;
    const { context, destination } = output;
    const start = context.currentTime + 0.02 + delay;
    const tone = new OscillatorNode(context, { frequency: RING_TONE_HZ });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.setValueAtTime(volume, start + seconds - 0.03);
    gain.gain.linearRampToValueAtTime(0, start + seconds);
    tone.connect(gain).connect(destination);
    tone.onended = () => {
      gain.disconnect();
    };
    tone.start(start);
    tone.stop(start + seconds + 0.05);
  }
}
