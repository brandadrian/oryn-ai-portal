// Ponds and basins: outline, level, ground below them, and the nearest shore
import type { LineFrame } from '../../shared/geometry';
import { boundsOf, distanceToRing, isInRing, signedAreaOf, type Ring } from './ring';
import { heightInTile, type CityTile, type FlatLine, type TileGrid } from './tile';

export interface WaterArea {
  outer: Ring;
  /** Islands */
  holes: Ring[];
  /** Height of the surface */
  level: number;
}

export interface Shore {
  x: number;
  z: number;
  /** Direction into the water */
  nx: number;
  nz: number;
  /** Direction along the shore */
  tx: number;
  tz: number;
  distance: number;
  level: number;
  area: WaterArea;
}

type Place = Ring[number];

/** Corners of two parts of the same pond lie this close together */
const SAME_CORNER_M = 1.5;
const DEPTH_M = 0.8;
/** The shore rises at least to just below the surface */
const BELOW_SURFACE_M = 0.15;
const SHORE_M = 6;

const toRing = ({ cx, cz }: CityTile, line: FlatLine): Ring =>
  Array.from({ length: line.length / 2 }, (_, index) => [
    cx + (line[index * 2] ?? 0) / 100,
    cz + (line[index * 2 + 1] ?? 0) / 100,
  ]);

export const isInWater = ({ outer, holes }: WaterArea, x: number, z: number): boolean =>
  isInRing(outer, x, z) && !holes.some((hole) => isInRing(hole, x, z));

/** Farthest distance between the outline and the ends of a stretch that replaces a part of it */
const BEND_REACH_M = 2;

/** Side of the ring and place on it that are nearest to a point */
function locateOn(ring: Ring, [x, z]: Place): { side: number; share: number; distance: number } {
  let nearest = { side: 0, share: 0, distance: Infinity };
  ring.forEach(([fromX, fromZ], side) => {
    const [toX, toZ] = ring[(side + 1) % ring.length] ?? [fromX, fromZ];
    const [dx, dz] = [toX - fromX, toZ - fromZ];
    const along = ((x - fromX) * dx + (z - fromZ) * dz) / (dx * dx + dz * dz || 1);
    const share = Math.max(0, Math.min(1, along));
    const distance = Math.hypot(fromX + dx * share - x, fromZ + dz * share - z);
    if (distance < nearest.distance) nearest = { side, share, distance };
  });
  return nearest;
}

/** Replaces the shorter way between both ends of `stretch` by it. Other outlines stay as they are. */
export function bendShore(ring: Ring, stretch: Ring): Ring {
  const [first, last] = [stretch[0], stretch.at(-1)];
  if (!first || !last) return ring;
  const [start, end] = [locateOn(ring, first), locateOn(ring, last)];
  if (Math.max(start.distance, end.distance) > BEND_REACH_M) return ring;
  const isForward = start.side < end.side || (start.side === end.side && start.share <= end.share);
  const [low, high, line] = isForward ? [start, end, stretch] : [end, start, [...stretch].reverse()];
  const inside = [...line, ...ring.slice(high.side + 1), ...ring.slice(0, low.side + 1)];
  const outside = [...ring.slice(low.side + 1, high.side + 1), ...[...line].reverse()];
  const change = (other: Ring) => Math.abs(Math.abs(signedAreaOf(other)) - Math.abs(signedAreaOf(ring)));
  return outside.length < 3 || change(inside) <= change(outside) ? inside : outside;
}

/** Remembers the level of every pond, so that its parts in neighbouring tiles have the same one. */
export class WaterLevels {
  readonly #known: { corners: Ring; level: number }[] = [];
  readonly #bends: readonly Ring[];

  constructor(bends: readonly Ring[] = []) {
    this.#bends = bends;
  }

  /** All water of a tile. Its ground has to be as it was read from the file. */
  findIn(tile: CityTile, grid: TileGrid): WaterArea[] {
    return tile.areas.flatMap(([kind, lines]) => {
      if (kind !== 'water') return [];
      const rings = lines.map((line) => toRing(tile, line)).filter(({ length }) => length > 2);
      const [outer, ...others] = rings.sort(
        (first, second) => Math.abs(signedAreaOf(second)) - Math.abs(signedAreaOf(first)),
      );
      if (!outer) return [];
      const holes = others.filter(([corner]) => corner && isInRing(outer, ...corner));
      const lowest = Math.min(1e9, ...outer.map(([x, z]) => heightInTile(tile, grid, x, z)));
      return [{ outer: this.#bends.reduce(bendShore, outer), holes, level: this.#levelOf(outer, lowest) }];
    });
  }

  #levelOf(outer: Ring, lowest: number): number {
    const isNear = ([x, z]: Ring[number], [otherX, otherZ]: Ring[number]) =>
      Math.abs(otherX - x) < SAME_CORNER_M && Math.abs(otherZ - z) < SAME_CORNER_M;
    const pond = this.#known.find(({ corners }) =>
      outer.some((corner) => corners.some((other) => isNear(corner, other))),
    );
    if (!pond) {
      this.#known.push({ corners: outer, level: lowest });
      return lowest;
    }
    pond.corners = [...pond.corners, ...outer];
    return pond.level;
  }
}

/** Lowers the ground below the water and raises the shore where it would lie below the surface. */
export function digWater(tile: CityTile, grid: TileGrid, area: WaterArea): void {
  const { ground } = tile;
  const { minX, maxX, minZ, maxZ } = boundsOf(area.outer, SHORE_M + 1);
  for (let index = 0; index < ground.length; index++) {
    const x = tile.x0 + (index % grid.pointsPerSide) * grid.step;
    const z = tile.z0 + Math.floor(index / grid.pointsPerSide) * grid.step;
    if (x < minX || x > maxX || z < minZ || z > maxZ) continue;
    const height = (ground[index] ?? 0) / 100;
    const shore = area.level - BELOW_SURFACE_M;
    if (isInWater(area, x, z)) ground[index] = Math.round(Math.min(height, area.level - DEPTH_M) * 100);
    else if (height < shore && distanceToRing(area.outer, x, z) < SHORE_M)
      ground[index] = Math.round(shore * 100);
  }
}

/** Nearest place on any shore of a tile. */
export function findShore(areas: readonly WaterArea[], x: number, z: number, reach: number): Shore | null {
  let nearest: Shore | null = null;
  for (const area of areas)
    for (const [index, to] of area.outer.entries()) {
      const shore = shoreOf(area, area.outer.at(index - 1) ?? to, to, [x, z]);
      if (shore.distance < (nearest?.distance ?? reach)) nearest = shore;
    }
  return nearest;
}

/** Place on one side of a pond that is nearest to `from`. */
function shoreOf(area: WaterArea, [startX, startZ]: Place, [endX, endZ]: Place, from: Place): Shore {
  const [dx, dz] = [endX - startX, endZ - startZ];
  const length = Math.hypot(dx, dz) || 1;
  const along = ((from[0] - startX) * dx + (from[1] - startZ) * dz) / (length * length);
  const share = Math.max(0, Math.min(1, along));
  const [x, z] = [startX + dx * share, startZ + dz * share];
  let [nx, nz] = [-dz / length, dx / length];
  if (!isInRing(area.outer, x + nx * 1.5, z + nz * 1.5)) [nx, nz] = [-nx, -nz];
  return {
    x,
    z,
    nx,
    nz,
    tx: dx / length,
    tz: dz / length,
    distance: Math.hypot(x - from[0], z - from[1]),
    level: area.level,
    area,
  };
}

/** Landing stage or raft, a turned rectangle above the water that can be walked on */
export interface Stage {
  frame: LineFrame;
  halfLength: number;
  halfWidth: number;
  height: number;
}

export const isOnStage = ({ frame, halfLength, halfWidth }: Stage, x: number, z: number): boolean =>
  Math.abs(frame.alongOf(x, z)) < halfLength && Math.abs(frame.acrossOf(x, z)) < halfWidth;
