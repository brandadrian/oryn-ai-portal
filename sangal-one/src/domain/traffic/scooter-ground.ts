// Where a rental scooter may stand: clear of houses, lanes, tracks, stairs and the middle of paths, but beside a way
import type { ScootersContent } from '../../content/schemas/scooters';
import { lineGap } from './district-ground';

/** A piece of street, path or track */
export interface Way {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  kind: string;
  halfWidth: number;
}

/** Calls visit(x1, z1, x2, z2, kind) for every piece of street, path and track around a place */
export type VisitWays = (
  centreX: number,
  centreZ: number,
  radius: number,
  visit: (x1: number, z1: number, x2: number, z2: number, kind: string) => void,
) => void;

export interface ScooterGround {
  parking: ScootersContent['parking'];
  /** Half length of a scooter */
  halfLength: number;
  gapAt: (x: number, z: number) => number;
  groundAt: (x: number, z: number) => number;
  isOutside: (x: number, z: number) => boolean;
  isInOldTown: (x: number, z: number) => boolean;
  isOnBridgeOrUnderpass: (x: number, z: number) => boolean;
  /** Kind of area at a point, such as 'grass' or 'paved'; '' if none */
  surfaceAt: (x: number, z: number) => string;
  /** Points of the lanes of the old town */
  oldTownLanes: readonly (readonly [number, number])[];
  visitWays: VisitWays;
}

/** Roads with traffic need enough room for a bus that passes close to the kerb */
const TRAFFIC_ROADS = new Set([
  'motorway',
  'trunk',
  'primary',
  'secondary',
  'tertiary',
  'residential',
  'unclassified',
  'living_street',
]);
const TRAFFIC_MIN_M = 3.45;
const KERB_GAP_M = 0.7;
export const PATH_GAP_M = 0.45;
const FIXED_MIN_M: Record<string, number | undefined> = { service: 2.1, rail: 2.6, tram: 3.6, steps: 2.4 };
const LANE_MIN_M = 2.1;
/** Free space to walls keeps doors and shop windows clear */
export const WALL_GAP_M = 1.15;
const WALL_GAP_AT_ENDS_M = 0.75;
const MAX_STEP_M = 0.12;
const FORBIDDEN_SURFACES = new Set(['water', 'pitch', 'track', 'sand', 'garden', 'wood']);
export const NO_WALKWAY = new Set(['rail', 'tram', 'steps']);

/** How far beside a street or path a scooter may stand, by surface. Everything farther away is private ground */
export function reachBesideWay(surface: string, isOldTown = false): number {
  if (isOldTown || surface === 'paved' || surface === 'gravel') return 7;
  return surface === 'grass' ? 1.6 : 2.1;
}

function minimumDistance({ kind, halfWidth }: Way): number {
  if (TRAFFIC_ROADS.has(kind)) return Math.max(halfWidth + KERB_GAP_M, TRAFFIC_MIN_M);
  return FIXED_MIN_M[kind] ?? halfWidth + PATH_GAP_M;
}

export const distanceToWay = (way: Way, x: number, z: number): number =>
  lineGap([way.x1, way.z1, way.x2, way.z2], x, z);

export function waysAround(ground: ScooterGround, centreX: number, centreZ: number, radius: number): Way[] {
  const ways: Way[] = [];
  ground.visitWays(centreX, centreZ, radius, (x1, z1, x2, z2, kind) => {
    const isNear =
      Math.min(x1, x2) < centreX + radius &&
      Math.max(x1, x2) > centreX - radius &&
      Math.min(z1, z2) < centreZ + radius &&
      Math.max(z1, z2) > centreZ - radius;
    if (!isNear) return;
    const widths: Record<string, number | undefined> = ground.parking.halfWidths;
    const halfWidth = widths[kind] ?? ground.parking.halfWidths.service;
    ways.push({ x1, z1, x2, z2, kind, halfWidth });
  });
  return ways;
}

function isOnOldTownLane(ground: ScooterGround, x: number, z: number): boolean {
  return (
    ground.isInOldTown(x, z) &&
    ground.oldTownLanes.some(([laneX, laneZ]) => Math.hypot(laneX - x, laneZ - z) < LANE_MIN_M)
  );
}

/** Free point at the same height as the middle of the scooter, `wallGap` away from walls */
function isPointFree(
  ground: ScooterGround,
  [x, z]: readonly [number, number],
  { wallGap, height }: { wallGap: number; height: number },
  ways: readonly Way[],
): boolean {
  return (
    ground.gapAt(x, z) >= wallGap &&
    Math.abs(ground.groundAt(x, z) - height) <= MAX_STEP_M &&
    ways.every((way) => distanceToWay(way, x, z) >= minimumDistance(way)) &&
    !ground.isOnBridgeOrUnderpass(x, z) &&
    !isOnOldTownLane(ground, x, z)
  );
}

/** Nobody is blocked here: clear of houses, lanes, tracks, stairs and the middle of paths, but still beside a way */
export function canStandAt(
  ground: ScooterGround,
  x: number,
  z: number,
  angle: number,
  ways: readonly Way[],
): boolean {
  if (ground.isOutside(x, z)) return false;
  const height = ground.groundAt(x, z);
  for (const offset of [-ground.halfLength, 0, ground.halfLength]) {
    const wallGap = offset ? WALL_GAP_AT_ENDS_M : WALL_GAP_M;
    if (
      !isPointFree(
        ground,
        [x + Math.sin(angle) * offset, z - Math.cos(angle) * offset],
        { wallGap, height },
        ways,
      )
    )
      return false;
  }
  const surface = ground.surfaceAt(x, z);
  if (FORBIDDEN_SURFACES.has(surface)) return false;
  const reach = reachBesideWay(surface, ground.isInOldTown(x, z));
  return ways.some((way) => !NO_WALKWAY.has(way.kind) && distanceToWay(way, x, z) - way.halfWidth < reach);
}
