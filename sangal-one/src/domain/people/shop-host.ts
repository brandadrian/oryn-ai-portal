// What somebody behind a counter says, see FR-133: greets once per visit, asks at the counter, hands over and says goodbye
import { readingSeconds } from '../phone/phone-call';

const LEFT_M = 6;
/** Nobody hears a goodbye from further away */
const OUT_OF_EARSHOT_M = 14;
/** Time to come through the door first */
const DELAY_S = 0.6;

export type HostLineKind = 'greetings' | 'questions' | 'working' | 'handing' | 'goodbyes';
export type HostLines = Readonly<Record<HostLineKind, readonly string[]>>;

export interface ShopVisit {
  isInside: boolean;
  isAtCounter: boolean;
  /** From the door to the player */
  distance: number;
  canSpeak: boolean;
}

export class ShopHost {
  readonly #lines: HostLines;
  readonly #say: (line: string, kind: HostLineKind) => void;
  readonly #next = new Map<HostLineKind, number>();
  #inside = 0;
  /** Until the last line has been read */
  #busy = 0;
  #hasGreeted = false;
  #hasAsked = false;
  #owesGoodbye = false;

  constructor(lines: HostLines, say: (line: string, kind: HostLineKind) => void) {
    this.#lines = lines;
    this.#say = say;
  }

  update(seconds: number, visit: ShopVisit): void {
    this.#busy = Math.max(0, this.#busy - seconds);
    if (visit.isInside) this.#serve(seconds, visit);
    else this.#seeOff(visit);
  }

  /** Lines of a kind come in turn, so with two or more none is said twice in a row. */
  speak(kind: HostLineKind): void {
    const lines = this.#lines[kind];
    const turn = this.#next.get(kind) ?? 0;
    const line = lines[turn % lines.length];
    this.#next.set(kind, turn + 1);
    if (line === undefined) return;
    this.#busy = readingSeconds(line);
    this.#say(line, kind);
  }

  /** The player has ordered, maybe without waiting for the greeting or the question. */
  takeOrder(): void {
    this.#hasGreeted = true;
    this.#owesGoodbye = true;
    this.#hasAsked = true;
    this.speak('working');
  }

  #serve(seconds: number, { isAtCounter, canSpeak }: ShopVisit): void {
    this.#inside += seconds;
    if (this.#inside < DELAY_S || !canSpeak) return;
    if (!this.#hasGreeted) {
      this.#hasGreeted = true;
      this.#owesGoodbye = true;
      this.speak('greetings');
    } else if (isAtCounter && !this.#hasAsked && this.#busy === 0) {
      this.#hasAsked = true;
      this.speak('questions');
    }
  }

  #seeOff({ distance, canSpeak }: ShopVisit): void {
    this.#inside = 0;
    if (distance > OUT_OF_EARSHOT_M) this.#owesGoodbye = false;
    if (this.#owesGoodbye && canSpeak) {
      this.#owesGoodbye = false;
      this.speak('goodbyes');
    }
    // Who only steps to the door and back is still the same guest
    if (distance <= LEFT_M) return;
    this.#hasGreeted = false;
    this.#hasAsked = false;
  }
}
