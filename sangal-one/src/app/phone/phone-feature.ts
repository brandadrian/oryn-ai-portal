import { PhoneSounds } from '../../audio/phone-sounds';
import type { Contact, PhoneContent } from '../../content/schemas/phone';
import { PhoneCall, type CallStep, type Obstacle } from '../../domain/phone/phone-call';
import type { JobBook } from '../../ui/phone/jobs-view';
import { PhoneScreen } from '../../ui/phone/phone-screen';
import { Cyclist } from '../../world/people/cyclist';
import type { VisitorFigure } from '../../world/people/figure-kit';
import { createSalesGuy } from '../../world/people/visitor-looks';
import { WalkingFigure } from '../../world/people/walking-figure';
import type { GameWorld } from './game-world';
import { handlePhoneKeys, PHONE_KEY } from './phone-keys';
import { Surroundings } from './surroundings';
import { Visitor } from './visitor';

const RING_INTERVAL = 1.6;

/** The player's phone: whoever is called answers and comes to the player. */
export class PhoneFeature {
  readonly screen: PhoneScreen;
  #content: PhoneContent;
  #world: GameWorld;
  #sounds: PhoneSounds;
  #around: Surroundings;
  #figures = new Map<string, VisitorFigure>();
  #visitors: Visitor[] = [];
  #call: PhoneCall | null = null;
  #announcedLines = 0;
  #secondsToRing = 0;

  constructor(content: PhoneContent, world: GameWorld, jobs: JobBook, hasKeyboard: boolean) {
    this.#content = content;
    this.#world = world;
    this.#sounds = new PhoneSounds(world.audioOutput);
    this.#around = new Surroundings(world);
    this.screen = new PhoneScreen(
      content,
      {
        call: (index) => {
          this.#dial(index);
        },
        choose: (index) => {
          this.#call?.choose(index);
        },
        hangUp: () => {
          this.#call?.hangUp();
        },
        isVisiting: (index) => this.#isVisiting(content.contacts[index]),
        jobs,
      },
      hasKeyboard ? PHONE_KEY.label : '',
    );
    handlePhoneKeys(this.screen, world.isPaused);
  }

  get visitors(): readonly Visitor[] {
    return this.#visitors;
  }

  get callStep(): CallStep | null {
    return this.#call?.step ?? null;
  }

  /** Once per frame, `seconds` is 0 while the game stands still. */
  update(seconds: number): void {
    if (seconds <= 0) return;
    this.#updateCall(seconds);
    if (this.#visitors.length === 0) return;
    this.#around.update(seconds);
    for (const visitor of this.#visitors) {
      visitor.update(seconds, !this.#visitors.some((other) => other.isTalking));
    }
    const remaining = this.#visitors.filter((visitor) => visitor.state !== 'gone');
    if (remaining.length === this.#visitors.length) return;
    this.#visitors = remaining;
    this.screen.refresh();
  }

  #isVisiting(contact: Contact | undefined): boolean {
    return this.#visitors.some((visitor) => visitor.contact === contact);
  }

  #dial(index: number): void {
    const contact = this.#content.contacts[index];
    if (!contact || this.#call) return;
    this.#call = new PhoneCall(contact, this.#obstacleFor(contact), this.#content.labels.noSignal);
    this.#announcedLines = 0;
    this.#secondsToRing = 0;
  }

  #obstacleFor(contact: Contact): Obstacle {
    if (this.#world.player().isUnderground) return 'noSignal';
    if (this.#isVisiting(contact)) return 'alreadyHere';
    return this.#world.obstacleFor(contact.id);
  }

  #updateCall(seconds: number): void {
    const call = this.#call;
    if (!call) return;
    call.update(seconds);
    this.#secondsToRing -= seconds;
    if (call.step === 'ringing' && this.#secondsToRing <= 0) {
      this.#sounds.ring();
      this.#secondsToRing = RING_INTERVAL;
    }
    this.#announceNewLines(call);
    if (call.step === 'ended') this.#finish(call);
    this.screen.showCall(this.#call);
  }

  #announceNewLines(call: PhoneCall): void {
    for (const line of call.spoken.slice(this.#announcedLines)) {
      const earpiece = this.#sounds.earpiece();
      if (line.speaker === 'contact' && earpiece) this.#world.sayOnPhone(line.text, earpiece);
    }
    this.#announcedLines = call.spoken.length;
  }

  #finish(call: PhoneCall): void {
    this.#sounds.hangUp();
    this.#call = null;
    if (call.result !== 'comes') return;
    this.#invite(call);
    this.screen.toggle(false);
  }

  #invite({ contact, visit }: PhoneCall): void {
    const start = Visitor.startPlace(contact, this.#world, this.#around);
    if (!start || this.#isVisiting(contact)) return;
    const settings = { contact, visit, shape: this.#figureOf(contact), start };
    this.#visitors.push(new Visitor(settings, this.#world, this.#around));
  }

  /** Built at the first call, kept for the next one. */
  #figureOf({ id }: Contact): VisitorFigure {
    const known = this.#figures.get(id);
    if (known) return known;
    const { kit } = this.#world;
    const create: Record<Contact['id'], () => VisitorFigure> = {
      pipo: () => new WalkingFigure(kit, this.#world.createPipo()),
      sales: () => new WalkingFigure(kit, createSalesGuy(kit)),
      breu: () => new Cyclist(kit),
      trudi: () => this.#world.createTrudi(),
    };
    const figure = create[id]();
    this.#figures.set(id, figure);
    return figure;
  }
}
