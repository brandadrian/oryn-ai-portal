import type { Contact, PhoneReply, VisitSettings } from '../../content/schemas/phone';

export type CallStep = 'ringing' | 'greeting' | 'choosing' | 'replying' | 'ended';
/** Why somebody cannot come. `free` means that nothing stands in the way. */
export type Obstacle = 'free' | 'alreadyHere' | 'busy' | 'noSignal';
export type CallResult = 'comes' | 'staysAway';

export interface SpokenLine {
  speaker: 'contact' | 'player' | 'network';
  text: string;
}

const RINGING_SECONDS = 2.2;
const SECONDS_PER_LETTER = 0.065;
const SHORTEST_LINE_SECONDS = 1.4;

export const readingSeconds = (text: string): number =>
  SHORTEST_LINE_SECONDS + text.length * SECONDS_PER_LETTER;

/** One call from ringing to hanging up. Knows nothing about the screen or the sound. */
export class PhoneCall {
  readonly contact: Contact;
  readonly spoken: SpokenLine[] = [];
  #obstacle: Obstacle;
  #noSignalText: string;
  #step: CallStep = 'ringing';
  #secondsLeft = RINGING_SECONDS;
  #result: CallResult = 'staysAway';
  #visit: VisitSettings;

  constructor(contact: Contact, obstacle: Obstacle, noSignalText: string) {
    this.contact = contact;
    this.#visit = contact.visit;
    this.#obstacle = obstacle;
    this.#noSignalText = noSignalText;
  }

  get step(): CallStep {
    return this.#step;
  }

  /** Only final once the call has ended. */
  get result(): CallResult {
    return this.#result;
  }

  /** How the visit goes that was agreed on. */
  get visit(): VisitSettings {
    return this.#visit;
  }

  get replies(): readonly PhoneReply[] {
    return this.#step === 'choosing' ? this.contact.replies : [];
  }

  update(seconds: number): void {
    if (this.#step === 'choosing' || this.#step === 'ended') return;
    this.#secondsLeft -= seconds;
    if (this.#secondsLeft > 0) return;
    if (this.#step === 'ringing') this.#pickUp();
    else this.#step = this.#step === 'greeting' ? 'choosing' : 'ended';
  }

  choose(index: number): void {
    const reply = this.replies[index];
    if (!reply) return;
    this.spoken.push({ speaker: 'player', text: reply.say });
    this.#visit = reply.visit ?? this.contact.visit;
    this.#result = reply.comes ? 'comes' : 'staysAway';
    this.#speak('replying', { speaker: 'contact', text: reply.answer });
  }

  /** Whoever has already agreed to come does so, even if the player hangs up before the end of the sentence. */
  hangUp(): void {
    this.#step = 'ended';
  }

  #pickUp(): void {
    if (this.#obstacle === 'noSignal') {
      this.#speak('replying', { speaker: 'network', text: this.#noSignalText });
    } else if (this.#obstacle === 'free') {
      this.#speak('greeting', { speaker: 'contact', text: this.contact.greeting });
    } else {
      this.#speak('replying', { speaker: 'contact', text: this.contact[this.#obstacle] });
    }
  }

  #speak(step: CallStep, line: SpokenLine): void {
    this.#step = step;
    this.spoken.push(line);
    this.#secondsLeft = readingSeconds(line.text);
  }
}
