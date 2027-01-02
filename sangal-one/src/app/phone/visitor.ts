import type { Contact, VisitSettings } from '../../content/schemas/phone';
import { readingSeconds } from '../../domain/phone/phone-call';
import { Visit, type VisitEvent } from '../../domain/visits/visit';
import { directionTo, distanceBetween, type Point } from '../../shared/geometry';
import type { VisitorFigure } from '../../world/people/figure-kit';
import type { GameWorld, StandIn } from './game-world';
import type { Surroundings } from './surroundings';

const PAUSE_BETWEEN_LINES = 4.5;
const WALK_OVER_DISTANCE = 30;
const VISIBLE_DISTANCE = 90;
const CLOSEST_CAMERA = 0.8;

interface VisitorSettings {
  contact: Contact;
  visit: VisitSettings;
  shape: VisitorFigure;
  start: Point;
}

/** One called person in the city: the rules of the visit together with figure, voice and traffic. */
export class Visitor {
  readonly contact: Contact;
  readonly settings: VisitSettings;
  #world: GameWorld;
  #around: Surroundings;
  #shape: VisitorFigure;
  #visit: Visit;
  #standIn: StandIn;
  #secondsToLine = 0;
  #talkingSeconds = 0;
  #nextLine = 0;

  constructor({ contact, visit, shape, start }: VisitorSettings, world: GameWorld, around: Surroundings) {
    this.contact = contact;
    this.settings = visit;
    this.#world = world;
    this.#around = around;
    this.#shape = shape;
    this.#visit = new Visit(start, directionTo(start, world.player()), visit);
    this.#standIn = world.createStandIn(start);
    world.homes[contact.id]?.setAway(true);
  }

  /** Whoever stands close by walks over, everybody else comes around the corner. */
  static startPlace(contact: Contact, world: GameWorld, around: Surroundings): Point | null {
    const player = world.player();
    const home = world.homes[contact.id]
      ?.places()
      .find((place) => distanceBetween(place, player) < WALK_OVER_DISTANCE);
    return home ?? around.hiddenPlace();
  }

  get place(): Point {
    return this.#visit.place;
  }

  get state(): Visit['state'] {
    return this.#visit.state;
  }

  get isTalking(): boolean {
    return this.#talkingSeconds > 0;
  }

  update(seconds: number, mayTalk: boolean): void {
    this.#talkingSeconds -= seconds;
    const event = this.#visit.update(seconds, this.#around.forVisitor());
    if (event) this.#react(event);
    if (this.#visit.state === 'gone') {
      this.remove();
      return;
    }
    if (this.#visit.state === 'staying') this.#chat(seconds, mayTalk);
    this.#show(seconds);
  }

  sendAway(): void {
    this.#visit.sendAway();
  }

  remove(): void {
    this.#standIn.remove();
    this.#shape.setVisible(false);
    this.#world.homes[this.contact.id]?.setAway(false);
  }

  #react(event: VisitEvent): void {
    const { arrival, farewell, brings } = this.settings;
    if (event === 'arrived') {
      this.#say(arrival);
      if (brings === 'bratwurst') this.#world.giveBratwurst();
    }
    if (event === 'farewell') this.#say(farewell);
  }

  #chat(seconds: number, mayTalk: boolean): void {
    this.#secondsToLine -= seconds;
    if (this.#secondsToLine > 0 || !mayTalk) return;
    const { chat } = this.settings;
    const line = chat[this.#nextLine++ % chat.length];
    if (line) this.#say(line);
  }

  #say(text: string): void {
    this.#talkingSeconds = readingSeconds(text);
    this.#secondsToLine = this.#talkingSeconds + PAUSE_BETWEEN_LINES * (0.8 + Math.random() * 0.6);
    const { place } = this.#visit;
    this.#world.say(this.#shape.figure, text, this.#talkingSeconds, () => [place.x, place.z]);
  }

  #show(seconds: number): void {
    const { place, direction, speed } = this.#visit;
    const y = this.#world.groundAt(place.x, place.z);
    const ahead = { x: place.x + Math.sin(direction), z: place.z + Math.cos(direction) };
    const push = this.#standIn.follow(place, y, speed > 0.3 ? ahead : place);
    place.x += push.x;
    place.z += push.z;
    this.#shape.update(
      { ...place, y, direction, speed, isTalking: this.isTalking, isAngry: this.settings.isAngry ?? false },
      seconds,
    );
    const isNear = distanceBetween(place, this.#world.player()) < VISIBLE_DISTANCE;
    this.#shape.setVisible(isNear && this.#world.cameraDistance(place.x, place.z) > CLOSEST_CAMERA);
  }
}
