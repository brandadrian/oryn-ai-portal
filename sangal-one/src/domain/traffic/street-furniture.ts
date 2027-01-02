// Street lamps beside the roads outside the old town, and cars parked along residential streets
import type { Random } from '../../shared/random';
import { lineGap, type District } from './district-ground';
import type { RoadLine } from './passers-by';
import { heading, type Coordinate } from './segment';

export interface FurnitureWorld {
  /** Half width of the tiles */
  half: number;
  roadWidth: (kind: string) => number;
  hasSidewalk: (kind: string) => boolean;
  isCarRoad: (kind: string) => boolean;
  isDrivable: (kind: string) => boolean;
  isInOldTown: (x: number, z: number) => boolean;
  isOnRails: (x: number, z: number) => boolean;
  gapAt: (x: number, z: number) => number;
  linesOf: (tile: District) => RoadLine[];
  /** Most parked cars per tile */
  cars: number;
  paints: number;
}

/** [x, z, direction, the three circles it blocks, paint] */
export type ParkedCar = [number, number, number, [number, number, number][], number];

export interface Furniture {
  lamps: [number, number][];
  cars: ParkedCar[];
}

/** From the edge of the carriageway to the middle of a parked car */
const CAR_FROM_EDGE_M = 0.95;
const CAR_APART_M = 5.4;

interface Road {
  name: string;
  kind: string;
  w: number;
  pts: Coordinate[];
  length: number;
}

/** Point s metres along the road and o to its right, with the direction of the road there */
function spotAlong(road: Road, side: number, obj: number): [number, number, number] {
  const { pts } = road;
  let rest = side;
  for (let i = 1; i < pts.length; i++) {
    const [angle, other] = pts[i - 1] ?? [0, 0];
    const [cell, dist] = pts[i] ?? [0, 0];
    const len = Math.hypot(cell - angle, dist - other);
    if (rest <= len || i === pts.length - 1) {
      const step = rest / len;
      return [
        angle + (cell - angle) * step - ((dist - other) / len) * obj,
        other + (dist - other) * step + ((cell - angle) / len) * obj,
        heading([angle, other], [cell, dist]),
      ];
    }
    rest -= len;
  }
  return [NaN, NaN, NaN];
}

interface Context {
  tile: District;
  world: FurnitureWorld;
  all: RoadLine[];
  r: Random;
  out: Furniture;
}

const isMine = ({ tile, world }: Context, x: number, z: number) =>
  Math.abs(x - tile.cx) < world.half &&
  Math.abs(z - tile.cz) < world.half &&
  !world.isInOldTown(x, z) &&
  !world.isOnRails(x, z);

/** A lamp every 30 m, changing sides, clear of roads and other lamps */
function placeLamps(ctx: Context, road: Road): void {
  const { world, all, out } = ctx;
  let side = ctx.r() < 0.5 ? 1 : -1;
  for (let sideS = Math.min(15, road.length / 2); road.length > 18 && sideS < road.length - 3; sideS += 30) {
    side = -side;
    for (const obj of [side, -side]) {
      const [x, z] = spotAlong(road, sideS, obj * (road.w + 1.95));
      if (
        !isMine(ctx, x, z) ||
        world.gapAt(x, z) < 0.35 ||
        all.some(
          (entry) =>
            lineGap(entry, x, z) <
            (world.isCarRoad(entry[5]) || entry[5] === 'service' ? entry[4] + 0.6 : 0.5),
        ) ||
        out.lamps.some((next) => Math.hypot(next[0] - x, next[1] - z) < 16)
      )
        continue;
      out.lamps.push([x, z]);
      break;
    }
  }
}

function isCarSpotFree(ctx: Context, road: Road, three: readonly [number, number, number][]): boolean {
  const { world, all, out } = ctx;
  // A street may consist of several pieces, which each park their own cars
  const [, middle] = three;
  if (middle && out.cars.some(([x, z]) => Math.hypot(x - middle[0], z - middle[1]) < CAR_APART_M))
    return false;
  return !three.some(
    ([across, speed]) =>
      world.gapAt(across, speed) < 0.95 ||
      out.lamps.some((next) => Math.hypot(next[0] - across, next[1] - speed) < 1.2) ||
      all.some(
        (entry) =>
          lineGap(entry, across, speed) <
          (entry[5] === road.kind && entry[6] === road.name
            ? 3.2
            : entry[4] + (world.isDrivable(entry[5]) ? 3.5 : 1.1)),
      ),
  );
}

/** Cars along one side of a residential street, in both directions */
function placeCars(ctx: Context, road: Road): void {
  const { r: radius, out, world } = ctx;
  // The whole car stands beyond the edge of the lane, in a bay
  const obj = (radius() < 0.5 ? 1 : -1) * (road.w + CAR_FROM_EDGE_M);
  for (let side = 8; side < road.length - 8 && out.cars.length < world.cars; side += 6.3) {
    if (radius() > 0.5) continue;
    const [x, z, along] = spotAlong(road, side, obj);
    let angle = along;
    if (radius() < 0.5) angle += Math.PI;
    const dx = Math.sin(angle);
    const dz = -Math.cos(angle);
    const three = [-1.05, 0, 1.05].map((next): [number, number, number] => [
      x + dx * next,
      z + dz * next,
      0.84,
    ]);
    if (!isMine(ctx, x, z) || !isCarSpotFree(ctx, road, three)) continue;
    out.cars.push([x, z, angle, three, 0]);
  }
}

function roadOf(
  tile: District,
  [name, kind, , , point]: District['roads'][number],
  world: FurnitureWorld,
): Road {
  const pts: Coordinate[] = [];
  for (let i = 0; i < point.length; i += 2)
    pts.push([tile.cx + (point[i] ?? 0) / 100, tile.cz + (point[i + 1] ?? 0) / 100]);
  let length = 0;
  for (let i = 1; i < pts.length; i++) {
    const [angle, other] = pts[i - 1] ?? [0, 0];
    const [cell, dist] = pts[i] ?? [0, 0];
    length += Math.hypot(cell - angle, dist - other);
  }
  return { name, kind, w: world.roadWidth(kind) / 2, pts, length };
}

/** Lamps and parked cars of one tile. `r` is the random sequence of the tile. */
export function furnishTile(tile: District, world: FurnitureWorld, radius: Random): Furniture {
  const ctx: Context = { tile, world, all: world.linesOf(tile), r: radius, out: { lamps: [], cars: [] } };
  for (const road of tile.roads) {
    if (road[2] || !world.hasSidewalk(road[1])) continue;
    const street = roadOf(tile, road, world);
    placeLamps(ctx, street);
    if (street.kind === 'residential' && radius() < 0.6) placeCars(ctx, street);
  }
  for (const car of ctx.out.cars) car[4] = Math.floor(radius() * world.paints);
  return ctx.out;
}
