// The people near the player on the sample square get a body with a skeleton, everybody else stays simple
import { Mesh, type Material, type Object3D } from 'three';
import { poseAt, raiseArms, strideLength } from '../../domain/people/gait';
import { ModelPerson } from '../../world/people/model-person';
import type { CityPasser } from './passers';

/** Farther away the simple figure looks the same */
const NEAR_M = 28;
const BODY_HEIGHT = 1.72;
/** Slower than this is standing, in metres per second */
const STANDING_SPEED = 0.15;
/** A jump in the place is no walking */
const LONGEST_STEP_M = 1;

export interface NearWorld {
  player: () => { x: number; z: number };
  groundAt: (x: number, z: number) => number;
  /** Null if the look cannot be loaded. */
  createModel: (look: string) => Promise<Object3D | null>;
}

export interface NearSettings {
  /** Most figures with a skeleton at the same time */
  most: number;
  square: { x: number; z: number; radius: number };
  looks: { man: readonly string[]; woman: readonly string[] };
}

interface Figure {
  person: ModelPerson | null;
  phase: number;
  walking: number;
  x: number;
  z: number;
}

export class NearFigures {
  #people: readonly CityPasser[];
  #world: NearWorld;
  #settings: NearSettings;
  /** The shared material of the soft shadow under a person, which stays */
  #shadow: Material;
  #figures = new Map<CityPasser, Figure>();
  #shown = new Set<CityPasser>();

  constructor(people: readonly CityPasser[], settings: NearSettings, shadow: Material, world: NearWorld) {
    this.#people = people;
    this.#settings = settings;
    this.#shadow = shadow;
    this.#world = world;
  }

  /** Call after the people have walked. `seconds` is the time of the city. */
  update(seconds: number, elapsed: number): void {
    const chosen = new Set(this.#nearest());
    for (const person of this.#shown) if (!chosen.has(person)) this.#showSimple(person);
    this.#shown.clear();
    for (const person of chosen) {
      const figure = this.#figureOf(person);
      if (!figure.person) continue;
      this.#showModel(person, figure.person.model);
      this.#move(person, figure, seconds, elapsed);
      this.#shown.add(person);
    }
  }

  #nearest(): CityPasser[] {
    const { most, square } = this.#settings;
    if (!most) return [];
    const me = this.#world.player();
    return this.#people
      .filter(({ group }) => group.visible && group.userData.look !== undefined)
      .map((person) => {
        const { x, z } = person.group.position;
        const isOnSquare = Math.hypot(x - square.x, z - square.z) < square.radius;
        return { person, away: isOnSquare ? Math.hypot(x - me.x, z - me.z) : Infinity };
      })
      .filter(({ away }) => away < NEAR_M)
      .sort((first, second) => first.away - second.away)
      .slice(0, most)
      .map(({ person }) => person);
  }

  #figureOf(person: CityPasser): Figure {
    let figure = this.#figures.get(person);
    if (figure) return figure;
    const { x, z } = person.group.position;
    figure = { person: null, phase: 0, walking: 0, x, z };
    this.#figures.set(person, figure);
    const { style, number } = person.group.userData.look as { style: number; number: number };
    const looks = style % 2 ? this.#settings.looks.woman : this.#settings.looks.man;
    const look = looks[number % looks.length];
    const created = figure;
    if (look)
      void this.#world.createModel(look).then((model) => {
        if (model) created.person = new ModelPerson(model);
      });
    return figure;
  }

  #showModel(person: CityPasser, model: Object3D): void {
    const { group } = person;
    if (model.parent !== group) group.add(model);
    model.visible = true;
    group.userData.isModelled = true;
    for (const child of group.children) if (child !== model && !this.#isShadow(child)) child.visible = false;
  }

  #showSimple(person: CityPasser): void {
    const model = this.#figures.get(person)?.person?.model;
    const { group } = person;
    group.userData.isModelled = false;
    // Pieces that the crowd batch draws are hidden by it again
    for (const child of group.children) child.visible = child !== model;
  }

  #isShadow(object: Object3D): boolean {
    return object instanceof Mesh && object.material === this.#shadow;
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
    const look = group.userData.look as { number: number };
    const pose = poseAt(figure.phase, figure.walking, seconds, look.number);
    if ((person.scare ?? 0) > 0.5) raiseArms(pose);
    const model = figure.person?.model;
    if (!model) return;
    // The simple figure bobs with its own step, the model has its own
    model.position.y =
      (this.#world.groundAt(x, z) + (person.hop ?? 0) - group.position.y) / group.scale.y + pose.rise;
    figure.person?.pose(pose);
  }
}
