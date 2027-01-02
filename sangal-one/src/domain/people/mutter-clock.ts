import type { Random } from '../../shared/random';

/** Not faster than one line per second when the player asks for it. */
const PAUSE_MS = 900;
/** After a line on request the next one of its own takes at least this long. */
const QUIET_SECONDS = 20;

/** Decides when the player's figure says something: now and then by itself, or on request. */
export class MutterClock {
  #random: Random;
  #secondsLeft: number;
  #lastRequest = -PAUSE_MS;

  constructor(random: Random) {
    this.#random = random;
    this.#secondsLeft = 35 + random() * 40;
  }

  /** Lets time pass. Returns true when the figure should say something by itself. */
  tick(seconds: number): boolean {
    this.#secondsLeft -= seconds;
    if (this.#secondsLeft >= 0) return false;
    this.#secondsLeft = 50 + this.#random() * 80;
    return true;
  }

  /** The player asks for a line at the time `now` in milliseconds. */
  request(now: number): boolean {
    if (now - this.#lastRequest < PAUSE_MS) return false;
    this.#lastRequest = now;
    this.#secondsLeft = Math.max(this.#secondsLeft, QUIET_SECONDS);
    return true;
  }
}
