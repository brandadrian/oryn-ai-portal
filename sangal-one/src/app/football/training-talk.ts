import type { FootballContent, TrainingLine, TrainingOccasion } from '../../content/schemas/football';

const SECONDS_BETWEEN = 0.6;
/** What these lines comment on is over quickly, so they interrupt. */
const URGENT: readonly string[] = ['goal', 'save', 'post', 'miss'];

/** Chooses who says what. One of the two speaks at a time and no line comes twice in a row. */
export class TrainingTalk {
  #lines: FootballContent['lines'];
  #random: () => number;
  #last = new Map<TrainingOccasion, TrainingLine>();
  #secondsLeft = 0;
  #speaker: TrainingLine['by'] | null = null;

  constructor(lines: FootballContent['lines'], random = Math.random) {
    this.#lines = lines;
    this.#random = random;
  }

  get speaker(): TrainingLine['by'] | null {
    return this.#secondsLeft > SECONDS_BETWEEN ? this.#speaker : null;
  }

  update(seconds: number): void {
    this.#secondsLeft = Math.max(0, this.#secondsLeft - seconds);
  }

  /** The line for this occasion, or `null` while the other one is still speaking. */
  choose(occasion: TrainingOccasion, secondsFor: (text: string) => number): TrainingLine | null {
    if (this.#secondsLeft > 0 && !URGENT.includes(occasion)) return null;
    const all = this.#lines[occasion];
    const fresh = all.filter((line) => line !== this.#last.get(occasion));
    const choices = fresh.length > 0 ? fresh : all;
    const line = choices[Math.floor(this.#random() * choices.length)];
    if (!line) return null;
    this.#last.set(occasion, line);
    this.#speaker = line.by;
    this.#secondsLeft = secondsFor(line.text) + SECONDS_BETWEEN;
    return line;
  }
}
