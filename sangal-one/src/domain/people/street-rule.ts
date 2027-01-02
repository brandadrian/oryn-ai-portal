// People do not walk along streets, they only cross them (FR-111)
import type { RoadTrafficContent } from '../../content/schemas/road-traffic';
import { oldTownHalfWidth } from '../city/road-kinds';
import { isCarStreet, type Way } from '../traffic/old-town-net';

type Point = readonly [x: number, z: number];

/** A straight piece of carriageway */
export interface Carriageway {
  from: Point;
  to: Point;
  half: number;
}

export interface Line {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
}

/** A way across is at most this long, in metres. Longer is walking along. */
export const LONGEST_CROSSING_M = 12;
/** Half width of the lane in which a bus drives */
const BUS_HALF_M = 2;
const STEP_M = 0.25;

const pieces = (points: readonly Point[], half: number): Carriageway[] =>
  points.flatMap((to, i) => {
    const from = points[i - 1];
    return from ? [{ from, to, half }] : [];
  });

/** Bus paths are stored as the first point and then steps in metres. */
function busPoints(path: readonly number[]): Point[] {
  let [x = 0, z = 0] = path;
  const points: Point[] = [[x, z]];
  for (let i = 2; i + 1 < path.length; i += 2) {
    x += path[i] ?? 0;
    z += path[i + 1] ?? 0;
    points.push([x, z]);
  }
  return points;
}

/** Everything in and around the old town on which cars or buses drive. */
export function carriageways(
  ways: readonly Way[],
  rules: RoadTrafficContent['oldTown'],
  buses: readonly { path: readonly number[] }[],
): Carriageway[] {
  const streets = ways.flatMap(([id, points, isBuilding, kind]) =>
    !isBuilding && kind && isCarStreet(rules, id, points, kind) ? pieces(points, oldTownHalfWidth(kind)) : [],
  );
  return [...streets, ...buses.flatMap(({ path }) => pieces(busPoints(path), BUS_HALF_M))];
}

function distanceTo([x, z]: Point, { from, to }: Carriageway): number {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const along = ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz || 1);
  const at = Math.max(0, Math.min(1, along));
  return Math.hypot(x - from[0] - dx * at, z - from[1] - dz * at);
}

export const isOnStreet = (spot: Point, streets: readonly Carriageway[]): boolean =>
  streets.some((piece) => distanceTo(spot, piece) < piece.half);

/** Nobody walks along a street on this line, and nobody turns round or stops on one. */
export function keepsOffStreets(line: Line, streets: readonly Carriageway[]): boolean {
  const length = Math.hypot(line.toX - line.fromX, line.toZ - line.fromZ);
  const steps = Math.max(1, Math.ceil(length / STEP_M));
  let onStreet = 0;
  for (let i = 0; i <= steps; i++) {
    const at = i / steps;
    const spot: Point = [
      line.fromX + (line.toX - line.fromX) * at,
      line.fromZ + (line.toZ - line.fromZ) * at,
    ];
    if (!isOnStreet(spot, streets)) {
      onStreet = 0;
      continue;
    }
    onStreet += length / steps;
    if (i === 0 || i === steps || onStreet > LONGEST_CROSSING_M) return false;
  }
  return true;
}
