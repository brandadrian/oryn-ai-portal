import type { SoundsContent } from '../content/schemas/sounds';
import { toDrop } from '../domain/audio/ambience';

/** Decoded sounds may take this much memory (FR-094). */
const BUDGET_BYTES = 40_000_000;
const BYTES_PER_SAMPLE = 4;

interface Entry {
  buffers: AudioBuffer[] | null;
  used: number;
}

/** Loads a recording when it is needed the first time and frees what was not heard for longest. */
export class Recordings {
  readonly #content: SoundsContent;
  #entries = new Map<string, Entry>();

  constructor(content: SoundsContent) {
    this.#content = content;
  }

  /** Null while it loads and for ever if a file fails, the generated sound is played then. */
  get(name: string, context: BaseAudioContext, now: number): AudioBuffer[] | null {
    const known = this.#entries.get(name);
    if (known) {
      known.used = now;
      return known.buffers;
    }
    const recording = this.#content.recordings[name];
    if (!recording) return null;
    const entry: Entry = { buffers: null, used: now };
    this.#entries.set(name, entry);
    Promise.all(recording.files.map((file) => this.#fetch(file, context)))
      .then((buffers) => {
        entry.buffers = buffers;
        this.#trim(entry.used);
      })
      .catch(() => {
        // The entry stays empty, so the file is not asked for again
      });
    return null;
  }

  async #fetch(file: string, context: BaseAudioContext): Promise<AudioBuffer> {
    const response = await fetch(`${this.#content.folder}${file}.mp3`);
    if (!response.ok) throw new Error(`${response.status} ${file}`);
    return context.decodeAudioData(await response.arrayBuffer());
  }

  #trim(now: number): void {
    const held = [...this.#entries].flatMap(([name, { buffers, used }]) => {
      if (!buffers) return [];
      const bytes = buffers.reduce(
        (sum, part) => sum + part.length * part.numberOfChannels * BYTES_PER_SAMPLE,
        0,
      );
      return [{ name, bytes, used }];
    });
    for (const name of toDrop(held, BUDGET_BYTES, now)) this.#entries.delete(name);
  }
}
