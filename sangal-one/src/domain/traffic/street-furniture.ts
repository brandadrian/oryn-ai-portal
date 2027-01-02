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

interface Road {
  name: string;
  kind: string;
  w: number;
  pts: Coordinate[];
  length: number;
}

/** Point s metres along the road and o to its right, with the direction of the road there */
function spotAlong(road: Road, s: number, o: number): [number, number, number] {
  const { pts } = road;
  let rest = s;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1] ?? [0, 0];
    const [c, d] = pts[i] ?? [0, 0];
    const l = Math.hypot(c - a, d - b);
    if (rest <= l || i === pts.length - 1) {
      const k = rest / l;
      return [
        a + (c - a) * k - ((d - b) / l) * o,
        b + (d - b) * k + ((c - a) / l) * o,
        heading([a, b], [c, d]),
      ];
    }
    rest -= l;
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
  for (let s = Math.min(15, road.length / 2); road.length > 18 && s < road.length - 3; s += 30) {
    side = -side;
    for (const o of [side, -side]) {
      const [x, z] = spotAlong(road, s, o * (road.w + 1.95));
      if (
        !isMine(ctx, x, z) ||
        world.gapAt(x, z) < 0.35 ||
        all.some(
          (e) =>
            lineGap(e[0], e[1], e[2], e[3], x, z) <
            (world.isCarRoad(e[5]) || e[5] === 'service' ? e[4] + 0.6 : 0.5),
        ) ||
        out.lamps.some((q) => Math.hypot(q[0] - x, q[1] - z) < 16)
      )
        continue;
      out.lamps.push([x, z]);
      break;
    }
  }
}

function isCarSpotFree(ctx: Context, road: Road, three: readonly [number, number, number][]): boolean {
  const { world, all, out } = ctx;
  return !three.some(
    ([u, v]) =>
      world.gapAt(u, v) < 0.95 ||
      out.lamps.some((q) => Math.hypot(q[0] - u, q[1] - v) < 1.2) ||
      all.some(
        (e) =>
          lineGap(e[0], e[1], e[2], e[3], u, v) <
          (e[5] === road.kind && e[6] === road.name ? 3.2 : e[4] + (world.isDrivable(e[5]) ? 3.5 : 1.1)),
      ),
  );
}

/** Cars along one side of a residential street, in both directions */
function placeCars(ctx: Context, road: Road): void {
  const { r, out, world } = ctx;
  const o = (r() < 0.5 ? 1 : -1) * 3.35;
  for (let s = 8; s < road.length - 8 && out.cars.length < world.cars; s += 6.3) {
    if (r() > 0.5) continue;
    const [x, z, along] = spotAlong(road, s, o);
    let a = along;
    if (r() < 0.5) a += Math.PI;
    const dx = Math.sin(a);
    const dz = -Math.cos(a);
    const three = [-1.05, 0, 1.05].map((q): [number, number, number] => [x + dx * q, z + dz * q, 0.84]);
    if (!isMine(ctx, x, z) || !isCarSpotFree(ctx, road, three)) continue;
    out.cars.push([x, z, a, three, 0]);
  }
}

function roadOf(tile: District, [name, kind, , , p]: District['roads'][number], world: FurnitureWorld): Road {
  const pts: Coordinate[] = [];
  for (let i = 0; i < p.length; i += 2)
    pts.push([tile.cx + (p[i] ?? 0) / 100, tile.cz + (p[i + 1] ?? 0) / 100]);
  let length = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1] ?? [0, 0];
    const [c, d] = pts[i] ?? [0, 0];
    length += Math.hypot(c - a, d - b);
  }
  return { name, kind, w: world.roadWidth(kind) / 2, pts, length };
}

/** Lamps and parked cars of one tile. `r` is the random sequence of the tile. */
export function furnishTile(tile: District, world: FurnitureWorld, r: Random): Furniture {
  const ctx: Context = { tile, world, all: world.linesOf(tile), r, out: { lamps: [], cars: [] } };
  for (const road of tile.roads) {
    if (road[2] || !world.hasSidewalk(road[1])) continue;
    const street = roadOf(tile, road, world);
    placeLamps(ctx, street);
    if (street.kind === 'residential' && r() < 0.6) placeCars(ctx, street);
  }
  for (const car of ctx.out.cars) car[4] = Math.floor(r() * world.paints);
  return ctx.out;
}
