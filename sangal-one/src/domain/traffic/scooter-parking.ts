// Groups of rental scooters: parking zones, bus stops and residential streets, and a free row for each group.
// The search works in small steps (generators), so that it can pause between two pictures.
import type { Random } from '../../shared/random';
import {
  canStandAt,
  distanceToWay,
  NO_WALKWAY,
  PATH_GAP_M,
  reachBesideWay,
  WALL_GAP_M,
  waysAround,
  type ScooterGround,
  type Way,
} from './scooter-ground';

export interface PlannedGroup {
  x: number;
  z: number;
  count: number;
  radius: number;
}

export interface ScooterPlace {
  x: number;
  z: number;
  a: number;
  livery: number;
}

export interface ParkingWorld extends ScooterGround {
  /** Random sequence for a number, the same number gives the same sequence */
  dice: (count: number) => Random;
  busStops: readonly (readonly [string, number, number])[];
  /** Share of the first livery */
  firstLivery: number;
  /** Width of a scooter */
  width: number;
  /** Scooters that stand already */
  standing: () => readonly { x: number; z: number }[];
  park: (place: ScooterPlace) => void;
}

const ROW_SPACING_M = 0.62;
const GROUP_DISTANCE_M = 4;
const SEARCH_STEP_M = 1.5;
const RIDE_OFF_CHECK_M = 12;
export const WIDE_SEARCH_M = 34;
export const NARROW_SEARCH_M = 22;
const QUARTER_STREET = /^(residential|tertiary|living_street|pedestrian|unclassified)/;
const MIN_HOUSES_IN_QUARTER = 12;

export const pickCount = ([least, most]: readonly [number, number], random: Random): number =>
  least + Math.floor(random() * (most - least + 1));

export const isNearList = (
  list: readonly { x: number; z: number }[],
  x: number,
  z: number,
  distance: number,
): boolean => list.some((other) => Math.hypot(other.x - x, other.z - z) < distance);

/** Parking zones, fixed places, single scooters and some bus stops */
export function plannedGroups(world: ParkingWorld): PlannedGroup[] {
  const { parking } = world;
  const planned: PlannedGroup[] = [];
  for (const zone of parking.zones) {
    const count = pickCount(parking.zoneCount, world.dice(zone.x * 7 + zone.z * 13));
    planned.push({ x: zone.x, z: zone.z, count, radius: WIDE_SEARCH_M });
  }
  for (const place of parking.places) planned.push({ ...place, radius: WIDE_SEARCH_M });
  for (const single of parking.singles) planned.push({ ...single, radius: NARROW_SEARCH_M });
  world.busStops.forEach(([, stopX, stopZ], i) => {
    const random = world.dice(i * 131 + 17);
    if (random() < parking.busStopShare && !isNearList(planned, stopX, stopZ, 40))
      planned.push({
        x: stopX,
        z: stopZ,
        count: pickCount(parking.busStopCount, random),
        radius: NARROW_SEARCH_M,
      });
  });
  return planned;
}

export interface QuarterTile {
  i: number;
  j: number;
  cx: number;
  cz: number;
  houses: readonly unknown[];
  roads: readonly (readonly [string, string, unknown, unknown, readonly number[]])[];
}

/** Residential areas have no parking zones in the data: a few scooters stand beside their streets */
export function planQuarter(tile: QuarterTile, waiting: PlannedGroup[], world: ParkingWorld): void {
  const random = world.dice(tile.i * 977 + tile.j * 3571 + 40);
  const streets = tile.roads.filter(([, kind, isBridge]) => !isBridge && QUARTER_STREET.test(kind));
  if (tile.houses.length < MIN_HOUSES_IN_QUARTER || !streets.length) return;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (random() > world.parking.streetShare) continue;
    const points = streets[Math.floor(random() * streets.length)]?.[4] ?? [];
    const i = Math.floor((random() * points.length) / 2) * 2;
    const x = tile.cx + (points[i] ?? 0) / 100;
    const z = tile.cz + (points[i + 1] ?? 0) / 100;
    if (isNearList(waiting, x, z, 45) || isNearList(world.standing(), x, z, 45)) continue;
    waiting.push({ x, z, count: pickCount(world.parking.streetCount, random), radius: NARROW_SEARCH_M });
  }
}

interface Candidate {
  x: number;
  z: number;
  distance: number;
  angle: number;
  wallGap: number | null;
}

/** Direction of the nearest walkway and the distance to its edge */
function nearestWalkway(walkways: readonly Way[], x: number, z: number) {
  let edgeDistance = Infinity;
  let angle = 0;
  for (const way of walkways) {
    const distance = distanceToWay(way, x, z) - way.halfWidth;
    if (distance < edgeDistance) {
      edgeDistance = distance;
      angle = Math.atan2(way.x2 - way.x1, way.z1 - way.z2);
    }
  }
  return { edgeDistance, angle };
}

/** Candidates around the wanted place, nearest first */
function* findCandidates(
  { x: wantedX, z: wantedZ, radius }: PlannedGroup,
  walkways: readonly Way[],
): Generator<undefined, Candidate[]> {
  const candidates: Candidate[] = [];
  for (let dx = -radius; dx <= radius; dx += SEARCH_STEP_M) {
    for (let dz = -radius; dz <= radius; dz += SEARCH_STEP_M) {
      const distance = Math.hypot(dx, dz);
      if (distance > radius) continue;
      const x = wantedX + dx;
      const z = wantedZ + dz;
      const { edgeDistance, angle } = nearestWalkway(walkways, x, z);
      if (edgeDistance > PATH_GAP_M && edgeDistance < reachBesideWay('paved'))
        candidates.push({ x, z, distance, angle, wallGap: null });
    }
    yield;
  }
  return candidates.sort((first, second) => first.distance - second.distance);
}

function rowAt(x: number, z: number, angle: number, count: number): [number, number][] {
  return Array.from({ length: count }, (_, i) => {
    const offset = (i - (count - 1) / 2) * ROW_SPACING_M;
    return [x + Math.cos(angle) * offset, z + Math.sin(angle) * offset];
  });
}

/** Rows stand across the way like in a bicycle rack, single scooters along it */
function findRow(candidate: Candidate, count: number, ways: readonly Way[], world: ParkingWorld) {
  const turns = count > 1 ? [Math.PI / 2, 0] : [0, Math.PI / 2];
  for (const turn of turns) {
    const angle = candidate.angle + turn;
    const row = rowAt(candidate.x, candidate.z, angle, count);
    // The ends fail most often, so they are checked first
    const endsFirst = [row[0], row[count - 1], ...row.slice(1, -1)].filter(
      (point): point is [number, number] => !!point,
    );
    if (endsFirst.every(([x, z]) => canStandAt(world, x, z, angle, ways))) return { row, angle };
  }
  return null;
}

function freeWayAhead(world: ParkingWorld, x: number, z: number, angle: number): number {
  let distance = 0;
  while (
    distance < RIDE_OFF_CHECK_M &&
    world.gapAt(x + Math.sin(angle) * distance, z - Math.cos(angle) * distance) > world.width
  )
    distance += SEARCH_STEP_M;
  return distance;
}

/** The front points to the open side, so that the player can ride off without turning */
function parkRow(
  { row, angle }: { row: [number, number][]; angle: number },
  random: Random,
  world: ParkingWorld,
): void {
  const jitter = (size: number) => (random() - 0.5) * size;
  const [x0, z0] = row[0] ?? [0, 0];
  const facing =
    freeWayAhead(world, x0, z0, angle) >= freeWayAhead(world, x0, z0, angle + Math.PI)
      ? angle
      : angle + Math.PI;
  for (const [x, z] of row) {
    const livery = random() < world.firstLivery ? 0 : 1;
    world.park({ x: x + jitter(0.06), z: z + jitter(0.06), a: facing + jitter(0.16), livery });
  }
}

/** Tries the whole group first and then smaller ones */
export function* parkGroup(group: PlannedGroup, world: ParkingWorld): Generator<undefined> {
  const random = world.dice(Math.round(group.x * 7 + group.z * 13));
  const ways = waysAround(world, group.x, group.z, group.radius + 8);
  const walkways = ways.filter((way) => !NO_WALKWAY.has(way.kind));
  yield;
  const candidates = yield* findCandidates(group, walkways);
  for (let count = group.count; count > 0; count = count > 3 ? count - 2 : count - 1) {
    for (const candidate of candidates) {
      yield;
      candidate.wallGap ??= world.gapAt(candidate.x, candidate.z);
      if (candidate.wallGap < WALL_GAP_M) continue;
      if (isNearList(world.standing(), candidate.x, candidate.z, GROUP_DISTANCE_M)) continue;
      const found = findRow(candidate, count, ways, world);
      if (found) {
        parkRow(found, random, world);
        return;
      }
    }
  }
}
