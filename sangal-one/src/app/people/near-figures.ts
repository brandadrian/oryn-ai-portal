// The people near the player get a body with a skeleton, everybody farther away stays simple
import { Matrix4, Vector3, type Object3D } from 'three';
import { postureOf } from '../../domain/people/bathing';
import {
  bathingPose,
  holdGlass,
  poseAt,
  raiseArms,
  sitPose,
  strideLength,
  type Pose,
} from '../../domain/people/gait';
import { nearColours, type PersonColours } from '../../domain/people/near-colours';
import type { PasserLook } from '../../domain/people/passer-look';
import { ModelPerson } from '../../world/people/model-person';
import type { NearBatch } from '../../world/people/near-batch';
import type { CityPasser } from './passers';

/** Farther away the simple figure looks the same */
const NEAR_M = 28;
const BODY_HEIGHT = 1.72;
/** Slower than this is standing, in metres per second */
const STANDING_SPEED = 0.15;
/** A jump in the place is no walking */
const LONGEST_STEP_M = 1;
/** Widths of the body against the model */
const WIDTHS = [1, 1.06, 0.96, 1.03, 0.98] as const;
const place = new Matrix4();
/** From the wrist to the middle of the glass */
const GRIP = new Vector3(0, 0.02, 0.08);

export interface NearWorld {
  player: () => { x: number; z: number };
  groundAt: (x: number, z: number) => number;
  /** Null if the look cannot be loaded. */
  createModel: (look: string) => Promise<Object3D | null>;
  /** Whether a person at this place is in the picture */
  isSeen: (place: Vector3) => boolean;
}

export interface NearSettings {
  /** Most figures with a skeleton at the same time */
  most: number;
  looks: {
    man: readonly string[];
    woman: readonly string[];
    bathers?: { man: readonly string[]; woman: readonly string[] };
  };
  /** Looks of older people with grey hair */
  grey: ReadonlySet<string>;
}

/** What the simple figure of a person is like, and the number of the person in the city */
type NumberedLook = PasserLook & { number: number };

interface Figure {
  person: ModelPerson | null;
  colours: PersonColours | null;
  /** Not everybody is equally slim */
  width: number;
  phase: number;
  walking: number;
  x: number;
  z: number;
}

export class NearFigures {
  #people: readonly CityPasser[];
  #world: NearWorld;
  #settings: NearSettings;
  #batch: NearBatch;
  #figures = new Map<CityPasser, Figure>();
  #shown = new Set<CityPasser>();

  constructor(people: readonly CityPasser[], settings: NearSettings, batch: NearBatch, world: NearWorld) {
    this.#people = people;
    this.#settings = settings;
    this.#batch = batch;
    this.#world = world;
  }

  /** Call after the people have walked. `seconds` is the time of the city. */
  update(seconds: number, elapsed: number): void {
    const chosen = new Set(this.#nearest());
    for (const person of this.#shown) if (!chosen.has(person)) this.#showSimple(person);
    this.#shown.clear();
    this.#batch.clear();
    for (const person of chosen) {
      const figure = this.#figureOf(person);
      if (!figure.person) continue;
      this.#showModel(person);
      this.#move(person, figure, seconds, elapsed);
      this.#shown.add(person);
    }
    this.#batch.finish();
  }

  #nearest(): CityPasser[] {
    const { most } = this.#settings;
    if (!most) return [];
    const me = this.#world.player();
    return this.#people
      .filter(({ group }) => group.visible && group.userData.look !== undefined)
      .map((person) => {
        const { x, z } = person.group.position;
        return { person, away: Math.hypot(x - me.x, z - me.z) };
      })
      .filter(({ away }) => away < NEAR_M)
      .sort((first, second) => first.away - second.away)
      .slice(0, most)
      .map(({ person }) => person);
  }

  #figureOf(person: CityPasser): Figure {
    const known = this.#figures.get(person);
    if (known) return known;
    const { x, z } = person.group.position;
    const { number, style, ...simple } = person.group.userData.look as NumberedLook;
    const width = WIDTHS[number % WIDTHS.length] as number;
    const created: Figure = { person: null, colours: null, width, phase: 0, walking: 0, x, z };
    this.#figures.set(person, created);
    const { looks, grey } = this.#settings;
    const { man, woman } = simple.bathes && looks.bathers ? looks.bathers : looks;
    const fitting = style % 2 ? woman : man;
    // Men and women take turns in the list of the city, so only every other number belongs to one of them
    const look = fitting[Math.floor(number / 2) % fitting.length];
    if (look)
      void this.#world.createModel(look).then((model) => {
        if (!model) return;
        created.colours = nearColours(simple, number, grey.has(look));
        created.person = new ModelPerson(model);
      });
    return created;
  }

  #showModel({ group }: CityPasser): void {
    group.userData.isModelled = true;
    for (const child of group.children) child.visible = false;
  }

  #showSimple({ group }: CityPasser): void {
    group.userData.isModelled = false;
    for (const child of group.children) {
      if (child.userData.rest) child.position.copy(child.userData.rest as Vector3);
      // Pieces that the crowd batch draws are hidden by it again
      child.visible = true;
    }
  }

  /** The glass goes with the hand of the model, which stands a little differently than the simple arm */
  #intoHand(group: Object3D, model: Object3D, place: Matrix4): void {
    const held = group.children.find((child) => child.userData.isHeld);
    const hand = model.getObjectByName('hand_r');
    if (!held || !hand) return;
    held.userData.rest ??= held.position.clone();
    held.position.setFromMatrixPosition(hand.matrixWorld).add(GRIP).applyMatrix4(place);
  }

  #poseOf(person: CityPasser, figure: Figure, seconds: number): Pose {
    const { number } = person.group.userData.look as { number: number };
    const posture = postureOf(person);
    if (posture) return bathingPose(posture, seconds, number);
    const pose = person.sits
      ? sitPose(seconds, number)
      : poseAt(figure.phase, figure.walking, seconds, number);
    if (person.holdsGlass) holdGlass(pose);
    if ((person.scare ?? 0) > 0.5) raiseArms(pose);
    return pose;
  }

  #move(person: CityPasser, figure: Figure, seconds: number, elapsed: number): void {
    const { group } = person;
    const { x, z } = group.position;
    const walked = Math.hypot(x - figure.x, z - figure.z);
    figure.x = x;
    figure.z = z;
    const isStep = walked < LONGEST_STEP_M && elapsed > 0;
    const isWalking = isStep && walked / elapsed > STANDING_SPEED;
    figure.walking += ((isWalking ? 1 : 0) - figure.walking) * Math.min(1, elapsed * 6);
    if (isStep) figure.phase += (walked * 2 * Math.PI) / strideLength(BODY_HEIGHT * group.scale.y);
    const pose = this.#poseOf(person, figure, seconds);
    if (!figure.person || !figure.colours) return;
    // The simple figure bobs with its own step, the model has its own
    // Who sits stays as low as the whole person stands
    const isLow = person.sits === true || postureOf(person) !== null;
    const rise = isLow
      ? pose.rise
      : (this.#world.groundAt(x, z) + (person.hop ?? 0) - group.position.y) / group.scale.y + pose.rise;
    if (!this.#world.isSeen(group.position)) return;
    figure.person.pose(pose);
    place.makeScale(figure.width, 1, figure.width).setPosition(0, rise, 0);
    if (person.holdsGlass) this.#intoHand(group, figure.person.model, place);
    group.updateMatrixWorld(true);
    this.#batch.add(figure.person, place.premultiply(group.matrixWorld), figure.colours);
  }
}
