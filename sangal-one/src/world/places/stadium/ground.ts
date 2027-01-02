// Levels the ground in the stadium and swaps the obstacles of the measured house for own ones
import { Matrix4, type InstancedMesh, type Mesh } from 'three';
import type { DistrictTile, Solid } from '../place-kit/district-tile';
import { GATES, HA, HB, Y0, toPitch, toWorld, type Plan, type Spot } from './plan';

export const HOUSE = '9094091';

/** What a tile of the districts holds beyond its houses */
export type StadiumTile = DistrictTile & {
  z0: number;
  ground: ArrayLike<number> & { [index: number]: number };
  floor?: Mesh;
  trees: [number, number, ...number[]][];
  leaves?: Record<string, InstancedMesh>;
  houses: (DistrictTile['houses'][number] & { f: unknown[] })[];
};

export interface Grid {
  step: number;
  n: number;
}

const isNear = (u: number, v: number): boolean => Math.abs(u) <= 90 && Math.abs(v) <= 68;
const isAnnex = (u: number, v: number): boolean => u >= -145 && u <= -80 && v >= -65 && v <= 18;

/** How much a point is levelled: 1 fully, 0 not at all */
function weightAt(u: number, v: number): number {
  if (Math.abs(u) <= HA + 5 && Math.abs(v) <= HB + 5) return 1;
  let w = 0;
  for (const g of GATES)
    if (u * g.s > HA - 6 && v >= g.a - 3.5 && v <= g.b + 3.5) {
      const d = u * g.s;
      w = d <= 92 ? 1 : Math.max(0, 1 - (d - 92) / 20);
    }
  return w;
}

/** Levels pitch and players' tunnel so that one can walk there */
export function flatten(tile: StadiumTile, { step, n }: Grid): void {
  let isChanged = false;
  const geometry = tile.floor?.geometry;
  const pos = geometry?.attributes['position'];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [u, v] = toPitch(tile.x0 + i * step, tile.z0 + j * step);
      if (Math.abs(u) > 150 || Math.abs(v) > 80) continue;
      const w = weightAt(u, v);
      if (!w) continue;
      const k = j * n + i;
      const h = (tile.ground[k] ?? 0) / 100;
      tile.ground[k] = Math.round((Y0 + (h - Y0) * (1 - w)) * 100);
      isChanged = true;
      pos?.setY(k, (tile.ground[k] ?? 0) / 100);
    }
  if (isChanged && pos) {
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
}

function middleOf(solid: Solid): [number, number] {
  const r = solid[4];
  let x = 0;
  let z = 0;
  const m = r.length / 2;
  for (let i = 0; i < r.length; i += 2) {
    x += r[i] ?? 0;
    z += r[i + 1] ?? 0;
  }
  return toPitch(x / m, z / m);
}

/** Outlines of the measured house by its number, and the obstacles of other tiles by their place */
function removeOld(tile: StadiumTile): void {
  let index = 0;
  const own: [number, number][] = [];
  for (const house of tile.houses) {
    if (String(house.id) === HOUSE) own.push([index, index + house.f.length]);
    index += house.f.length;
  }
  const isInBox = (solid: Solid): boolean => {
    const [u, v] = middleOf(solid);
    return (Math.abs(u) <= 100 && Math.abs(v) <= 70) || (u >= -142 && u <= -82 && v >= -63 && v <= 16);
  };
  // Narrow triangles of a neighbour before the gate
  const isBeforeGate = (solid: Solid): boolean => {
    const [u, v] = middleOf(solid);
    return u > 82 && u < 135 && Math.abs(v) <= 22;
  };
  tile.solids = tile.solids.filter(
    (b, k) => !(own.some(([a, c]) => k >= a && k < c) || (k >= index && isInBox(b)) || isBeforeGate(b)),
  );
}

function addOutline(tile: StadiumTile, r: number[]): void {
  const xs = r.filter((_, i) => !(i & 1));
  const zs = r.filter((_, i) => i & 1);
  tile.solids.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), r]);
}

function addStandSolids(tile: StadiumTile, plan: Plan, isMain: (i: number) => boolean): void {
  const { inner, outline, count } = plan;
  const innerAt = (i: number): Spot => inner[i] ?? [0, 0];
  const out = (i: number, f: number): [number, number] => {
    const [a, b] = innerAt(i);
    const [c, d] = outline[i] ?? [0, 0, 0];
    return toWorld(a + (c - a) * f, b + (d - b) * f);
  };
  for (let i = 0; i < count; i++) {
    if (plan.gateAt.has(i)) continue;
    const k = (i + 1) % count;
    const f = isMain(i) ? 1 : 0.93;
    addOutline(tile, [...out(i, f), ...out(k, f), ...toWorld(...innerAt(k)), ...toWorld(...innerAt(i))]);
  }
  addOutline(tile, [...toWorld(-140, -61), ...toWorld(-86, -61), ...toWorld(-86, 14), ...toWorld(-140, 14)]);
}

function clearGreen(tile: StadiumTile): void {
  tile.trunks = tile.trunks.filter(([x, z]) => {
    const [u, v] = toPitch(x, z);
    return !(isNear(u, v) || isAnnex(u, v));
  });
  const { leaves } = tile;
  if (!leaves) return;
  const none = new Matrix4().makeScale(0, 0, 0);
  tile.trees.forEach(([a, b], i) => {
    const [u, v] = toPitch(tile.cx + a / 100, tile.cz + b / 100);
    if (!(isNear(u, v) || isAnnex(u, v))) return;
    for (const o of Object.values(leaves)) {
      o.setMatrixAt(i, none);
      o.instanceMatrix.needsUpdate = true;
    }
  });
}

export function changeSolids(tile: StadiumTile, plan: Plan, isMain: (i: number) => boolean): void {
  removeOld(tile);
  addStandSolids(tile, plan, isMain);
  clearGreen(tile);
}
