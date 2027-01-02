import type { Group } from 'three';
import type { PlayerSounds } from '../../audio/player-sounds';
import type { TalkContent } from '../../content/schemas/talk';
import { MutterClock } from '../../domain/people/mutter-clock';
import { headPose, isBoxer, type CharacterId } from '../../domain/people/player-character';
import {
  findPunchTarget,
  fistReach,
  LANDING_SHARE,
  PUNCH_SECONDS,
  punchPose,
} from '../../domain/people/punch';
import {
  continueEscape,
  isDizzy,
  staggerPose,
  startEscape,
  type EscapeWorld,
  type Runner,
} from '../../domain/people/run-away';
import type { Point } from '../../shared/geometry';
import type { Random } from '../../shared/random';
import type { DizzyStars } from '../../world/people/player/dizzy-stars';
import type { Hero } from './player-wardrobe';

/** Where the arm of the player rests, as the figure is built. */
const ARM_REST_Z = -0.005;

export interface Passerby extends Runner {
  group: Group;
}

interface PlayerState extends Point {
  /** Direction of the player. */
  a: number;
  pitch: number;
  isDriving: boolean;
  isInAir: boolean;
}

/** Everything the temper of the player needs from the game. */
export interface TemperWorld extends EscapeWorld {
  lines: TalkContent['hero'];
  sounds: PlayerSounds;
  stars: DizzyStars;
  hero: Hero;
  /** The chosen figure and its head. */
  figure: () => { id: CharacterId; head: Group };
  player: () => PlayerState;
  people: readonly Passerby[];
  /** The clock of the city in milliseconds. */
  cityTime: () => number;
  /** A window or the large map covers the game. */
  isWindowOpen: () => boolean;
  /** The start screen or the settings are open. */
  isInMenu: () => boolean;
  /** Gives the person the fields for a detour if nothing has happened to it yet. */
  prepare: (person: Passerby) => void;
  showBubble: (owner: Hero | Passerby, text: string) => void;
  /** `follow` returns the place of a moving speaker. */
  sayLine: (text: string, at: Point, follow?: () => Point) => void;
  random: Random;
  /** Milliseconds of a clock that never stops. */
  now: () => number;
}

/** Punching, grumbling and greeting of the player. People who are hit stagger and run away, nobody gets hurt. */
export class PlayerTemper {
  #world: TemperWorld;
  #clock: MutterClock;
  #punchLeft = 0;
  #hasLanded = false;
  #runners = new Set<Passerby>();
  #dizzy: Passerby | null = null;

  constructor(world: TemperWorld) {
    this.#world = world;
    this.#clock = new MutterClock(world.random);
  }

  /** Seconds until the running punch is over. */
  get punchLeft(): number {
    return this.#punchLeft;
  }

  punch(): void {
    const { figure, player, isWindowOpen, sounds } = this.#world;
    const { isDriving, isInAir } = player();
    if (!isBoxer(figure().id) || isDriving || isInAir || this.#punchLeft > 0 || isWindowOpen()) return;
    this.#punchLeft = PUNCH_SECONDS;
    this.#hasLanded = false;
    sounds.swing();
  }

  /** On request: Saba grumbles, Ueli greets. */
  mutterNow(): void {
    const { player, isInMenu, isWindowOpen, now } = this.#world;
    if (player().isDriving || isInMenu() || isWindowOpen()) return;
    if (this.#clock.request(now())) this.#mutter();
  }

  /** Once per frame after the player has moved. */
  update(seconds: number): void {
    const { figure, player, cityTime, stars } = this.#world;
    const { a: view, pitch, isDriving } = player();
    const { nod, turn } = headPose(cityTime(), isDriving ? null : pitch);
    figure().head.rotation.set(nod, turn, 0);
    if (this.#punchLeft > 0) this.#movePunch(seconds);
    this.#moveRunners(seconds);
    const dizzy = this.#dizzy && isDizzy(this.#dizzy) ? this.#dizzy.group.position : null;
    stars.update(dizzy, seconds, view);
    if (!isDriving && seconds && this.#clock.tick(seconds)) this.#mutter();
  }

  /** Tips somebody who was just hit. The walker calls it after placing the person. */
  stagger(person: Passerby): void {
    const pose = person.out && staggerPose(person.out.t);
    if (pose) person.group.rotateX(pose.back).rotateZ(pose.sideways);
  }

  #movePunch(seconds: number): void {
    const { hero } = this.#world;
    this.#punchLeft -= seconds;
    const share = 1 - Math.max(0, this.#punchLeft) / PUNCH_SECONDS;
    const pose = punchPose(fistReach(share));
    const arm = hero.limbs[0]?.arm;
    if (!arm) return;
    arm.rotation.x = pose.lift;
    arm.rotation.z = pose.sideways;
    arm.position.z = ARM_REST_Z + pose.forward;
    hero.group.rotation.y += pose.twist;
    if (!this.#hasLanded && share > LANDING_SHARE) {
      this.#hasLanded = true;
      this.#strike();
    }
    if (this.#punchLeft > 0) return;
    arm.rotation.z = 0;
    arm.position.z = ARM_REST_Z;
  }

  #strike(): void {
    const { player, people, prepare, showBubble, sayLine, sounds, lines, random } = this.#world;
    const me = player();
    const person = findPunchTarget(me, me.a, people);
    if (!person) return;
    if (person.ox === undefined) prepare(person);
    startEscape(person, me, random);
    this.#runners.add(person);
    this.#dizzy = person;
    const ouch = pickLine(lines.ouch, random);
    showBubble(person, ouch);
    sayLine(ouch, person.group.position);
    sounds.hit();
  }

  #moveRunners(seconds: number): void {
    for (const person of this.#runners) {
      if (continueEscape(person, seconds, this.#world)) continue;
      this.#runners.delete(person);
      if (this.#dizzy === person) this.#dizzy = null;
    }
  }

  #mutter(): void {
    const { figure, hero, player, lines, showBubble, sayLine, sounds, random } = this.#world;
    if (isBoxer(figure().id)) {
      showBubble(hero, pickLine(lines.grumble, random));
      sounds.grumble();
      return;
    }
    const hello = pickLine(lines.hello, random);
    showBubble(hero, hello);
    sayLine(hello, player(), player);
  }
}

const pickLine = (lines: readonly string[], random: Random): string =>
  lines[Math.floor(random() * lines.length)] ?? '';
