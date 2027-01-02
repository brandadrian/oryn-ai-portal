import { gainOf, type VolumeKind, type Volumes } from '../domain/audio/loudness';
import type { Random } from '../domain/audio/sound';
import { Studio } from './studio';

declare global {
  interface Navigator {
    /** Only on iPhones and iPads. */
    audioSession?: { type: string };
  }
}

export interface MixerSettings {
  volumes: Volumes;
  isOn: boolean;
  /** Phones are quieter and need more gain. */
  isSmallSpeaker: boolean;
  random: Random;
}

/** Switches the sound on and off and keeps the volumes. */
export class Mixer {
  readonly volumes: Volumes;
  readonly isSmallSpeaker: boolean;
  #isOn: boolean;
  #studio: Studio | null = null;
  #random: Random;
  #whenStarted: ((studio: Studio) => void)[] = [];
  #whenSwitched: ((isOn: boolean) => void)[] = [];

  constructor({ volumes, isOn, isSmallSpeaker, random }: MixerSettings) {
    this.volumes = volumes;
    this.isSmallSpeaker = isSmallSpeaker;
    this.#isOn = isOn;
    this.#random = random;
  }

  get isOn(): boolean {
    return this.#isOn;
  }

  /** Null until the first input of the player, browsers do not allow sound before. */
  get studio(): Studio | null {
    return this.#studio;
  }

  /** The studio while something can be heard, otherwise null. */
  get playing(): Studio | null {
    return this.#isOn && this.#studio?.context.state === 'running' ? this.#studio : null;
  }

  whenStarted(listener: (studio: Studio) => void): void {
    this.#whenStarted.push(listener);
  }

  whenSwitched(listener: (isOn: boolean) => void): void {
    this.#whenSwitched.push(listener);
  }

  /** Call it on every input: the first one starts the sound, later ones wake it up after an interruption. */
  start(): void {
    if (!this.#isOn) return;
    if (this.#studio) {
      const { context } = this.#studio;
      if (context.state !== 'running' && !document.hidden) void context.resume();
      return;
    }
    // As media sound, otherwise an iPhone stays silent while its mute switch is set
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    const context = new AudioContext();
    void context.resume();
    const levels = { master: this.#masterGain(), effects: gainOf(this.volumes.sfx) };
    this.#studio = new Studio(context, levels, this.#random);
    for (const listener of this.#whenStarted) listener(this.#studio);
  }

  switchOn(isOn: boolean): void {
    this.#isOn = isOn;
    for (const listener of this.#whenSwitched) listener(isOn);
    if (isOn) this.start();
    const context = this.#studio?.context;
    void (isOn ? context?.resume() : context?.suspend());
  }

  /** Silence while the page is in the background. */
  followVisibility(isHidden: boolean): void {
    const context = this.#studio?.context;
    if (isHidden || !this.#isOn) void context?.suspend();
    else
      context?.resume().catch(() => {
        // Not allowed without an input: the next one starts it
      });
  }

  /** The radio reads its volume itself, because it is silent outside of vehicles. */
  setVolume(kind: VolumeKind, volume: number): void {
    this.volumes[kind] = volume;
    const studio = this.#studio;
    if (!studio) return;
    studio.glide(studio.master.gain, this.#masterGain(), 0.05);
    studio.glide(studio.effectsBus.gain, gainOf(this.volumes.sfx), 0.05);
  }

  #masterGain(): number {
    return (this.isSmallSpeaker ? 1.5 : 0.8) * gainOf(this.volumes.all);
  }
}
