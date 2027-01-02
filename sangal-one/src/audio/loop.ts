import { loopPart } from '../domain/audio/ambience';
import type { Studio } from './studio';

const FADE_SECONDS = 1.2;
const PLAN_AHEAD_SECONDS = 0.5;

/** A recording without end: random pieces of it cross-fade, so there is no seam and no repetition. */
export class Loop {
  readonly #studio: Studio;
  readonly #volume: GainNode;
  #sources = new Set<AudioBufferSourceNode>();
  #next = 0;
  #rate = 1;

  constructor(studio: Studio, to: AudioNode = studio.effectsBus) {
    this.#studio = studio;
    this.#volume = studio.createGain(0, to);
  }

  /** Several times per second. With volume 0 the playing ends. */
  set(buffers: readonly AudioBuffer[], volume: number, rate = 1): void {
    const studio = this.#studio;
    studio.glide(this.#volume.gain, volume, 0.15);
    if (volume <= 0) {
      this.stop();
      return;
    }
    if (rate !== this.#rate) {
      this.#rate = rate;
      for (const source of this.#sources) studio.glide(source.playbackRate, rate, 0.1);
    }
    if (this.#next > studio.now + PLAN_AHEAD_SECONDS) return;
    const at = Math.max(this.#next, studio.now);
    const buffer = buffers[Math.floor(studio.random() * buffers.length)];
    if (!buffer) return;
    const { offset, seconds } = loopPart(buffer.duration, FADE_SECONDS, studio.random);
    const fade = Math.min(FADE_SECONDS, seconds / 3);
    const source = new AudioBufferSourceNode(studio.context, { buffer, playbackRate: rate });
    const edge = studio.createGain(0, this.#volume);
    edge.gain.setValueAtTime(0, at);
    edge.gain.linearRampToValueAtTime(1, at + fade);
    edge.gain.setValueAtTime(1, at + seconds - fade);
    edge.gain.linearRampToValueAtTime(0, at + seconds);
    source.connect(edge);
    source.onended = () => {
      this.#sources.delete(source);
      edge.disconnect();
    };
    source.start(at, offset);
    source.stop(at + seconds);
    this.#sources.add(source);
    this.#next = at + seconds - fade;
  }

  stop(): void {
    this.#studio.glide(this.#volume.gain, 0, 0.15);
    if (!this.#sources.size) return;
    const end = this.#studio.now + 0.5;
    for (const source of this.#sources) source.stop(end);
    this.#sources.clear();
    this.#next = 0;
  }
}
