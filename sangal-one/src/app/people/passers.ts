import type { Group, Scene } from 'three';
import { bathingLook, passerLook, passerWalk } from '../../domain/people/passer-look';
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

interface SpawnPath {
  x: number;
  z: number;
  u: number;
  v: number;
  /** In bathing clothes */
  bathes?: boolean;
  /** Lies or swims, so there is no round shadow at the feet */
  isLow?: boolean;
}

/** Puts one passer-by into the scene and the list; the number in the list decides the look. */
export function spawnPasser(
  shapes: PasserShapes,
  scene: Scene,
  people: CityPasser[],
  path: SpawnPath,
  random: Random,
): CityPasser {
  const dressed = passerLook(people.length, random);
  const look = path.bathes ? bathingLook(dressed, people.length) : dressed;
  const { group, limbs } = createPasser(shapes, look);
  // Near the player this person may get a body with a skeleton, see near-figures.ts
  group.userData.look = { ...look, number: people.length };
  // Who lies or swims is tilted first and then turned
  if (path.isLow) group.rotation.order = 'YXZ';
  scene.add(group);
  if (!path.isLow) addBlobShadow(shapes, group, 1.27, 1.12);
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
