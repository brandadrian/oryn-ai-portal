// SANGAL ONE · The passers-by and the player's figure. Figures: src/world/people, walking groups: src/app/people
import {
  Frustum,
  Group,
  Matrix4,
  Sphere,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Scene,
  type Vector3,
} from 'three';
import { createPaintedStreet } from '../../../domain/people/painted-street';
import { parts } from '../parts';
import { gameModels } from '../core/game-models';
import { NearFigures } from '../../people/near-figures';
import { BeerGardens } from '../../people/beer-gardens';
import { PlaceCrowds } from '../../people/place-crowds';
import { carriageways, createStreetFinder } from '../../../domain/people/street-rule';
import { spawnGroups, spawnPasser, spawnStanding, spawnStill, type CityPasser } from '../../people/passers';
import type { Hero } from '../../people/player-wardrobe';
import { addBlobShadow } from '../../../world/people/passer';
import { createPasserShapes, paintSoftShadow, type PasserShapes } from '../../../world/people/passer-shapes';
import { NearBatch } from '../../../world/people/near-batch';
import { CrowdBatch } from '../../../world/people/crowd-batch';
import { colorNumber } from '../../../world/building-kit/wall-frame';
import { seatsOf } from '../../../domain/people/beer-garden';
import { GardenFurniture } from '../../../world/city/furniture/beer-garden';
import { content, data } from '../core/loaded-data';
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

/** After the camera has moved. `now` is the time of the city in milliseconds, `elapsed` since the last picture in seconds. */
export function dressNearPeople(now: number, elapsed: number): void {
  // Models are loaded after the start, never during it
  lookThroughCamera();
  if (!parts.start.starting) nearFigures?.update(now / 1000, elapsed);
}

function createNearFigures(scene: Scene): NearFigures | null {
  const settings = content.models.people;
  const most = parts.levels.DETAIL.nearPeople;
  if (!settings || !most) return null;
  const { looks } = settings;
  const grey = new Set(content.models.looks.filter(({ isGrey }) => isGrey).map(({ id }) => id));
  return new NearFigures(people, { most, looks, grey }, new NearBatch(scene, most), {
    player: () => game,
    groundAt: (x, z) => parts.decks.walkerHeight(x, z),
    createModel: (look) => gameModels().create(look),
    isSeen,
  });
}
/** More than half a person, because the camera still moves a little before the picture is drawn */
const BODY_RADIUS_M = 3;
const body = new Sphere();
const view = new Frustum();
const viewMatrix = new Matrix4();

const isSeen = (place: Vector3): boolean => view.intersectsSphere(body.set(place, BODY_RADIUS_M));

function lookThroughCamera(): void {
  const { C: camera } = parts.renderer;
  view.setFromProjectionMatrix(
    viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
}

/** Room a person needs to a house, a tree or a stand, in metres */
const ROOM_M = 0.8;
let places: PlaceCrowds;
let gardens: BeerGardens;

export function fillPlaces(): void {
  if (parts.start.starting) return;
  places.update();
  gardens.update();
}

let isOnKnownStreet: ((x: number, z: number) => boolean) | null = null;
let isPaintedStreet: ((x: number, z: number) => boolean) | null = null;

/** Where cars, buses or trains drive, up to the kerb. People only cross it. */
export function isOnCarriageway(x: number, z: number): boolean {
  isOnKnownStreet ??= createStreetFinder(
    carriageways(data, content.roadTraffic.oldTown, content.buses.lines),
  );
  isPaintedStreet ??= createPaintedStreet(content.blumenbergplatz);
  return (
    isOnKnownStreet(x, z) ||
    isPaintedStreet(x, z) ||
    parts.districtLife.isOnRoad(x, z) ||
    parts.railway.onRails(x, z)
  );
}

const isFree = (x: number, z: number): boolean =>
  parts.traffic.gapAt(x, z) >= ROOM_M && !isOnCarriageway(x, z);

function createPlaces(scene: Parameters<typeof spawnGroups>[1]): PlaceCrowds {
  const { places: list, passerGroups } = content.people;
  const waiting = parts.station.peopleOnPlatforms();
  const settings = { places: list, waiting, passerGroups, level: parts.levels.DETAIL.name.toLowerCase() };
  return new PlaceCrowds(scene, shapes, people, settings, {
    player: () => game,
    isKnown: ({ x, z, radius }) => parts.districtLife.isAreaLoaded(x, z, radius),
    groundAround: () => ({ isFree, isBuilt: (x, z) => parts.traffic.gapAt(x, z) <= 0 }),
    groundAt: (x, z) => parts.decks.walkerHeight(x, z),
  });
}

/** More drinks than guests are never shown */
const MOST_AT_A_TABLE = 4;

function createGardens(scene: Parameters<typeof spawnGroups>[1]): BeerGardens {
  const { beerGardens } = content;
  const tables = beerGardens.gardens.reduce((sum, garden) => sum + garden.tables.length, 0);
  const furniture = new GardenFurniture(parts.shapes.shapes, parts.street.umbrella, {
    seats: seatsOf({ x: 0, z: 0, angle: 0 }),
    color: colorNumber(beerGardens.umbrella),
    most: { tables, drinks: tables * MOST_AT_A_TABLE },
  });
  const level = parts.levels.DETAIL.name.toLowerCase();
  const world = {
    player: () => game,
    groundAt: (x: number, z: number) => game.ground(x, z),
    servedTables: () => parts.placeTools.servedTables,
    furniture,
  };
  return new BeerGardens(scene, { ...beerGardens, level }, world, (guest, random) =>
    spawnStill(shapes, scene, people, guest, random),
  );
}

export function batchCrowd(): void {
  crowd.batch(people, hero, isSeen);
}

export function setup(): void {
  const scene = parts.renderer.S;
  const { rand: random, tex, picture } = parts.renderer;
  car = new Group();
  scene.add(car);
  shapes = createPasserShapes(tex(64, 64, paintSoftShadow), picture('faces'));
  ({ body: bodyGeo, blob, portrait: portraitMat, faces, shirt: shirtGeo, trousers, sleeves } = shapes);
  crowd = new CrowdBatch(scene, [portraitMat], blob);
  nearFigures = createNearFigures(scene);
  places = createPlaces(scene);
  gardens = createGardens(scene);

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
