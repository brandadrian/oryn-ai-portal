// The timetable of the buses at a stop with a board, and which bus of the game drives which departure

/** Seconds between the departures of two lines with neighbouring numbers, so that they do not all come at once */
const SPREAD = 137;
/** A bus counts for a departure that is at most this far off, as a share of the headway */
const NEAR_SHARE = 0.5;
/** A departure without a bus is given up after this many seconds */
const GIVE_UP_LATE = 20;
/** A bus that vanishes while farther than this from the stop did not serve it */
const VANISHED_SECONDS = 15;

/** One departure of a line: `line` is its number in the list of lines */
export interface Slot {
  key: string;
  line: number;
  /** Seconds until it is due, negative once it is late */
  due: number;
}

interface Claim {
  key: string;
  seconds: number;
}

/** A bus of the game on its way to the stop */
export interface Arriving {
  bus: object;
  line: number;
  seconds: number;
}

export class BusTimetable {
  readonly #every: number;
  readonly #claims = new Map<object, Claim>();
  readonly #done = new Map<string, number>();
  #clock = 0;

  constructor(every: number) {
    this.#every = every;
  }

  /** The departures of some lines that have no bus yet, the soonest first */
  open(lines: readonly number[]): Slot[] {
    const taken = new Set([...this.#claims.values()].map((claim) => claim.key));
    return lines
      .flatMap((line) => {
        const offset = (line * SPREAD) % this.#every;
        const first = Math.ceil((this.#clock - GIVE_UP_LATE - offset) / this.#every);
        return [0, 1].map((i) => {
          const number = first + i;
          const due = number * this.#every + offset - this.#clock;
          return { key: `${String(line)}:${String(number)}`, line, due };
        });
      })
      .filter((slot) => !taken.has(slot.key) && !this.#done.has(slot.key))
      .sort((one, two) => one.due - two.due);
  }

  /** The bus drives this departure */
  claim(bus: object, key: string, seconds: number): void {
    this.#claims.set(bus, { key, seconds });
  }

  /** Takes note of the buses on their way: each one drives the next departure of its line */
  update(clock: number, arriving: readonly Arriving[]): void {
    this.#clock = clock;
    const here = new Set(arriving.map((item) => item.bus));
    for (const [bus, claim] of this.#claims) {
      if (here.has(bus)) continue;
      this.#claims.delete(bus);
      if (claim.seconds < VANISHED_SECONDS) this.#done.set(claim.key, clock);
    }
    for (const { bus, line, seconds } of arriving) {
      const claim = this.#claims.get(bus);
      if (claim) claim.seconds = seconds;
      else {
        const slot = this.open([line]).find(
          (item) => Math.abs(item.due - seconds) < this.#every * NEAR_SHARE,
        );
        if (slot) this.claim(bus, slot.key, seconds);
      }
    }
    for (const [key, time] of this.#done)
      if (Math.abs(clock - time) > this.#every * 2) this.#done.delete(key);
  }
}
