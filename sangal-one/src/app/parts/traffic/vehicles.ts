// SANGAL ONE · Vehicles: the fleet, getting in and out, and driving. Types, paints and buses: road-vehicles.json
import * as THREE from 'three';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { updateBusModels } from './bus-models';
import { OWN_SHAPE, shapeOf, type ShapeGroup } from '../../../world/vehicles/car-shapes';
import { updateCarModels } from './car-models';
import { drive, type DrivingWorld } from '../../../domain/traffic/driving';
import {
  besideVehicle,
  findStepOut,
  isPoseFree,
  nearestVehicle,
  type Area,
  type Surroundings,
  type Vehicle,
} from '../../../domain/traffic/fleet';
import { releaseTraffic } from '../../../domain/traffic/path';
import { createVehicleTypes, FITS, rectDistance, type VehicleType } from '../../../domain/traffic/vehicle';
import { createBusBody, type BusLookName, type BusType } from '../../../world/vehicles/bus-body';
import { createCarBody } from '../../../world/vehicles/car-body';
import { paintNumberPlates } from '../../../world/vehicles/number-plates';
import { createVanBody } from '../../../world/vehicles/van-body';
import { placeOnGround, VEHICLE_SIGHT_M } from '../../../world/vehicles/vehicle-pose';
import type { RoadVehiclesContent } from '../../../content/schemas/road-vehicles';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

const MESSAGE_MS = 2200;
/** How close a vehicle in traffic may come to somebody on foot */
const TOUCH_M = 0.25;

export const VEHICLES: Record<string, VehicleType> = {};
export const fleet: RoadVehicle[] = [];
/** Bodies of the buses by kind and part. Cars have one each, because their number plate is part of it */
export const bodies: Record<string, THREE.BufferGeometry | undefined> = {};
export let paintwork: THREE.MeshStandardMaterial;
export let CAR_PAINTS: RoadVehiclesContent['carPaints'];
export let ownCar: RoadVehicle;
let carCount: number;
/** How many vehicles of each group have a shape, so that the shapes take turns */
let shapeCount: Record<ShapeGroup, number>;
let messageBox: HTMLElement;
let messageEnd: ReturnType<typeof setTimeout> | undefined;

type CarLook = Pick<RoadVehicle, 'shape' | 'colour' | 'plateNumber'>;

export function vehicleType(key: string): VehicleType {
  const type = VEHICLES[key];
  if (!type) throw new Error(`No vehicle type ${key}`);
  return type;
}

export const busLookName = ({ kind }: Pick<VehicleType, 'kind'>): BusLookName =>
  content.roadVehicles.busLookOf[kind] ?? 'hess';

export function busBody(type: BusType, part = 0): THREE.BufferGeometry {
  const { busLooks, busColors } = content.roadVehicles;
  const name = busLookName(type);
  return createBusBody(type, { look: busLooks[name], name, colors: busColors }, part);
}

function bodyOf(type: VehicleType, look: CarLook): THREE.BufferGeometry {
  if (type.bit === FITS.bus) return (bodies[type.kind] ??= busBody(type));
  const { colour = '', plateNumber } = look;
  if (type.kind === content.roadVehicles.ownCar.type) return createCarBody(type, colour, plateNumber);
  const create = type.key === 'van' ? createVanBody : createCarBody;
  return create(type, colour, plateNumber);
}

/** Shape, colour and number plate of a car or van, the own car keeps its own */
function carLookOf(type: VehicleType): CarLook {
  if (type.bit === FITS.bus || type.pedals) return {};
  const count = carCount++;
  const { ownCar: own, carPaints, vanPaints } = content.roadVehicles;
  if (type.kind === own.type) return { shape: OWN_SHAPE, colour: own.paint, plateNumber: own.plate };
  const [group, paints] = type.key === 'van' ? (['van', vanPaints] as const) : (['car', carPaints] as const);
  return {
    shape: shapeOf(group, shapeCount[group]++),
    colour: paints[count % paints.length],
    plateNumber: count * 7 + 1,
  };
}

export function addVehicle(
  key: string,
  place: { x: number; z: number; a: number },
  ownGroup?: THREE.Group,
): RoadVehicle {
  const type = vehicleType(key);
  const group = ownGroup ?? new THREE.Group();
  const look = carLookOf(type);
  parts.renderer.S.add(group);
  group.clear();
  // A cyclist is a figure on a bike, not a body (FR-124)
  if (!type.pedals) group.add(new THREE.Mesh(bodyOf(type, look), paintwork));
  parts.people.shadow(group, type.wid * 1.7, type.hl * 2.56);
  const vehicle: RoadVehicle = { type, group, ...place, ...look, v: 0, ai: null, left: 0 };
  fleet.push(vehicle);
  if (type.bit === FITS.bus) parts.busRides.fitBus(vehicle);
  return vehicle;
}

/** Is a vehicle in the way at (x, z)? Who stands too close already may still move away from it */
export const vehicleHit = (x: number, z: number, radius: number): boolean =>
  fleet.some(
    (vehicle) =>
      vehicle !== game.ride &&
      parts.decks.sameHeight(vehicle.y) &&
      Math.abs(vehicle.x - x) < 8 &&
      Math.abs(vehicle.z - z) < 8 &&
      rectDistance(vehicle, x, z) < radius &&
      rectDistance(vehicle, x, z) < rectDistance(vehicle, game.x, game.z),
  );

const posts = (): Surroundings['posts'] => parts.trees.collisions;

const surroundings: Surroundings = {
  get area() {
    return (parts.districts.districts as { area: Area }).area;
  },
  gapAt: (x, z) => parts.traffic.gapAt(x, z),
  isSolid: (x, z) => parts.player.solid(x, z),
  get posts() {
    return posts();
  },
  isPostReachable: (me, x, z) => me !== game.ride || parts.decks.sameLevel(x, z),
  fleet,
};
export const poseFree = (me: Vehicle, x: number, z: number, angle: number): boolean =>
  isPoseFree(me, { x, z, a: angle }, surroundings);

const drivingWorld: DrivingWorld = {
  isFree: (x, z, angle) => !game.ride || poseFree(game.ride, x, z, angle),
  clearPeople: (x, z, angle) => !game.ride || parts.reactions.clearPeople(game.ride, x, z, angle),
  bump: (speed) => {
    parts.sound.sfxBump(speed);
  },
};

/** One time step at the wheel */
export function driveVehicle(dt: number, move: number, turn: number): void {
  const ride = (game.ride ??= ownCar);
  if (game.passenger) {
    game.rideAlong(dt);
    return;
  }
  const isBraking = Boolean(parts.input.key('Space'));
  drive(game, ride.type, dt, { move, turn, isBraking }, drivingWorld);
  if (dt) Object.assign(ride, { x: game.x, z: game.z, a: game.a, v: game.v });
}

/** The vehicle the player drives or could get into */
export function nearVehicle(): RoadVehicle | null {
  if (game.drive) return game.ride;
  const canReach = ({ x, y, z, type }: Vehicle) =>
    !type.pedals && parts.decks.sameHeight(y) && !parts.player.hit(x, z);
  return nearestVehicle(fleet, game, canReach) as RoadVehicle | null;
}

function leaveRide(): void {
  const { ride } = game;
  if (!ride) return;
  game.ride = null;
  if (game.passenger) {
    game.passenger = null;
    return;
  }
  ride.v = 0;
  ride.left = performance.now();
  if (ride === ownCar) Object.assign(game, { cx: ride.x, cz: ride.z, ca: ride.a });
  game.slide = game.steerNow = 0;
}

const isHit = (x: number, z: number): boolean => parts.player.hit(x, z);

const isRoomToStand = (x: number, z: number): boolean =>
  ![-0.3, 0.3].some((side) => isHit(x + side, z - 0.3) || isHit(x + side, z + 0.3)) &&
  !posts().some(([postX, postZ, radius]) => Math.hypot(postX - x, postZ - z) < radius + 0.3) &&
  !fleet.some((vehicle) => rectDistance(vehicle, x, z) < 0.3);

/** Steps onto the first free place beside the vehicle: [forwards, to the right]. False if there is none */
export function stepOut(spots: readonly (readonly [number, number])[]): boolean {
  const spot = findStepOut(game, spots, isRoomToStand);
  if (!spot) return false;
  game.x = spot.x;
  game.z = spot.z;
  return true;
}

function playDoor({ type }: RoadVehicle, isGettingIn: boolean): void {
  if (type.standing) parts.scooters.rentalScooters.lockSound(isGettingIn);
  else parts.sound.sfxDoor();
}

function park(): void {
  const ride = game.ride ?? ownCar;
  const { hl, hw, name } = ride.type;
  game.drive = false;
  leaveRide();
  // First to the left like a driver, else to the right, behind or in front
  stepOut([
    [hl * 0.3, -hw - 0.75],
    [hl * 0.3, hw + 0.75],
    [-hl * 0.5, -hw - 0.6],
    [-hl * 0.5, hw + 0.6],
    [-hl - 0.8, 0],
    [hl + 0.8, 0],
  ]);
  game.pitch = 0;
  game.v = 0;
  say(`${name} parkiert`);
  playDoor(ride, false);
}

/** Gets out of the vehicle or into the nearest one. Into a bus on its way as a passenger, with `atWheel` as driver */
export function toggleRide(atWheel = false): void {
  if (game.passenger) {
    game.askOff();
    return;
  }
  if (game.drive) {
    park();
    return;
  }
  const vehicle = nearVehicle();
  if (!vehicle) return;
  const { type, x, z, a } = vehicle;
  if (type.bit === FITS.bus && vehicle.ai && !atWheel) {
    game.boardBus(vehicle);
    return;
  }
  releaseTraffic(vehicle);
  const pitch = type.standing ? -0.2 : -0.24;
  Object.assign(game, { ride: vehicle, drive: true, x, z, a, v: 0, slide: 0, steerNow: 0, pitch });
  say(vehicle === ownCar ? 'Dein Wagen' : `${type.name} ausgeliehen`);
  playDoor(vehicle, true);
}

/** Shows a short message */
export function say(text: string): void {
  messageBox.textContent = text;
  messageBox.classList.add('on');
  clearTimeout(messageEnd);
  messageEnd = setTimeout(() => {
    messageBox.classList.remove('on');
  }, MESSAGE_MS);
}

/** The own car stands where it was left, the driven vehicle follows the player */
function keepRidesInPlace(): void {
  const { x, z, a } = game;
  if (game.drive && !game.ride) game.ride = ownCar;
  if (!game.drive) leaveRide();
  if (game.ride === ownCar) Object.assign(game, { cx: x, cz: z, ca: a });
  else if (game.ride) Object.assign(game.ride, { x, z, a });
  Object.assign(ownCar, { x: game.cx, z: game.cz, a: game.ca });
}

/** Who gets in the way of a vehicle on foot is pushed aside */
function pushPlayerAside(): void {
  for (const vehicle of fleet) {
    if (!vehicle.ai || !parts.decks.sameHeight(vehicle.y)) continue;
    if (rectDistance(vehicle, game.x, game.z) >= TOUCH_M) continue;
    const { x, z } = besideVehicle(vehicle, game);
    if (!isHit(x, z)) Object.assign(game, { x, z });
  }
}

/** One step of all vehicles */
export function lifeStep(dt: number): void {
  keepRidesInPlace();
  document.documentElement.classList.toggle('driving', !!game.ride);
  parts.traffic.trafficStep(dt);
  if (!game.drive) pushPlayerAside();
  parts.scooters.rentalScooters.update();
  for (const vehicle of fleet) parts.busRides.pullTails(vehicle);
  for (const vehicle of fleet) placeVehicle(vehicle);
  parts.busRides.foldBellows();
  updateBusModels(fleet, {
    camera: (parts.renderer.C as THREE.Camera).position,
    seconds: dt,
    isDetailed: parts.levels.DETAIL.big,
    ride: game.ride,
  });
  updateCarModels(fleet, {
    camera: (parts.renderer.C as THREE.Camera).position,
    seconds: dt,
    isDetailed: parts.levels.DETAIL.big,
    ride: game.ride,
    paintwork,
  });
  parts.cyclists.moveCyclists(fleet, dt);
}

export function placeVehicle(vehicle: RoadVehicle): void {
  const camera = (parts.renderer.C as THREE.Camera).position;
  const isRide = vehicle === game.ride;
  parts.decks.trackVehicle(vehicle);
  placeOnGround(vehicle.group, vehicle, (x, z) => parts.decks.wheelHeight({ y: vehicle.y ?? 0 }, x, z), {
    isShown: isRide || Math.hypot(vehicle.x - camera.x, vehicle.z - camera.z) < VEHICLE_SIGHT_M,
    lean: isRide ? Math.max(-0.06, Math.min(0.06, game.slide * 0.014)) : 0,
  });
}

export function setup(): void {
  const { types, carPaints, plates, ownCar: own } = content.roadVehicles;
  Object.assign(VEHICLES, createVehicleTypes(types));
  CAR_PAINTS = carPaints;
  paintwork = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.38,
    metalness: 0.08,
  });
  const { lettering: share } = parts.levels.DETAIL;
  const paintPlates = paintNumberPlates(plates);
  paintwork.map = parts.renderer.tex(
    1024 * share,
    1024 * share,
    (pen, fill) => {
      pen.scale(share, share);
      paintPlates(pen, fill);
    },
    true,
  );
  carCount = 0;
  shapeCount = { car: 0, van: 0 };
  Object.assign(game, { ride: null, slide: 0, steerNow: 0 });
  ownCar = addVehicle(own.type, { x: game.cx, z: game.cz, a: game.ca }, parts.people.car);
  messageBox = document.createElement('div');
  messageBox.id = 'say';
  document.body.append(messageBox);
}
