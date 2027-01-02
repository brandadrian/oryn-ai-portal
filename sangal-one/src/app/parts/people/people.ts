// SANGAL ONE · The passers-by and the player's figure. Figures: src/world/people, walking groups: src/app/people
import { Group, type BufferGeometry, type Material, type Object3D } from 'three';
import { parts } from '../parts';
import { gameModels } from '../core/game-models';
import { NearFigures } from '../../people/near-figures';
import { spawnGroups, spawnPasser, spawnStanding, type CityPasser } from '../../people/passers';
import type { Hero } from '../../people/player-wardrobe';
import { addBlobShadow } from '../../../world/people/passer';
import { createPasserShapes, paintSoftShadow, type PasserShapes } from '../../../world/people/passer-shapes';
import { CrowdBatch } from '../../../world/people/crowd-batch';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { standingSpots } from '../../../domain/people/standing-groups';
import { createRandom } from '../../../shared/random';

/** Place of the player's own car, the traffic puts the car into it */
export let car: Group;
export let bodyGeo: BufferGeometry;
export let blob: Material;
export let portraitMat: Material;
export let faces: BufferGeometry[];
export let shirtGeo: BufferGeometry;
export let trousers: BufferGeometry;
export let sleeves: BufferGeometry;
export let hero: Hero;
export const people: CityPasser[] = [];
/** Own sequence, so that the visitors do not change the look of the rest of the city */
const VISITOR_SEED = 115;
let shapes: PasserShapes;
let crowd: CrowdBatch;
let nearFigures: NearFigures | null = null;

export function shadow(parent: Object3D, width: number, depth: number): void {
  addBlobShadow(shapes, parent, width, depth);
}

/** `now` is the time of the city in milliseconds, `elapsed` since the last picture in seconds. */
export function dressNearPeople(now: number, elapsed: number): void {
  // Models are loaded after the start, never during it
  if (!parts.start.starting) nearFigures?.update(now / 1000, elapsed);
}

function createNearFigures(): NearFigures | null {
  const settings = content.models.people;
  if (!settings) return null;
  const { looks, square } = settings;
  const most = parts.levels.DETAIL.nearPeople;
  return new NearFigures(people, { most, square, looks }, blob, {
    player: () => game,
    groundAt: (x, z) => game.ground(x, z),
    createModel: (look) => gameModels().create(look),
  });
}

export function batchCrowd(): void {
  crowd.batch(people, hero);
}

export function setup(): void {
  const scene = parts.renderer.S;
  const { rand: random, tex, picture } = parts.renderer;
  car = new Group();
  scene.add(car);
  shapes = createPasserShapes(tex(64, 64, paintSoftShadow), picture('faces'));
  ({ body: bodyGeo, blob, portrait: portraitMat, faces, shirt: shirtGeo, trousers, sleeves } = shapes);
  crowd = new CrowdBatch(scene, [blob, portraitMat]);
  nearFigures = createNearFigures();

  const { passerGroups, slowPasser } = content.people;
  spawnGroups(shapes, scene, people, passerGroups, random);
  const { fromX, fromZ, toX, toZ } = slowPasser;
  const slow = spawnPasser(shapes, scene, people, { x: fromX, z: fromZ, u: toX, v: toZ }, random);
  Object.assign(slow, { offset: 0, speed: 0.32 });
  // The player is built like the others, but does not walk along with them
  hero = spawnPasser(shapes, scene, people, { x: 0, z: 0, u: 0, v: 1 }, random);
  people.pop();
  hero.group.scale.setScalar(1);
  const visitors = standingSpots(content.grabenhalle.visitors);
  spawnStanding(shapes, scene, people, visitors, createRandom(VISITOR_SEED));
}
