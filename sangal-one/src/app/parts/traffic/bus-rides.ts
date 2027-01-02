// SANGAL ONE · Buses: connects lines, stops, joints and riding with the game. Rules: domain/transit and app/transit
import type { Group, Object3D, PerspectiveCamera } from 'three';
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { BusLines } from '../../transit/bus-lines';
import { BusRide } from '../../transit/bus-ride';
import { BusStops } from '../../transit/bus-stops';
import { BusTurner } from '../../transit/bus-turnback';
import type { LineState, RideLine } from '../../transit/bus-types';
import { releaseTraffic } from '../../../domain/traffic/path';
import { pointOnPath, type Segment } from '../../../domain/traffic/segment';
import { AHEAD } from '../../../domain/traffic/traffic-world';
import { rectDistance } from '../../../domain/traffic/vehicle';
import { pullTails as pullTailParts } from '../../../domain/transit/bus-riding';
import { createBusLines } from '../../../domain/transit/bus-route';
import { BusLineBox } from '../../../ui/transit/bus-line-box';
import { PLATE_COUNT } from '../../../world/vehicles/bodywork';
import { BusFitter } from '../../../world/vehicles/bus-fit';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';
import { createSignTexture } from './vehicle-signs';

export let busLines: RideLine[];
let fitter: BusFitter;
let route: BusLines;
let stops: BusStops;

const said = (text: string, line: LineState): string =>
  text.replace('{ref}', line.ref).replace('{destination}', line.dest);

/** Gives a bus its signs and the parts behind the joints */
export function fitBus(bus: RoadVehicle): void {
  bus.line = null;
  fitter.fit(bus);
}
/** Every part behind a joint is pulled at it, its axle follows */
export function pullTails({ x, z, a, v, type, tails }: RoadVehicle): void {
  if (tails) pullTailParts({ x, z, a, v, halfLength: type.hl }, tails);
}
export function foldBellows(): void {
  fitter.foldBellows(parts.vehicles.fleet);
}
/** Puts a bus on a line that runs here. With `any` it may also drive without one */
export const boardLine = (
  bus: RoadVehicle,
  place: { x: number; z: number; heading: number },
  any: boolean,
): boolean => route.board(bus, place, any);
export const followLine = (bus: RoadVehicle, exits: readonly Segment[]): Segment | null =>
  route.follow(bus, exits);
/** Puts a bus on a line at a distance from its start */
export function setLine(bus: RoadVehicle, line: RideLine, at: number): void {
  route.setLine(bus, line, at);
}
export function busStops(bus: RoadVehicle, limit: (room: number) => void, dt: number): void {
  stops.update(bus, limit, dt);
}

const say = (text: string): void => {
  parts.vehicles.say(text);
};
const chime = (): void => {
  parts.sound.sfxBusDoor();
};

const createFitter = (): BusFitter =>
  new BusFitter({
    scene: parts.renderer.S,
    bodyCache: parts.vehicles.bodies,
    buildBody: (type, part) => parts.vehicles.busBody(type, part),
    paintwork: () => parts.vehicles.paintwork,
    plates: () => parts.vehicles.paintwork.map?.image as HTMLCanvasElement,
    plateCount: PLATE_COUNT,
    isHess: (type) => parts.vehicles.busLookName(type) === 'hess',
    signTexture: createSignTexture,
    shadow: (parent, width, depth) => {
      parts.people.shadow(parent, width, depth);
    },
    addToFleet: (tail) => parts.vehicles.fleet.push(tail as RoadVehicle),
  });

const createStops = (): BusStops =>
  new BusStops(
    {
      player: game,
      lookAhead: AHEAD,
      pointOnPath,
      rectDistance: (bus, x, z) => rectDistance(bus, x, z),
      say,
      chime,
      random: () => Math.random(),
    },
    route,
    content.buses.texts,
    said,
  );

const createTurner = (box: BusLineBox): BusTurner =>
  new BusTurner(
    {
      roads: parts.traffic.segs,
      fleet: parts.vehicles.fleet,
      releaseTraffic: (bus) => {
        releaseTraffic(bus as RoadVehicle);
      },
      pointOnPath,
      extendPath: (bus) => {
        parts.traffic.extendPath(bus as RoadVehicle);
      },
      say,
      flashTurn: () => {
        box.flashTurn();
      },
    },
    route,
    content.buses.texts,
    said,
  );

/** The view from the front window leans with the bus */
function placeCamera(
  { group }: RoadVehicle,
  [x, y, z]: readonly [number, number, number],
  pitch: number,
  yaw: number,
): void {
  const camera = parts.renderer.C;
  camera.position.set(x, y, z);
  group.updateMatrixWorld();
  group.localToWorld(camera.position);
  camera.rotation.set(pitch + group.rotation.x, yaw, 0, 'YXZ');
}

function setInsideView(): void {
  const { sky, C: camera } = parts.renderer as { sky: Object3D; C: PerspectiveCamera };
  sky.position.copy(camera.position);
  parts.trees.leafClear.value = 1;
  (parts.people.hero as { group: Group }).group.visible = false;
}

function createRide(box: BusLineBox): BusRide {
  const turner = createTurner(box);
  const page = document.documentElement.classList;
  return new BusRide(
    {
      player: game,
      say,
      chime,
      driveTraffic: (bus, dt) => {
        parts.traffic.driveTraffic(bus as RoadVehicle, dt);
      },
      stepOut: (spots) => parts.vehicles.stepOut(spots),
      takeWheel: () => {
        parts.vehicles.toggleRide(true);
      },
      nearVehicle: () => parts.vehicles.nearVehicle(),
      isMapOpen: () => document.getElementById('big')?.hidden === false,
      lastLook: () => parts.input.lastLook,
      now: () => performance.now(),
      placeCamera: (bus, inside, pitch, yaw) => {
        placeCamera(bus as RoadVehicle, inside, pitch, yaw);
      },
      setInsideView,
      markRiding: (isRiding) => page.toggle('riding', isRiding),
      turnBack: (bus) => turner.turnBack(bus),
    },
    route,
    content.buses.texts,
    box,
    said,
  );
}

/** The functions of the game for riding. The railway takes them over for its trains later */
function offerRide(ride: BusRide): void {
  Object.assign(game, {
    boardBus: (bus) => {
      ride.board(bus);
    },
    askOff: () => {
      ride.askOff();
    },
    rideAlong: (dt) => {
      ride.rideAlong(dt);
    },
    insideCamera: (dt) => {
      ride.insideCamera(dt);
    },
    secondRide: () => {
      ride.secondRide();
    },
    busHelp: () => ride.help(),
    busButtons: (enter, second) => {
      ride.buttons(enter, second);
    },
  } satisfies Partial<typeof game>);
}

export function setup(): void {
  const { buses } = content;
  game.passenger = null;
  game.busInside = false;
  busLines = createBusLines(buses).map((line) => ({
    ...line,
    dest: line.destination,
    stops: line.stops.map((stop) => ({ ...stop, s: stop.at })),
  }));
  fitter = createFitter();
  route = new BusLines(
    busLines,
    buses.kinds,
    () => Math.random(),
    (bus, line) => {
      fitter.paint(bus as RoadVehicle, line);
    },
  );
  const box = new BusLineBox(document.body, document);
  stops = createStops();
  const ride = createRide(box);
  offerRide(ride);
  setInterval(() => {
    ride.updateDisplay();
  }, BusRide.TICK_MS);
}
