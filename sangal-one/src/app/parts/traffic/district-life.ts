// SANGAL ONE · Life in the districts: traffic and passers-by follow the player out of the old town, and lamps and
// parked cars stand beside the streets. Rules: domain/traffic, drawing: world/vehicles/street-furniture.ts
import { MeshStandardMaterial, type BufferGeometry, type Group } from 'three';
import type { QualityLevel } from '../../quality/levels';
import type { DistrictMap } from '../../../domain/city/district-map';
import { isLoaded, type CityTile } from '../../../domain/city/tile';
import { districtGap as gapOutside, lineGap } from '../../../domain/traffic/district-ground';
import type { NetWorld } from '../../../domain/traffic/district-net-types';
import { DistrictTraffic } from '../../../domain/traffic/district-traffic';
import { Crowd } from '../../../domain/traffic/passers-by';
import { createRoadLines } from '../../../domain/traffic/road-lines';
import { obstacleOf, prepareParkedModels, shapesOfParked, showParkedModels } from './parked-models';
import { furnishTile, type Furniture, type FurnitureWorld } from '../../../domain/traffic/street-furniture';
import { createLineCheck } from '../../../domain/transit/bus-line-cells';
import { createCarBody } from '../../../world/vehicles/car-body';
import {
  createLampGeometry,
  drawFurniture,
  type FurnitureLook,
} from '../../../world/vehicles/street-furniture';
import { addTileSigns } from '../city/signs';
import { addTileThings } from '../city/street-things';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** A tile with its lamps and parked cars */
interface FurnishedTile extends CityTile {
  /** Missing until the tile is drawn */
  group?: Group;
  life?: { group: Group; lamps: Furniture['lamps']; cars: Furniture['cars'] };
}

const NET_RADIUS = 250;
/** This close to the edge of the old town its lanes are joined with those outside */
const RIM = 14;
/** Outside these edges (west, east, north, south) the player counts as having left the old town */
const LEAVING = [-285, 165, -355, 194] as const;
/** So far out that the net of the old town is not needed */
const FAR = [-515, 395, -585, 424] as const;
/** A move further than this in one step is a jump */
const JUMP = 45;
/** So many seconds after a jump things may appear in the picture */
const ARRIVAL_S = 12;
const LIGHTS_EVERY_MS = 70;
const LAMP_RADIUS = 0.14;
const NO_DECK = -1e9;

type Edges = readonly [west: number, east: number, north: number, south: number];
const isOutside = ([west, east, north, south]: Edges, x: number, z: number): boolean =>
  x < west || x > east || z < north || z > south;

const districts = (): DistrictMap<FurnishedTile> => parts.districts.districts;
const detail = (): QualityLevel => parts.levels.DETAIL;
const inCore = (x: number, z: number): boolean => parts.districts.inCore(x, z);

function tileOf(key: string): FurnishedTile | undefined {
  const tile = districts().tiles.get(key);
  return isLoaded<FurnishedTile>(tile) ? tile : undefined;
}
const keysAround = (x: number, z: number, reach: number): string[] =>
  parts.districts.tilesAround(x, z, reach);

const tiles = { tileAt: tileOf, keyAt: (x: number, z: number) => parts.districts.tileKey(x, z) };
/** Free space around a place outside the old town in metres */
export const districtGap = (x: number, z: number): number => gapOutside(tiles, x, z);

const roadWidth = (kind: string): number =>
  parts.districtBuild.ROAD_STYLE[kind.replace('_link', '')]?.[0] ?? 3;
const hasSidewalk = (kind: string): boolean => parts.districtBuild.SIDEWALK.has(kind);
function isCarRoad(kind: string): boolean {
  const { limits, fastRoads } = content.roadTraffic.districts;
  return kind in limits || fastRoads.includes(kind);
}
const linesOf = createRoadLines(roadWidth);

/** Kerb room beside a road outside the old town, in metres */
const KERB_M = 0.3;

/** Are the ways around a place loaded? The old town is always there. */
export const isAreaLoaded = (x: number, z: number, reach: number): boolean =>
  inCore(x, z) || keysAround(x, z, reach).every((key) => tileOf(key));

/** On a road with cars outside the old town */
export const isOnRoad = (x: number, z: number): boolean =>
  keysAround(x, z, 1).some((key) => {
    const tile = tileOf(key);
    return (
      !!tile && linesOf(tile).some((road) => isCarRoad(road[5]) && lineGap(road, x, z) < road[4] + KERB_M)
    );
  });

let traffic: DistrictTraffic;
let crowd: Crowd;
let showStreetLights: () => void;
/** Seconds left after a jump */
let arrived = 0;
let last: { x: number; z: number };

/** The street net around the player outside the old town, for the tests */
export const lifeNet = (): DistrictTraffic['net'] => traffic.net;

/** One step of everything outside the old town */
export function districtLife(dt: number): void {
  const { x, z } = game;
  if (Math.hypot(x - last.x, z - last.z) > JUMP) arrived = ARRIVAL_S;
  last = { x, z };
  if (!dt) return;
  showStreetLights();
  if (traffic.step(arrived)) arrived = 0;
  const walkers = parts.people.people.filter((person) => !person.isPlaced);
  crowd.step(walkers, isOutside(LEAVING, x, z), arrived);
  arrived = Math.max(0, arrived - dt);
}

function createNetWorld(coreSegs: NetWorld['coreSegs']): NetWorld {
  const { vehicleType } = parts.vehicles;
  const [west, east, north, south] = content.roadTraffic.oldTown.edge;
  const rim = [west + RIM, east - RIM, north + RIM, south - RIM] as const;
  return {
    rules: content.roadTraffic.districts,
    radius: NET_RADIUS,
    types: [vehicleType('klein'), vehicleType('van'), vehicleType('bus')],
    gapAt: parts.traffic.gapAt,
    lineGap,
    tilesAround: keysAround,
    tileAt: tileOf,
    isInOldTownNet: ([x, z]) => x > west && x < east && z > north && z < south,
    isAtOldTownRim: (x, z) => isOutside(rim, x, z),
    coreSegs,
    onBusLine: createLineCheck(() => parts.busRides.busLines),
    deckHeight: (x, z) => (parts.decks.deckTop(x, z) ?? NO_DECK) - game.ground(x, z),
    roadWidth,
  };
}

function createTraffic(): DistrictTraffic {
  const coreSegs = [...parts.traffic.segs];
  return new DistrictTraffic({
    net: createNetWorld(coreSegs),
    traffic: parts.traffic.world,
    coreSegs,
    coreRing: [...parts.traffic.RING],
    isLeaving: () => isOutside(LEAVING, game.x, game.z),
    isFar: () => isOutside(FAR, game.x, game.z),
    areTilesLoaded: (x, z, reach) => keysAround(x, z, reach).every((key) => tileOf(key)),
    budget: detail().build,
    now: () => performance.now(),
  });
}

function createCrowd(): Crowd {
  const paths = new Set(content.roadTraffic.districts.paths);
  return new Crowd({
    player: game,
    random: () => Math.random(),
    time: () => parts.loop.cityTime,
    isSeen: parts.traffic.seen,
    isInOldTown: inCore,
    gapAt: districtGap,
    tilesNear: (reach) => keysAround(game.x, game.z, reach).flatMap((key) => tileOf(key) ?? []),
    linesOf,
    hasSidewalk,
    isPath: (kind) => paths.has(kind),
    isStreet: parts.people.isOnCarriageway,
    crowd: detail().crowd,
  });
}

function createLook(): FurnitureLook {
  const type = parts.vehicles.vehicleType(content.roadTraffic.parkedCar);
  let body: BufferGeometry | undefined;
  return {
    lamp: createLampGeometry(parts.shapes.slat),
    lampMaterial: new MeshStandardMaterial({ vertexColors: true }),
    car: () => (body ??= createCarBody(type, 0xf2f2f2)),
    carMaterial: parts.vehicles.paintwork,
    carType: type,
    paints: parts.vehicles.CAR_PAINTS,
  };
}

const createFurnishing = (): FurnitureWorld => ({
  half: districts().tile / 2,
  roadWidth,
  hasSidewalk,
  isCarRoad,
  isDrivable: (kind) => kind in content.roadTraffic.districts.limits,
  isInOldTown: inCore,
  isOnRails: (x, z) => parts.railway.onRails(x, z),
  gapAt: districtGap,
  linesOf,
  cars: detail().cars,
  paints: parts.vehicles.CAR_PAINTS.length,
});

/** Draws the lamps and parked cars of a tile and puts them in the way */
function furnish(tile: FurnishedTile, parent: Group, world: FurnitureWorld, look: FurnitureLook): void {
  const random = parts.facades.dice(tile.i * 613 + tile.j * 71 + 9000);
  const { lamps, cars } = furnishTile(tile, world, random);
  const group = drawFurniture({ lamps, cars }, look, (x, z) => parts.districts.tileHeight(tile, x, z));
  for (const [x, z] of lamps) tile.trunks.push([x, z, LAMP_RADIUS]);
  const shapes = shapesOfParked(tile.i * 5 + tile.j, cars, districtGap);
  cars.forEach((car, i) => tile.trunks.push(...obstacleOf(car, shapes[i])));
  prepareParkedModels(group, shapes);
  tile.life = { group, lamps, cars };
  addTileSigns(tile, group);
  addTileThings(tile, group);
  parent.add(group);
  // The obstacles are collected again, now with these
  districts().near = '';
  parts.renderer.R.shadowMap.needsUpdate = true;
}

/** Shows the lamps and cars of the tiles nearby; the nearest tile without them gets its own, one at a time */
function createStreetLights(): () => void {
  const look = createLook();
  const world = createFurnishing();
  const [furnishReach, showReach] = detail().lights;
  let next = 0;
  return () => {
    const now = performance.now();
    if (now < next) return;
    next = now + LIGHTS_EVERY_MS;
    let least = furnishReach;
    let nearest: [FurnishedTile, Group] | null = null;
    for (const key of districts().tiles.keys()) {
      const tile = tileOf(key);
      if (!tile?.group) continue;
      const distance = parts.districts.tileDistance(tile, game.x, game.z);
      if (tile.life) {
        tile.life.group.visible = distance < showReach;
        showParkedModels(tile.life.group, distance);
      } else if (distance < least) {
        least = distance;
        nearest = [tile, tile.group];
      }
    }
    if (nearest) furnish(...nearest, world, look);
  };
}

export function setup(): void {
  traffic = createTraffic();
  crowd = createCrowd();
  showStreetLights = createStreetLights();
  arrived = 0;
  last = { x: game.x, z: game.z };
}
