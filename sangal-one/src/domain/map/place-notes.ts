import { distanceBetween, type Point } from '../../shared/geometry';

/** A short text about a well-known place. */
export interface PlaceNote extends Point {
  name: string;
  text: string;
}

const RADIUS_M = 38;
const LEFT_BEHIND_M = RADIUS_M * 2.5;
/** The same text comes again after this time at the earliest */
const REPEAT_AFTER_S = 240;
const SHOWN_S = 11;
const PAUSE_S = 4;

/** Decides which text appears when somebody arrives at a well-known place. Times are in seconds. */
export class PlaceNotes {
  readonly #notes: readonly PlaceNote[];
  readonly #shownAt = new Map<PlaceNote, number>();
  #current: PlaceNote | null = null;
  #hideAt = 0;
  #nextAt = 0;

  constructor(notes: readonly PlaceNote[]) {
    this.#notes = notes;
  }

  /** True once the text was there long enough or the player has gone on. */
  isOver(player: Point, now: number): boolean {
    if (now > this.#hideAt) return true;
    return this.#current !== null && distanceBetween(this.#current, player) > LEFT_BEHIND_M;
  }

  /** The next text to show, or null. */
  next(player: Point, now: number): PlaceNote | null {
    if (now < this.#nextAt) return null;
    let nearest: PlaceNote | null = null;
    let shortest = RADIUS_M;
    for (const note of this.#notes) {
      const distance = distanceBetween(note, player);
      if (distance >= shortest || this.#wasShownLately(note, now)) continue;
      nearest = note;
      shortest = distance;
    }
    if (!nearest) return null;
    this.#shownAt.set(nearest, now);
    this.#current = nearest;
    this.#hideAt = now + SHOWN_S;
    this.#nextAt = this.#hideAt + PAUSE_S;
    return nearest;
  }

  #wasShownLately(note: PlaceNote, now: number): boolean {
    return now - (this.#shownAt.get(note) ?? -Infinity) < REPEAT_AFTER_S;
  }
}
