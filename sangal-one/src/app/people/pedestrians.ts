import { placeBather, postureOf, staysPut } from '../../domain/people/bathing';
import type { Bystander } from '../../domain/people/bystander';
import { bathingPose } from '../../domain/people/gait';
import type { Escape } from '../../domain/people/run-away';
import {
  pathPosition,
  turnAround,
  type BathingPosture,
  type PathPosition,
  type PathWalker,
} from '../../domain/people/walk-path';
import { holdUp, sitLimbs, swingLimbs, takePose, type PasserLimbs } from '../../world/people/passer-pose';

const SHOW_DISTANCE = 55;
const DETAIL_DISTANCE = 16;
const PERSONAL_SPACE = 1.1;
const CAMERA_CLEARANCE = 0.9;
const MAX_STEP_SECONDS = 0.1;
/** A sitting person is this much lower than a standing one, in metres */
const SIT_DROP = 0.42;

/** A passer-by as the walker sees it. */
export interface Passer extends PathWalker, Bystander {
  group: {
    visible: boolean;
    children: { userData: { detail?: boolean }; visible: boolean }[];
    position: { set: (x: number, y: number, z: number) => void };
    rotation: { set: (x: number, y: number, z: number) => void };
    userData?: { look?: { number: number } };
  };
  limbs: PasserLimbs[];
  /** Runs away after a punch */
  out?: Escape | null;
  stride?: number;
  /** Set for someone who stands at (X, Z) instead of walking, looking this way */
  heading?: number;
}

export interface PedestrianWorld {
  player: () => { x: number; z: number; isDriving: boolean };
  camera: () => { x: number; z: number };
  groundAt: (x: number, z: number) => number;
  /** Houses and trees are in the way. */
  isBuiltOver: (x: number, z: number) => boolean;
  /** Makes room for vehicles: sets the detour of the person. `walking` is the direction of walking. */
  evade: (person: Passer, at: Spot, walking: Spot, seconds: number) => void;
  stagger: (person: Passer) => void;
}

interface Spot {
  x: number;
  z: number;
}

function poseLimbs(person: Passer, step: number, scared: number): void {
  if (person.sits) sitLimbs(person.limbs);
  else {
    // Who stands in a group or waits only moves a little
    const isStanding = person.waits === true || (person.heading !== undefined && !person.out);
    swingLimbs(person.limbs, step, isStanding ? 0.12 : 1, scared > 0.5);
  }
  if (person.holdsGlass) holdUp(person.limbs);
}

/** Lets all passers-by walk their paths, make room for the player and step aside for vehicles. */
export class PedestrianWalker {
  #people: readonly Passer[];
  #world: PedestrianWorld;

  constructor(people: readonly Passer[], world: PedestrianWorld) {
    this.#people = people;
    this.#world = world;
  }

  /** `milliseconds` is the game clock, `elapsed` the time since the last call in seconds. */
  walk(milliseconds: number, elapsed: number): void {
    const seconds = Math.min(MAX_STEP_SECONDS, Math.max(0, elapsed));
    for (const person of this.#people) this.#walkOne(person, milliseconds, seconds);
  }

  #walkOne(person: Passer, now: number, seconds: number): void {
    const isStanding = person.heading !== undefined;
    if (!isStanding) turnAround(person, now);
    const path = isStanding ? { x: person.X, z: person.Z, step: 0, phase: 0 } : pathPosition(person, now);
    const spot = this.#spotAround(person, path, seconds);
    const distance = spot.near;
    person.group.visible = this.#isShown(person, spot, distance);
    if (!person.group.visible) return;
    for (const child of person.group.children) {
      if (child.userData.detail) child.visible = distance < DETAIL_DISTANCE;
    }
    const posture = postureOf(person);
    if (posture) this.#poseBather(person, posture, path, spot, now / 1000);
    else this.#pose(person, path, spot);
  }

  /** Where the person is: on the path, beside it for vehicles, and never closer to the player than a step. */
  #spotAround(person: Passer, path: PathPosition, seconds: number): Spot & { near: number } {
    const me = this.#world.player();
    let { x, z } = path;
    let near = Math.hypot(x - me.x, z - me.z);
    if (near < SHOW_DISTANCE && person.speed) {
      const back = path.phase > 1 ? -1 : 1;
      const walking = {
        x: (back * (person.U - person.X)) / person.L,
        z: (back * (person.V - person.Z)) / person.L,
      };
      this.#world.evade(person, path, walking, seconds);
      x += person.ox ?? 0;
      z += person.oz ?? 0;
      near = Math.hypot(x - me.x, z - me.z);
    }
    if (!me.isDriving && !staysPut(person) && near < PERSONAL_SPACE) {
      x = me.x + ((x - me.x) * PERSONAL_SPACE) / (near || 0.01);
      z = me.z + ((z - me.z) * PERSONAL_SPACE) / (near || 0.01);
      near = PERSONAL_SPACE;
    }
    return { x, z, near };
  }

  #pose(person: Passer, path: PathPosition, spot: Spot): void {
    const scared = person.scare ?? 0;
    const { group } = person;
    group.position.set(
      spot.x,
      this.#world.groundAt(spot.x, spot.z) +
        0.026 * Math.abs(Math.cos(path.step)) +
        (person.hop ?? 0) -
        (person.sits ? SIT_DROP : 0),
      spot.z,
    );
    const along =
      person.heading ?? Math.atan2(person.U - person.X, person.V - person.Z) + (path.phase > 1 ? Math.PI : 0);
    group.rotation.set(0, scared > 0.2 ? (person.face ?? 0) : along, 0);
    let { step } = path;
    if (person.out) {
      this.#world.stagger(person);
      step = person.stride ?? 0;
    }
    poseLimbs(person, step, scared);
  }

  /** Lies on a towel or is in the water. The tilt comes before the direction, see `rotation.order` */
  #poseBather(
    person: Passer,
    posture: BathingPosture,
    path: PathPosition,
    spot: Spot,
    seconds: number,
  ): void {
    const heading = Math.atan2(person.U - person.X, person.V - person.Z) + (path.phase > 1 ? Math.PI : 0);
    const ground = person.waterLevel ?? this.#world.groundAt(spot.x, spot.z);
    const { x, y, z, tilt, turn } = placeBather(posture, spot, heading, ground, person.slope);
    person.group.position.set(x, y, z);
    person.group.rotation.set(tilt, turn, 0);
    takePose(person.limbs, bathingPose(posture, seconds, person.group.userData?.look?.number ?? 0));
  }

  #isShown(person: Passer, spot: Spot, distance: number): boolean {
    const camera = this.#world.camera();
    return (
      distance < (person.showDistance ?? SHOW_DISTANCE) &&
      !person.inside &&
      !this.#world.isBuiltOver(spot.x, spot.z) &&
      Math.hypot(spot.x - camera.x, spot.z - camera.z) > CAMERA_CLEARANCE
    );
  }
}
