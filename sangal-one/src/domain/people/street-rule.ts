// People do not walk along streets, they only cross them (FR-111)
import type { RoadTrafficContent } from '../../content/schemas/road-traffic';
import { isOnAbbeySquare, oldTownHalfWidth } from '../city/road-kinds';
import { isCarStreet, type Way } from '../traffic/old-town-net';
import { TRACK_KIND, unpackTrack, type KindSpan } from '../transit/track';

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
/** Who crosses walks at more than about 40 degrees to the street. Less is allowed this far, as where two meet. */
const LONGEST_ALONG_M = 5;
const ALONG = 0.77;
/** Half width of the lane in which a bus drives */
const BUS_HALF_M = 2;
/** Half width of a train on its track, with a little room */
const TRAIN_HALF_M = 1.6;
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

/** Painted like a street with kerbs, though few cars come. On the abbey square these ways are paved. */
const isPaintedWay = (points: readonly Point[], kind: string): boolean =>
  kind === 'service' && !points.some(isOnAbbeySquare);

/** Everything in and around the old town on which cars or buses drive or that looks like it. */
export function carriageways(
  ways: readonly Way[],
  rules: RoadTrafficContent['oldTown'],
  buses: readonly { path: readonly number[] }[],
): Carriageway[] {
  const streets = ways.flatMap(([id, points, isBuilding, kind]) =>
    !isBuilding && kind && (isCarStreet(rules, id, points, kind) || isPaintedWay(points, kind))
      ? pieces(points, oldTownHalfWidth(kind))
      : [],
  );
  return [...streets, ...buses.flatMap(({ path }) => pieces(busPoints(path), BUS_HALF_M))];
}

/** The tracks of the railway, except in tunnels and on bridges: nobody walks along them either. */
export function trackways(
  lines: readonly { points: readonly number[]; kinds: readonly KindSpan[] }[],
): Carriageway[] {
  return lines.flatMap(({ points, kinds }) => {
    const { count, x, z, kind } = unpackTrack(points, kinds);
    const spots = Array.from({ length: count }, (_, i): Point => [x[i] ?? 0, z[i] ?? 0]);
    return pieces(spots, TRAIN_HALF_M).filter(
      (_, i) => kind[i] === TRACK_KIND.street || kind[i] === TRACK_KIND.roadbed,
    );
  });
}

function distanceTo([x, z]: Point, { from, to }: Carriageway): number {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const along = ((x - from[0]) * dx + (z - from[1]) * dz) / (dx * dx + dz * dz || 1);
  const at = Math.max(0, Math.min(1, along));
  return Math.hypot(x - from[0] - dx * at, z - from[1] - dz * at);
}

export const isOnStreet = (spot: Point, streets: readonly Carriageway[]): boolean =>
  streets.some((piece) => distanceTo(spot, piece) < piece.half);

/** Streets that come near a line */
function around({ fromX, fromZ, toX, toZ }: Line, streets: readonly Carriageway[]): Carriageway[] {
  const [west, east] = [Math.min(fromX, toX), Math.max(fromX, toX)];
  const [north, south] = [Math.min(fromZ, toZ), Math.max(fromZ, toZ)];
  return streets.filter(
    ({ from, to, half }) =>
      Math.max(from[0], to[0]) > west - half &&
      Math.min(from[0], to[0]) < east + half &&
      Math.max(from[1], to[1]) > north - half &&
      Math.min(from[1], to[1]) < south + half,
  );
}

/** Nobody walks along a street on this line, and nobody turns round or stops on one. `isPainted` is further road. */
export function keepsOffStreets(
  line: Line,
  streets: readonly Carriageway[],
  isPainted: (x: number, z: number) => boolean = () => false,
): boolean {
  const near = around(line, streets);
  const [dx, dz] = [line.toX - line.fromX, line.toZ - line.fromZ];
  const length = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(length / STEP_M));
  const isAlong = ({ from, to }: Carriageway) => {
    const [streetX, streetZ] = [to[0] - from[0], to[1] - from[1]];
    return Math.abs(streetX * dx + streetZ * dz) > ALONG * length * Math.hypot(streetX, streetZ);
  };
  let onStreet = 0;
  let along = 0;
  for (let i = 0; i <= steps; i++) {
    const at = i / steps;
    const spot: Point = [line.fromX + dx * at, line.fromZ + dz * at];
    const below = near.filter((piece) => distanceTo(spot, piece) < piece.half);
    if (!below.length && !isPainted(...spot)) {
      onStreet = along = 0;
      continue;
    }
    onStreet += length / steps;
    if (below.some(isAlong)) along += length / steps;
    const isEnd = i === 0 || i === steps;
    if (isEnd || onStreet > LONGEST_CROSSING_M || along > LONGEST_ALONG_M) return false;
  }
  return true;
}

const CELL_M = 12;
const cellOf = (x: number, z: number): string => `${Math.floor(x / CELL_M)},${Math.floor(z / CELL_M)}`;

/** Answers quickly whether a place lies on one of many streets */
export function createStreetFinder(streets: readonly Carriageway[]): (x: number, z: number) => boolean {
  const cells = new Map<string, Carriageway[]>();
  for (const piece of streets) {
    const { from, to, half } = piece;
    const [west, east] = [Math.min(from[0], to[0]) - half, Math.max(from[0], to[0]) + half];
    const [north, south] = [Math.min(from[1], to[1]) - half, Math.max(from[1], to[1]) + half];
    for (let x = Math.floor(west / CELL_M); x <= Math.floor(east / CELL_M); x++)
      for (let z = Math.floor(north / CELL_M); z <= Math.floor(south / CELL_M); z++) {
        const key = `${x},${z}`;
        const known = cells.get(key);
        if (known) known.push(piece);
        else cells.set(key, [piece]);
      }
  }
  return (x, z) => isOnStreet([x, z], cells.get(cellOf(x, z)) ?? []);
}
