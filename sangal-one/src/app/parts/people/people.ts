// SANGAL ONE · The passers-by and the player's figure. Figures: src/world/people, walking groups: src/app/people
import { Group, type BufferGeometry, type Material, type Object3D } from 'three';
import { parts } from '../parts';
import { gameModels } from '../core/game-models';
import { NearFigures } from '../../people/near-figures';
import { BeerGardens } from '../../people/beer-gardens';
import { PlaceCrowds, type Place } from '../../people/place-crowds';
import { carriageways, isOnStreet, type Carriageway } from '../../../domain/people/street-rule';
import { spawnGroups, spawnPasser, spawnStanding, spawnStill, type CityPasser } from '../../people/passers';
import type { Hero } from '../../people/player-wardrobe';
import { addBlobShadow } from '../../../world/people/passer';
import { createPasserShapes, paintSoftShadow, type PasserShapes } from '../../../world/people/passer-shapes';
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

/** `now` is the time of the city in milliseconds, `elapsed` since the last picture in seconds. */
export function dressNearPeople(now: number, elapsed: number): void {
  // Models are loaded after the start, never during it
  if (!parts.start.starting) nearFigures?.update(now / 1000, elapsed);
}

function createNearFigures(): NearFigures | null {
  const settings = content.models.people;
  if (!settings) return null;
  const { looks } = settings;
  const most = parts.levels.DETAIL.nearPeople;
  return new NearFigures(people, { most, looks }, blob, {
    player: () => game,
    groundAt: (x, z) => parts.decks.walkerHeight(x, z),
    createModel: (look) => gameModels().create(look),
  });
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

function freeAround(streets: readonly Carriageway[], { x, z, radius }: Place) {
  const reach = radius + LONGEST_STREET_PIECE_M;
  const near = streets.filter(({ from }) => Math.hypot(from[0] - x, from[1] - z) < reach);
  return (atX: number, atZ: number) =>
    parts.traffic.gapAt(atX, atZ) >= ROOM_M &&
    !isOnStreet([atX, atZ], near) &&
    !parts.districtLife.isOnRoad(atX, atZ) &&
    !parts.railway.onRails(atX, atZ);
}
/** No piece of a street is longer than this, in metres */
const LONGEST_STREET_PIECE_M = 400;

function createPlaces(scene: Parameters<typeof spawnGroups>[1]): PlaceCrowds {
  let streets: Carriageway[] | null = null;
  const { places: list, passerGroups } = content.people;
  const waiting = parts.station.peopleOnPlatforms();
  const settings = { places: list, waiting, passerGroups, level: parts.levels.DETAIL.name.toLowerCase() };
  return new PlaceCrowds(scene, shapes, people, settings, {
    player: () => game,
    isKnown: ({ x, z, radius }) => parts.districtLife.isAreaLoaded(x, z, radius),
    isFreeAround: (place) => {
      streets ??= carriageways(data, content.roadTraffic.oldTown, content.buses.lines);
      return freeAround(streets, place);
    },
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
  crowd.batch(people, hero);
}

export function setup(): void {
  const scene = parts.renderer.S;
  const { rand: random, tex, picture } = parts.renderer;
  car = new Group();
  scene.add(car);
  shapes = createPasserShapes(tex(64, 64, paintSoftShadow), picture('faces'));
  ({ body: bodyGeo, blob, portrait: portraitMat, faces, shirt: shirtGeo, trousers, sleeves } = shapes);
  crowd = new CrowdBatch(scene, [portraitMat], blob);
  nearFigures = createNearFigures();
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
