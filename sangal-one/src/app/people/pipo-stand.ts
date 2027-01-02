import type { Group } from 'three';
import type { StreetSounds } from '../../audio/street-sounds';
import { lookUpAngle, stoolPlace } from '../../domain/people/pipo-place';
import { PipoRules, type SoundedLine } from '../../domain/people/pipo-rules';
import { directionTo, distanceBetween, type Point } from '../../shared/geometry';
import type { PipoFigure } from '../../world/people/pipo';
import { PipoMotion } from '../../world/people/pipo-motion';
import { createStool } from '../../world/people/pipo-stool';
import { blockPlace } from './pipo-obstacles';
import { showBubble } from './speech-bubbles';
import { speakLine, type Place3, type StreetWorld } from './street-world';

const SHOW_DISTANCE = 95;
const HELICOPTER_RANGE = 450;
const CLICK_RANGE = 25;
const SAME_LEVEL = 3;
/** From so near he greets himself at the start, from further away over the radio. */
const NEAR_DISTANCE = 16;
/** How far up he looks when there is nothing in the sky. */
const USUAL_LOOK_UP = 0.55;

/** Pipo at one of his places, with the folding stool beside him. */
export class PipoStand implements Point {
  readonly x: number;
  readonly z: number;
  readonly #world: StreetWorld;
  readonly #sounds: StreetSounds;
  readonly #pipo: PipoFigure;
  readonly #rules: PipoRules;
  readonly #motion: PipoMotion;
  readonly #stool: Group;
  readonly #stoolPlace: Point;
  readonly #openPlace: (isOpen: boolean) => void;
  readonly #facing: number;
  #isAway = false;

  constructor(world: StreetWorld, sounds: StreetSounds, pipo: PipoFigure, place: Point & { facing: number }) {
    this.#sounds = sounds;
    this.x = place.x;
    this.z = place.z;
    this.#facing = place.facing;
    this.#world = world;
    this.#pipo = pipo;
    this.#motion = new PipoMotion(pipo, place.facing);
    this.#stool = createStool(world.kit);
    world.addToScene(this.#stool);
    this.#stoolPlace = stoolPlace(place, place.facing);
    this.#openPlace = blockPlace(world.obstacles, place, this.#stoolPlace);
    this.#rules = new PipoRules(place.facing, world.pipoLines, world.random, (line, milliseconds) => {
      showBubble(world.bubbles(), pipo.figure.stand, line.text, milliseconds);
      speakLine(world, 'pipo', line, this);
    });
  }

  /** His figure in the picture. */
  get group(): Group {
    return this.#pipo.figure.group;
  }

  /** On his way to the player only the folding stool stays. */
  leave(isAway: boolean): void {
    this.#isAway = isAway;
    this.#openPlace(isAway);
  }

  /** Says the greeting of the start if the player is near enough to see him wave. */
  greetStart(line: SoundedLine): boolean {
    const player = this.#world.player();
    const height = this.#world.groundAt(this.x, this.z);
    const isNear = distanceBetween(this, player) < NEAR_DISTANCE && Math.abs(player.y - height) < SAME_LEVEL;
    if (this.#isAway || !isNear) return false;
    this.#rules.greetStart(line);
    return true;
  }

  step(seconds: number): void {
    const player = this.#world.player();
    const distance = distanceBetween(this, player);
    const isShown = distance < SHOW_DISTANCE;
    this.#stool.visible = isShown;
    this.#pipo.figure.group.visible = isShown && !this.#isAway;
    if (this.#isAway) this.#placeStool();
    if (!isShown || this.#isAway) {
      this.#rules.forgetPlayer();
      return;
    }
    if (!seconds) return;
    this.#placeStool();
    this.#stool.rotation.y = this.#facing + 0.5;
    this.#act(player, distance, seconds);
  }

  #act(player: Point & { y: number }, distance: number, seconds: number): void {
    const world = this.#world;
    const rules = this.#rules;
    const place = { x: this.x, y: world.groundAt(this.x, this.z), z: this.z };
    const helicopter = this.#helicopterNearby();
    const facing = rules.step(
      {
        distance,
        towardsPlayer: directionTo(this, player),
        isSameLevel: Math.abs(player.y - place.y) < SAME_LEVEL,
        isSoundReady: world.isSoundReady(),
        isHelloHeld: world.isHelloHeld(),
        helicopter: helicopter && directionTo(this, helicopter),
      },
      seconds,
    );
    const moment = {
      mode: rules.mode,
      clock: rules.clock,
      facing,
      lookUp: helicopter ? lookUpAngle(place, helicopter) : USUAL_LOOK_UP,
      isWatchingHelicopter: helicopter !== null,
    };
    this.#motion.update(place, moment, seconds);
    if (rules.takesPhoto(this.#motion.raised)) this.#sounds.cameraClick(world.loudnessAt(this, CLICK_RANGE));
  }

  #helicopterNearby(): Place3 | null {
    const helicopter = this.#world.helicopter();
    return helicopter && distanceBetween(this, helicopter) < HELICOPTER_RANGE ? helicopter : null;
  }

  #placeStool(): void {
    const { x, z } = this.#stoolPlace;
    this.#stool.position.set(x, this.#world.groundAt(x, z), z);
  }
}
