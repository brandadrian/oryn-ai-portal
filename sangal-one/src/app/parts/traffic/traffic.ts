// SANGAL ONE · Traffic: street net of the old town and the vehicles on it. Rules: domain/traffic, content: road-traffic.json
import type { RoadVehicle } from '../../traffic/road-vehicle';
import { driveTraffic as drive } from '../../../domain/traffic/drive-traffic';
import { fillGaps, gapIn, type GapGrid } from '../../../domain/traffic/gap-field';
import { buildOldTownNet } from '../../../domain/traffic/old-town-net';
import * as path from '../../../domain/traffic/path';
import type { Coordinate, Segment } from '../../../domain/traffic/segment';
import { isCarSeen, isSeen } from '../../../domain/traffic/sight';
import { trafficStep as step, type TrafficState } from '../../../domain/traffic/traffic-step';
import type { TrafficWorld } from '../../../domain/traffic/traffic-world';
import { content, data } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

type Passer = ReturnType<TrafficWorld['nearPeople']>[number] & { group: { visible: boolean } };
type Circle = readonly [x: number, z: number, radius: number];

/** Distance to the next house, tree, stand or lamp in and around the old town */
export const GAP: GapGrid = { x: -345, z: -415, s: 0.5, w: 1140, h: 1340, d: null };
/** Lanes and curves where vehicles may enter. District life changes this list */
export const segs: Segment[] = [];
/** Vehicles enter between these distances from the player in metres. District life changes them too */
export const RING: [number, number] = [28, 150];
/** Where vehicles wait that are not on the way yet */
const WAITING = { x: -500, z: -500, gap: 20 } as const;
/** From this opacity on a pixel of the painted obstacles counts as blocked */
const PAINTED = 60;

let mix: readonly string[];
let state: TrafficState;
let madeCount: number;
let nearPeople: Passer[] = [];

/** Free space around a place in metres, 0 in houses */
export const gapAt = (x: number, z: number): number =>
  gapIn(GAP, x, z, (farX, farZ) => parts.districtLife.districtGap(farX, farZ));

/** Is a place in the picture and not hidden by houses? */
export function seen(x: number, z: number, radius = 4): boolean {
  const { position, rotation, fov, aspect } = parts.renderer.C;
  const eye = { x: position.x, z: position.z, yaw: -rotation.y, fov, aspect };
  return isSeen(eye, (solidX, solidZ) => parts.player.solid(solidX, solidZ), x, z, radius);
}
export const seenCar = ({
  x,
  z,
  a,
  type,
}: Pick<RoadVehicle, 'x' | 'z' | 'a'> & { type: { hl: number } }): boolean =>
  isCarSeen(seen, x, z, a, type.hl);

/** What the traffic needs of the running game. All vehicles it hands back come from the fleet */
export const world: TrafficWorld = {
  player: game,
  ownCar: () => parts.vehicles.ownCar,
  get fleet() {
    return parts.vehicles.fleet;
  },
  segs,
  ring: RING,
  random: () => Math.random(),
  gapAt,
  isSeen: seen,
  nearPeople: () => nearPeople,
  clearPeople: (vehicle, x, z, angle) => parts.reactions.clearPeople(vehicle, x, z, angle),
  honk: (vehicle) => {
    parts.reactions.honk(vehicle);
  },
  railAhead: (vehicle, x, z) => parts.railway.railAhead(vehicle, x, z),
  boardLine: (bus, x, z, heading, isLate) =>
    parts.busRides.boardLine(bus as RoadVehicle, { x, z, heading }, isLate),
  followLine: (bus, exits) => parts.busRides.followLine(bus as RoadVehicle, exits),
  busStops: (bus, limit, dt) => {
    parts.busRides.busStops(bus as RoadVehicle, limit, dt);
  },
};

export const enterTraffic = (vehicle: RoadVehicle, isOpen: boolean): boolean =>
  path.enterTraffic(vehicle, isOpen, world);
export function extendPath(vehicle: RoadVehicle): void {
  path.extendPath(vehicle, world);
}
export function driveTraffic(vehicle: RoadVehicle, dt: number): void {
  drive(vehicle, dt, world);
}

function addMissingVehicles(): void {
  if (!segs.length) return;
  for (const key of mix.slice(madeCount)) {
    const x = WAITING.x - madeCount++ * WAITING.gap;
    enterTraffic(parts.vehicles.addVehicle(key, { x, z: WAITING.z, a: 0 }), true);
  }
}

export function trafficStep(dt: number): void {
  if (!dt) return;
  addMissingVehicles();
  nearPeople = (parts.people.people as Passer[]).filter(({ group }) => group.visible);
  step(dt, world, state);
}

/** Houses, trees, stands and lamps painted black, four values per cell of the grid */
function paintObstacles(): Uint8ClampedArray {
  const canvas = document.createElement('canvas');
  canvas.width = GAP.w;
  canvas.height = GAP.h;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) throw new Error('The browser does not offer a canvas to paint on');
  pen.scale(1 / GAP.s, 1 / GAP.s);
  pen.translate(-GAP.x, -GAP.z);
  for (const outline of parts.shapes.blocks as Coordinate[][]) {
    pen.beginPath();
    for (const [x, z] of outline) pen.lineTo(x, z);
    pen.closePath();
    pen.fill();
  }
  const circles = [...(parts.trees.collisions as Circle[]), ...(parts.player.MONUMENTS as Circle[])];
  for (const [x, z, radius] of circles) {
    pen.beginPath();
    pen.arc(x, z, Math.max(radius, 0.3), 0, 7);
    pen.fill();
  }
  return pen.getImageData(0, 0, GAP.w, GAP.h).data;
}

export function setup(): void {
  const { oldTown, mix: mixes } = content.roadTraffic;
  const { vehicleType } = parts.vehicles;
  const pixels = paintObstacles();
  const isHouse = (x: number, z: number) => parts.terrain.footprint(x, z);
  GAP.d = fillGaps(
    GAP,
    (index, x, z) =>
      (pixels[index * 4 + 3] ?? 0) > PAINTED ||
      isHouse(x, z) ||
      isHouse(x + 0.25, z) ||
      isHouse(x, z + 0.25) ||
      isHouse(x + 0.25, z + 0.25),
  );
  segs.length = 0;
  const types = [vehicleType('klein'), vehicleType('van'), vehicleType('bus')];
  buildOldTownNet(data, oldTown, gapAt, types, { segs, crossings: [] });
  mix = (parts.levels.DETAIL as { big: boolean }).big ? mixes.big : mixes.small;
  state = { lastSpot: [game.x, game.z] };
  madeCount = 0;
}
