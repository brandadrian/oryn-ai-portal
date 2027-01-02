// Where the names of streets hang in the districts: at every corner of two named streets, worked out from the
// ways and the walls of a tile. Places are metres from the middle of the tile
import { ROAD_LOOKS, UNKNOWN_ROAD } from './road-kinds';
import type { TileRoad, TileWall } from './tile';

type Point = readonly [x: number, z: number];

export interface Corner {
  name: string;
  /** A few steps from the junction into the street */
  at: Point;
  /** Unit vector along the street */
  along: Point;
  /** Width of the street in metres */
  width: number;
}

export interface Plate {
  name: string;
  at: [number, number];
  /** Unit vector to the right for who reads it */
  right: [number, number];
  /** Stands on its own post, with the name on both sides */
  onPost: boolean;
}

const INTO_STREET_M = 7;
const APART_M = 40;
const REACH_M = 14;
const GAP_M = 0.08;
const EDGE_M = 0.15;
const LOWEST_WALL_CM = 350;
const FACES_STREET = 1;
/** Motorways and field tracks carry no names on plates */
const WITHOUT = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'track']);

const widthOf = (kind: string): number => (ROAD_LOOKS[kind] ?? UNKNOWN_ROAD)[0];

function points(line: readonly number[]): Point[] {
  const result: Point[] = [];
  for (let i = 0; i + 1 < line.length; i += 2) result.push([(line[i] ?? 0) / 100, (line[i + 1] ?? 0) / 100]);
  return result;
}

/** The place some metres along a way, starting at one of its points and going in one direction */
function walk(way: readonly Point[], from: number, step: 1 | -1): { at: Point; along: Point } | null {
  let left = INTO_STREET_M;
  let found: { at: Point; along: Point } | null = null;
  for (let i = from; way[i + step] && left > 0; i += step) {
    const [x, z] = way[i] ?? [0, 0];
    const [toX, toZ] = way[i + step] ?? [0, 0];
    const length = Math.hypot(toX - x, toZ - z);
    if (!length) continue;
    const part = Math.min(left, length);
    const along: Point = [(toX - x) / length, (toZ - z) / length];
    found = { at: [x + along[0] * part, z + along[1] * part], along };
    left -= part;
  }
  return found;
}

/** Corners where two streets of different names meet, not closer to each other than a short walk */
export function streetCorners(roads: readonly TileRoad[]): Corner[] {
  const ways = roads
    .filter(([name, kind]) => name && !WITHOUT.has(kind))
    .map(([name, kind, , , line]) => ({ name, width: widthOf(kind), way: points(line) }));
  const names = new Map<string, Set<string>>();
  for (const { name, way } of ways)
    for (const point of way) {
      const key = point.join();
      names.set(key, (names.get(key) ?? new Set()).add(name));
    }
  const corners: Corner[] = [];
  for (const { name, width, way } of ways)
    way.forEach((point, i) => {
      if ((names.get(point.join())?.size ?? 0) < 2) return;
      const inside = walk(way, i, 1) ?? walk(way, i, -1);
      if (!inside) return;
      const isNear = corners.some(
        (other) =>
          other.name === name && Math.hypot(other.at[0] - inside.at[0], other.at[1] - inside.at[1]) < APART_M,
      );
      if (!isNear) corners.push({ name, width, ...inside });
    });
  return corners;
}

/** The nearest place on a wall towards the streets that has room for the plate */
function onWall({ name, at }: Corner, size: number, walls: readonly TileWall[]): Plate | null {
  let shortest = REACH_M;
  let plate: Plate | null = null;
  for (const [x1, z1, x2, z2, base, eaves, , flags] of walls) {
    const length = Math.hypot(x2 - x1, z2 - z1) / 100;
    if (!(flags & FACES_STREET) || eaves - base < LOWEST_WALL_CM || length < size + 2 * EDGE_M) continue;
    const [tx, tz] = [(x2 - x1) / 100 / length, (z2 - z1) / 100 / length];
    const [fromX, fromZ] = [at[0] - x1 / 100, at[1] - z1 / 100];
    const margin = size / 2 + EDGE_M;
    const share = Math.max(margin, Math.min(length - margin, fromX * tx + fromZ * tz));
    const [x, z] = [x1 / 100 + tx * share, z1 / 100 + tz * share];
    const distance = Math.hypot(at[0] - x, at[1] - z);
    if (distance >= shortest) continue;
    shortest = distance;
    // The normal of the side on which the corner lies
    const side = (at[0] - x) * -tz + (at[1] - z) * tx < 0 ? -1 : 1;
    const [nx, nz] = [-tz * side, tx * side];
    plate = { name, at: [x + nx * GAP_M, z + nz * GAP_M], right: [nz, -nx], onPost: false };
  }
  return plate;
}

/** Beside the street on a post, null where both sides are taken */
function onPost({ name, at, along, width }: Corner, isFree: (x: number, z: number) => boolean): Plate | null {
  const aside = width / 2 + 0.9;
  for (const side of [1, -1]) {
    const [x, z] = [at[0] - along[1] * aside * side, at[1] + along[0] * aside * side];
    if (isFree(x, z)) return { name, at: [x, z], right: [along[0], along[1]], onPost: true };
  }
  return null;
}

/** Whether a place lies on none of the ways */
function offTheRoads(roads: readonly TileRoad[]): (x: number, z: number) => boolean {
  const ways = roads.map(([, kind, , , line]) => ({ half: widthOf(kind) / 2, way: points(line) }));
  return (x, z) =>
    ways.every(({ half, way }) =>
      way.slice(1).every(([toX, toZ], i) => {
        const [fromX, fromZ] = way[i] ?? [0, 0];
        const [dx, dz] = [toX - fromX, toZ - fromZ];
        const share = Math.max(
          0,
          Math.min(1, ((x - fromX) * dx + (z - fromZ) * dz) / (dx * dx + dz * dz || 1)),
        );
        return Math.hypot(fromX + dx * share - x, fromZ + dz * share - z) > half;
      }),
    );
}

/** The plates of a tile; `widthOfPlate` tells how wide the plate of a name is in metres */
export function streetPlates(
  roads: readonly TileRoad[],
  walls: readonly TileWall[],
  widthOfPlate: (name: string) => number,
): Plate[] {
  const isFree = offTheRoads(roads);
  return streetCorners(roads).flatMap(
    (corner) => onWall(corner, widthOfPlate(corner.name), walls) ?? onPost(corner, isFree) ?? [],
  );
}
