import type { Group, Scene } from 'three';
import { passerLook, passerWalk } from '../../domain/people/passer-look';
import type { StandingSpot } from '../../domain/people/standing-groups';
import type { Random } from '../../shared/random';
import { addBlobShadow, createPasser } from '../../world/people/passer';
import type { PasserShapes } from '../../world/people/passer-shapes';
import type { Passer } from './pedestrians';
import type { Hero } from './player-wardrobe';

/** Somebody in the list of the city: a passer-by or the stand-in of a figure. */
export interface CityPasser extends Passer {
  group: Group;
  limbs: Hero['limbs'];
}

export interface SpawnPlace {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  count: number;
}

/** Puts one passer-by into the scene and the list; the number in the list decides the look. */
export function spawnPasser(
  shapes: PasserShapes,
  scene: Scene,
  people: CityPasser[],
  path: { x: number; z: number; u: number; v: number },
  random: Random,
): CityPasser {
  const look = passerLook(people.length, random);
  const { group, limbs } = createPasser(shapes, look);
  // Near the player this person may get a body with a skeleton, see near-figures.ts
  group.userData.look = { style: look.style, number: people.length };
  scene.add(group);
  addBlobShadow(shapes, group, 1.27, 1.12);
  const walk = passerWalk(random);
  group.scale.setScalar(walk.scale);
  const passer = {
    group,
    limbs,
    X: path.x,
    Z: path.z,
    U: path.u,
    V: path.v,
    offset: walk.offset,
    speed: walk.speed,
    L: Math.hypot(path.x - path.u, path.z - path.v),
  } as unknown as CityPasser;
  people.push(passer);
  return passer;
}

/** Standing people need a path to have a direction of view */
const NO_STEP_M = 0.001;

/** Somebody who stays at one spot of a busy place, hidden until the first look at the distance. */
export function spawnStill(
  shapes: PasserShapes,
  scene: Scene,
  people: CityPasser[],
  { x, z, angle }: { x: number; z: number; angle: number },
  random: Random,
): CityPasser {
  const path = { x, z, u: x + Math.sin(angle) * NO_STEP_M, v: z + Math.cos(angle) * NO_STEP_M };
  const person = spawnPasser(shapes, scene, people, path, random);
  person.group.visible = false;
  return Object.assign(person, { offset: 0, speed: 0, isPlaced: true });
}

/** Puts people into the scene who stand in one place, such as visitors before a hall. */
export function spawnStanding(
  shapes: PasserShapes,
  scene: Scene,
  people: CityPasser[],
  spots: readonly StandingSpot[],
  random: Random,
): void {
  for (const { x, z, heading } of spots) {
    // A path of one metre in the direction of view, for those who run away or step aside
    const path = { x, z, u: x + Math.sin(heading), v: z + Math.cos(heading) };
    spawnPasser(shapes, scene, people, path, random).heading = heading;
  }
}

/**
 * The passers-by of the city: groups that walk between two points, each person a little beside the
 * others. Draws two random numbers for the offset, then those of the look and the walk.
 */
export function spawnGroups(
  shapes: PasserShapes,
  scene: Scene,
  people: CityPasser[],
  groups: readonly SpawnPlace[],
  random: Random,
): void {
  for (const place of groups) {
    for (let i = 0; i < place.count; i++) {
      const dx = random() * 3.8 - 1.9;
      const dz = random() * 3.8 - 1.9;
      const path = { x: place.fromX + dx, z: place.fromZ + dz, u: place.toX + dx, v: place.toZ + dz };
      spawnPasser(shapes, scene, people, path, random);
    }
  }
}
