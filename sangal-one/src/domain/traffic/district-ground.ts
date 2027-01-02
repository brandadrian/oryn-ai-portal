// Free space outside the old town, from the houses and trees of the loaded tiles, at most 3 m
import { isInOutline } from '../../shared/geometry';

/** [west, east, north, south, outline as x, z, x, z, …] */
export type Solid = readonly [number, number, number, number, ArrayLike<number>];

export interface District {
  key: string;
  i: number;
  j: number;
  cx: number;
  cz: number;
  /** Heights of the ground, missing while the tile is not loaded */
  ground?: ArrayLike<number> | null;
  solids: readonly Solid[];
  /** Trees, lamps and parked cars: [x, z, radius] */
  trunks: [number, number, number][];
  /** [name, kind, bridge, one way, points in cm from the middle of the tile] */
  roads: readonly (readonly [string, string, unknown, unknown, readonly number[]])[];
}

export interface DistrictMap {
  tileAt: (key: string) => District | undefined;
  keyAt: (x: number, z: number) => string;
}

/** Distance from (x, z) to the line [x1, z1, x2, z2]; more numbers after these four are left alone */
export type Line = readonly [number, number, number, number, ...unknown[]];

export function lineGap(line: Line, x: number, z: number): number {
  const [x1, z1, x2, z2] = line;
  const alongX = x2 - x1;
  const alongZ = z2 - z1;
  const share = Math.max(
    0,
    Math.min(1, ((x - x1) * alongX + (z - z1) * alongZ) / (alongX * alongX + alongZ * alongZ || 1)),
  );
  return Math.hypot(x1 + alongX * share - x, z1 + alongZ * share - z);
}

function gapToSolids(tile: District, x: number, z: number, most: number): number {
  let best = most;
  for (const solid of tile.solids) {
    const [west, east, north, south, ring] = solid;
    if (x < west - best || x > east + best || z < north - best || z > south + best) continue;
    if (isInOutline(ring, x, z)) return 0;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
      best = Math.min(best, lineGap([ring[j] ?? 0, ring[j + 1] ?? 0, ring[i] ?? 0, ring[i + 1] ?? 0], x, z));
  }
  return best;
}

function gapToTrunks(tile: District, x: number, z: number, most: number): number {
  let best = most;
  for (const [across, width, step] of tile.trunks)
    if (Math.abs(across - x) < best + step && Math.abs(width - z) < best + step)
      best = Math.min(best, Math.hypot(across - x, width - z) - step);
  return best;
}

/** 0 inside a house and where no tile is loaded, otherwise the free space up to 3 m */
export function districtGap(map: DistrictMap, x: number, z: number): number {
  let best = 3;
  const keys = new Set<string>();
  for (const i of [-3, 3]) for (const j of [-3, 3]) keys.add(map.keyAt(x + i, z + j));
  for (const key of keys) {
    const tile = map.tileAt(key);
    if (!tile?.ground) {
      if (key === map.keyAt(x, z)) return 0;
      continue;
    }
    best = gapToSolids(tile, x, z, best);
    if (best === 0) return 0;
    best = gapToTrunks(tile, x, z, best);
    if (best <= 0) return 0;
  }
  return best;
}
