import { placeVoice } from '../domain/audio/loudness';
import type { Point } from '../shared/geometry';
import type { Mixer } from './mixer';
import type { Studio } from './studio';

/** Seconds in which a voice follows a moving figure or a turning head. */
const FOLLOW_SECONDS = 0.06;

export interface VoiceWorld {
  /** `heading` is the direction in which the player looks. */
  listener: () => Point & { heading: number };
  isPaused: () => boolean;
}

/** Where a line is spoken and how far it can be heard in metres. */
export interface VoiceOptions {
  range: number;
  /** Place of a moving figure at any time. */
  follow?: (() => Point) | undefined;
  /** Goes through this node instead of straight to the city, for example on the phone. */
  destination?: AudioNode | undefined;
}

interface SpokenLine {
  source: AudioBufferSourceNode;
  gain: GainNode;
  panner: StereoPannerNode;
  range: number;
  place: () => Point;
}

/** Spoken lines: small files that are loaded once, when somebody says them for the first time. */
export class Voices {
  #mixer: Mixer;
  #world: VoiceWorld;
  #folder: string;
  #loaded = new Map<string, Promise<AudioBuffer | null>>();
  #speaking = new Set<SpokenLine>();

  constructor(mixer: Mixer, world: VoiceWorld, folder: string) {
    this.#mixer = mixer;
    this.#world = world;
    this.#folder = folder;
  }

  /** The voice or null when its file is missing. */
  load(id: string): Promise<AudioBuffer | null> {
    const { studio } = this.#mixer;
    if (!studio) return Promise.resolve(null);
    const known = this.#loaded.get(id);
    if (known) return known;
    const loading = this.#fetch(id, studio.context).catch(() => null);
    this.#loaded.set(id, loading);
    return loading;
  }

  /** Frees the memory of these voices, the next time they are loaded again. */
  forget(ids: readonly string[]): void {
    for (const id of ids) this.#loaded.delete(id);
  }

  get isSpeaking(): boolean {
    return [...this.#speaking].some(({ gain }) => gain.gain.value > 0.02);
  }

  /** Returns the length in seconds as soon as the voice starts, 0 if nothing can be heard. */
  async say(id: string, place: Point, { range, follow, destination }: VoiceOptions): Promise<number> {
    if (!this.#canSpeak()) return 0;
    const buffer = await this.load(id);
    const studio = this.#canSpeak();
    if (!buffer || !studio) return 0;
    const source = new AudioBufferSourceNode(studio.context, { buffer });
    const panner = new StereoPannerNode(studio.context);
    const gain = studio.createGain(0, panner);
    source.connect(gain);
    panner.connect(destination ?? studio.effectsBus);
    const line = { source, gain, panner, range, place: follow ?? (() => place) };
    const start = placeVoice(line.place(), this.#world.listener(), range);
    gain.gain.value = start.gain;
    panner.pan.value = start.pan;
    this.#speaking.add(line);
    source.onended = () => {
      this.#speaking.delete(line);
      gain.disconnect();
      panner.disconnect();
    };
    source.start();
    return buffer.duration;
  }

  /** Several times per second: moves the voices with their figures and stops them under a menu. */
  update(): void {
    const { studio, isOn } = this.#mixer;
    if (!studio) return;
    const isSilenced = !isOn || this.#world.isPaused();
    for (const line of this.#speaking) {
      if (isSilenced) {
        this.#speaking.delete(line);
        line.source.stop();
      } else this.#follow(line, studio);
    }
  }

  #canSpeak(): Studio | null {
    return this.#world.isPaused() ? null : this.#mixer.playing;
  }

  #follow({ gain, panner, place, range }: SpokenLine, studio: Studio): void {
    const wanted = placeVoice(place(), this.#world.listener(), range);
    studio.glide(gain.gain, wanted.gain, FOLLOW_SECONDS);
    studio.glide(panner.pan, wanted.pan, FOLLOW_SECONDS);
  }

  async #fetch(id: string, context: AudioContext): Promise<AudioBuffer> {
    const response = await fetch(`${this.#folder}${id}.mp3`);
    if (!response.ok) throw new Error(`${response.status} ${id}`);
    return context.decodeAudioData(await response.arrayBuffer());
  }
}
