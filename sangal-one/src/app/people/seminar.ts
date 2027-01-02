import type { CampusPeopleContent, CampusPerson, CampusStage } from '../../content/schemas/campus-people';
import { stageFrame, stageTurn, turnToPlayer } from '../../domain/people/seminar-stage';
import { silentReadingSeconds, TalkRound, type Speech, type Talker } from '../../domain/people/talk-round';
import { distanceBetween, type Point } from '../../shared/geometry';
import type { Random } from '../../shared/random';
import { SEMINAR_LOOKS, type SeminarLook } from '../../world/people/seminar/looks';
import type { SeminarFigure } from '../../world/people/seminar/seminar-figure';
import type { Bubble, BubbleOwner } from './speech-bubbles';

const ACTIVE_M = 110;
const TALKING_M = 24;
const CLOSE_M = 4;
const VISIBLE_M = 95;
const VISIBLE_ON_WEAK_DEVICES_M = 60;
/** Closer than this the camera would look into a head. */
const CAMERA_INSIDE_M = 0.7;
const BUBBLE_STAYS_SECONDS = 0.45;

/** Everything the seminar needs from the game. */
export interface SeminarWorld {
  hasDetail: boolean;
  /** Milliseconds */
  now: () => number;
  player: () => Point;
  camera: () => Point;
  groundAt: (x: number, z: number) => number;
  /** The part of the city with the stage is loaded. */
  isStageLoaded: () => boolean;
  /** A full-screen view or the start screen covers the game. */
  isCovered: () => boolean;
  createFigure: (look: SeminarLook) => SeminarFigure;
  bubbles: () => readonly Bubble[];
  showBubble: (owner: BubbleOwner, text: string) => void;
  loadVoice: (voice: string) => void;
  /** Returns the length in seconds, 0 when nothing is heard. */
  sayVoice: (voice: string, at: Point, range: number) => Promise<number>;
  random: Random;
}

interface Participant extends Talker {
  person: CampusPerson;
  place: Point;
  facing: number;
  /** Built when the player comes near for the first time. */
  figure: SeminarFigure | null;
}

/** The management seminar: who takes part, stands on the stage that is handed in and talks in turn. */
export class Seminar {
  readonly #world: SeminarWorld;
  readonly #participants: readonly Participant[];
  readonly #round: TalkRound<Participant>;
  readonly #middle: Point;

  constructor(people: CampusPeopleContent['people'], stage: CampusStage, world: SeminarWorld) {
    this.#world = world;
    const frame = stageFrame(stage);
    const placeOf = ({ along, across }: { along: number; across: number }) => frame.pointAt(along, across);
    this.#middle = placeOf(stage.middle);
    this.#participants = people
      .filter(({ onlyWithDetail }) => world.hasDetail || !onlyWithDetail)
      .map((person) => ({
        person,
        place: placeOf(stage.places[person.id]),
        facing: stageTurn(stage) + stage.places[person.id].facing,
        isMainRole: person.isMainRole,
        isAway: false,
        lines: person.lines,
        figure: null,
      }));
    this.#round = new TalkRound(this.#participants, world.random);
  }

  get figures(): SeminarFigure[] {
    return this.#participants.flatMap(({ figure }) => figure ?? []);
  }

  get speaker(): SeminarFigure | null {
    return this.#round.speech?.speaker.figure ?? null;
  }

  placeOf(id: string): Point {
    return this.#participantOf(id).place;
  }

  /** Somebody was called and is not here. */
  setAway(id: string, isAway: boolean): void {
    const participant = this.#participantOf(id);
    participant.isAway = isAway;
    if (isAway && this.#round.speech?.speaker === participant) this.#interrupt(this.#world.now());
  }

  update(seconds: number): void {
    const now = this.#world.now();
    const distance = distanceBetween(this.#middle, this.#world.player());
    if (distance >= ACTIVE_M || !this.#world.isStageLoaded()) {
      this.#leave(now);
      return;
    }
    for (const participant of this.#participants)
      participant.figure ??= this.#world.createFigure(SEMINAR_LOOKS[participant.person.id]);
    const isCovered = this.#world.isCovered();
    if (isCovered) this.#sleep(now);
    else if (this.#round.speech) this.#round.finish(now);
    else if (distance < TALKING_M) this.#talk(now);
    for (const participant of this.#participants) this.#move(participant, now / 1000, seconds, isCovered);
  }

  #leave(now: number): void {
    for (const figure of this.figures) figure.group.visible = false;
    this.#sleep(now);
  }

  #sleep(now: number): void {
    this.#interrupt(now);
    this.#round.sleep(now);
  }

  #interrupt(now: number): void {
    if (!this.#round.speech) return;
    const figures: (BubbleOwner | null)[] = this.figures;
    for (const bubble of this.#world.bubbles()) if (figures.includes(bubble.p)) bubble.end = 0;
    this.#round.interrupt(now);
  }

  #talk(now: number): void {
    if (!this.#round.isAwake) {
      this.#round.wake(now);
      for (const member of this.#participants) this.#world.loadVoice(this.#round.upcomingLine(member).voice);
    }
    const speech = this.#round.startNext(now, this.#world.player());
    if (speech) void this.#speak(speech);
  }

  async #speak(speech: Speech<Participant>): Promise<void> {
    const { speaker, line } = speech;
    const heard = await this.#world.sayVoice(line.voice, speaker.place, speaker.person.voiceRange);
    if (this.#round.speech !== speech || !speaker.figure) return;
    const seconds = heard || silentReadingSeconds(line.text);
    if (this.#showBubble(speaker.figure, line.text, seconds + BUBBLE_STAYS_SECONDS))
      this.#round.hear(speech, this.#world.now(), seconds);
    else this.#round.drop(speech, this.#world.now());
  }

  /** The bubble stays as long as the voice. Returns false when all bubbles are taken. */
  #showBubble(owner: BubbleOwner, text: string, seconds: number): boolean {
    const find = () => this.#world.bubbles().find((bubble) => bubble.p === owner);
    if (!find()) this.#world.showBubble(owner, text);
    const bubble = find();
    if (bubble) bubble.end = this.#world.now() + seconds * 1000;
    return bubble !== undefined;
  }

  #move(participant: Participant, time: number, seconds: number, isCovered: boolean): void {
    const { figure, place, facing, isAway } = participant;
    if (!figure) return;
    const fromCamera = distanceBetween(place, this.#world.camera());
    const visibleTo = this.#world.hasDetail ? VISIBLE_M : VISIBLE_ON_WEAK_DEVICES_M;
    figure.group.visible = !isAway && fromCamera < visibleTo && fromCamera > CAMERA_INSIDE_M;
    if (!figure.group.visible) return;
    const player = this.#world.player();
    const speech = this.#round.speech;
    figure.update({
      at: [place.x, this.#world.groundAt(place.x, place.z), place.z],
      facing,
      turnToPlayer: isCovered ? 0 : turnToPlayer(place, facing, player),
      isPlayerClose: distanceBetween(place, player) < CLOSE_M,
      isTalking: speech?.speaker === participant && speech.isHeard,
      time,
      seconds,
    });
  }

  #participantOf(id: string): Participant {
    const participant = this.#participants.find(({ person }) => person.id === id);
    if (!participant) throw new Error(`Nobody at the seminar is called ${id}`);
    return participant;
  }
}
