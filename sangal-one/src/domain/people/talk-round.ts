import { distanceBetween, type Point } from '../../shared/geometry';
import type { Random } from '../../shared/random';

/** Somebody who takes part in the round. */
export interface Talker {
  place: Point;
  isMainRole: boolean;
  isAway: boolean;
  lines: readonly SpokenLine[];
}

export interface SpokenLine {
  /** Name of the sound file. */
  voice: string;
  text: string;
}

export interface Speech<Member extends Talker> {
  speaker: Member;
  line: SpokenLine;
  /** False while the voice is still being loaded. */
  isHeard: boolean;
  /** Milliseconds, like all times of the round. */
  until: number;
}

interface Turn {
  nextLine: number;
  spokenAt: number;
}

const MAIN_ROLE_HEARD_M = 17;
const OTHERS_HEARD_M = 7.5;
const STANDING_BESIDE_M = 5;
const CHANCE_OF_NEIGHBOUR = 0.7;
const FIRST_LINE_AFTER = 500;
const LOADING_AT_MOST = 6000;
const PAUSE_AFTER_INTERRUPTION = 700;
const PAUSE_WITHOUT_BUBBLE = 900;
const PAUSE_WITHOUT_LISTENER = 600;
const SHORTEST_PAUSE = 1100;
const LONGER_PAUSE = 1300;

/** How long a line stays when no voice is heard. */
export const silentReadingSeconds = (text: string): number => 1.3 + text.length * 0.055;

/** Who of a group speaks when. Only one at a time, nobody twice in a row. */
export class TalkRound<Member extends Talker> {
  readonly members: readonly Member[];
  readonly #random: Random;
  readonly #turns: Map<Member, Turn>;
  #speech: Speech<Member> | null = null;
  #lastSpeaker: Member | null = null;
  #nextSpeechAt = 0;
  #isAwake = false;

  constructor(members: readonly Member[], random: Random) {
    this.members = members;
    this.#random = random;
    this.#turns = new Map(members.map((member) => [member, { nextLine: 0, spokenAt: 0 }]));
  }

  get speech(): Speech<Member> | null {
    return this.#speech;
  }

  get isAwake(): boolean {
    return this.#isAwake;
  }

  /** The player arrives. Who of the main roles starts is open. */
  wake(now: number): void {
    this.#isAwake = true;
    this.#nextSpeechAt = now + FIRST_LINE_AFTER;
    this.#lastSpeaker = null;
    for (const member of this.members) if (member.isMainRole) this.#turnOf(member).spokenAt = this.#random();
  }

  /** The player leaves or does something else. */
  sleep(now: number): void {
    this.interrupt(now);
    this.#isAwake = false;
  }

  interrupt(now: number): void {
    if (!this.#speech) return;
    this.#speech = null;
    this.#nextSpeechAt = now + PAUSE_AFTER_INTERRUPTION;
  }

  upcomingLine(member: Member): SpokenLine {
    const { lines } = member;
    const line = lines[this.#turnOf(member).nextLine % lines.length];
    if (!line) throw new Error('Somebody in the round has nothing to say');
    return line;
  }

  /** Ends a speech that is over. */
  finish(now: number): void {
    if (!this.#speech || now <= this.#speech.until) return;
    this.#lastSpeaker = this.#speech.speaker;
    this.#turnOf(this.#lastSpeaker).spokenAt = now;
    this.#speech = null;
    this.#nextSpeechAt = now + SHORTEST_PAUSE + this.#random() * LONGER_PAUSE;
  }

  /** Starts the next speech when it is time for one. */
  startNext(now: number, listener: Point): Speech<Member> | null {
    if (this.#speech || now <= this.#nextSpeechAt) return null;
    const speaker = this.#choose(listener);
    if (!speaker) {
      this.#nextSpeechAt = now + PAUSE_WITHOUT_LISTENER;
      return null;
    }
    const line = this.upcomingLine(speaker);
    this.#turnOf(speaker).nextLine++;
    this.#speech = { speaker, line, isHeard: false, until: now + LOADING_AT_MOST };
    return this.#speech;
  }

  /** The voice starts. Not for a speech that was interrupted while loading. */
  hear(speech: Speech<Member>, now: number, seconds: number): void {
    if (speech !== this.#speech) return;
    speech.until = now + seconds * 1000;
    speech.isHeard = true;
  }

  /** No bubble was free, so the line is dropped. */
  drop(speech: Speech<Member>, now: number): void {
    if (speech !== this.#speech) return;
    this.#speech = null;
    this.#nextSpeechAt = now + PAUSE_WITHOUT_BUBBLE;
  }

  #turnOf(member: Member): Turn {
    const turn = this.#turns.get(member);
    if (!turn) throw new Error('Not a member of the round');
    return turn;
  }

  /** The main roles in turn, the others mostly when the player stands beside them. */
  #choose(listener: Point): Member | null {
    const heard = this.members
      .map((member) => ({ member, distance: distanceBetween(member.place, listener) }))
      .filter(
        ({ member, distance }) =>
          member !== this.#lastSpeaker &&
          !member.isAway &&
          distance < (member.isMainRole ? MAIN_ROLE_HEARD_M : OTHERS_HEARD_M),
      );
    const beside = heard.filter(({ member, distance }) => !member.isMainRole && distance < STANDING_BESIDE_M);
    const [longestSilent] = heard
      .filter(({ member }) => member.isMainRole)
      .sort((one, other) => this.#turnOf(one.member).spokenAt - this.#turnOf(other.member).spokenAt);
    const candidates =
      beside.length > 0 && this.#random() < CHANCE_OF_NEIGHBOUR
        ? beside
        : longestSilent
          ? [longestSilent]
          : [];
    const chosen = candidates.length ? candidates[Math.floor(this.#random() * candidates.length)] : heard[0];
    return chosen?.member ?? null;
  }
}
