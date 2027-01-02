// Levels the ground in the stadium and swaps the obstacles of the measured house for own ones
import { Matrix4, type InstancedMesh, type Mesh } from 'three';
import type { DistrictTile, Solid } from '../place-kit/district-tile';
import { GATES, HA, HB, Y0, toPitch, toWorld, type Plan, type Spot } from './plan';

export const HOUSE = '9094091';

/** What a tile of the districts holds beyond its houses */
export type StadiumTile = DistrictTile & {
  z0: number;
  ground: ArrayLike<number> & Record<number, number>;
  floor?: Mesh;
  trees: [number, number, ...number[]][];
  leaves?: Record<string, InstancedMesh>;
  houses: (DistrictTile['houses'][number] & { f: unknown[] })[];
};

export interface Grid {
  step: number;
  n: number;
}

const isNear = (along: number, value: number): boolean => Math.abs(along) <= 90 && Math.abs(value) <= 68;
const isAnnex = (along2: number, value2: number): boolean =>
  along2 >= -145 && along2 <= -80 && value2 >= -65 && value2 <= 18;

/** How much a point is levelled: 1 fully, 0 not at all */
function weightAt(along3: number, value3: number): number {
  if (Math.abs(along3) <= HA + 5 && Math.abs(value3) <= HB + 5) return 1;
  let deep = 0;
  for (const base of GATES)
    if (along3 * base.s > HA - 6 && value3 >= base.a - 3.5 && value3 <= base.b + 3.5) {
      const fourth = along3 * base.s;
      deep = fourth <= 92 ? 1 : Math.max(0, 1 - (fourth - 92) / 20);
    }
  return deep;
}

/** Levels pitch and players' tunnel so that one can walk there */
export function flatten(tile: StadiumTile, { step, n }: Grid): void {
  let isChanged = false;
  const pos = tile.floor?.geometry.attributes.position;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [along4, value4] = toPitch(tile.x0 + i * step, tile.z0 + j * step);
      if (Math.abs(along4) > 150 || Math.abs(value4) > 80) continue;
      const deep2 = weightAt(along4, value4);
      if (!deep2) continue;
      const step2 = j * n + i;
      const rise = (tile.ground[step2] ?? 0) / 100;
      tile.ground[step2] = Math.round((Y0 + (rise - Y0) * (1 - deep2)) * 100);
      isChanged = true;
      pos?.setY(step2, (tile.ground[step2] ?? 0) / 100);
    }
  if (isChanged) refresh(tile);
}

function refresh(tile: StadiumTile): void {
  const geometry = tile.floor?.geometry;
  const pos = geometry?.attributes.position;
  if (!pos) return;
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

function middleOf(solid: Solid): [number, number] {
  const radius = solid[4];
  let x = 0;
  let z = 0;
  const material = radius.length / 2;
  for (let i = 0; i < radius.length; i += 2) {
    x += radius[i] ?? 0;
    z += radius[i + 1] ?? 0;
  }
  return toPitch(x / material, z / material);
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
    const [along5, value5] = middleOf(solid);
    return (
      (Math.abs(along5) <= 100 && Math.abs(value5) <= 70) ||
      (along5 >= -142 && along5 <= -82 && value5 >= -63 && value5 <= 16)
    );
  };
  // Narrow triangles of a neighbour before the gate
  const isBeforeGate = (solid: Solid): boolean => {
    const [along6, value6] = middleOf(solid);
    return along6 > 82 && along6 < 135 && Math.abs(value6) <= 22;
  };
  tile.solids = tile.solids.filter(
    (second, step3) =>
      !(
        own.some(([first, third]) => step3 >= first && step3 < third) ||
        (step3 >= index && isInBox(second)) ||
        isBeforeGate(second)
      ),
  );
}

function addOutline(tile: StadiumTile, radius2: number[]): void {
  const xs = radius2.filter((_, i) => !(i & 1));
  const zs = radius2.filter((_, i) => i & 1);
  tile.solids.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), radius2]);
}

function addStandSolids(tile: StadiumTile, plan: Plan, isMain: (i: number) => boolean): void {
  const { inner, outline, count } = plan;
  const innerAt = (i: number): Spot => inner[i] ?? [0, 0];
  const out = (i: number, floor2: number): [number, number] => {
    const [first2, second2] = innerAt(i);
    const [third2, fourth2] = outline[i] ?? [0, 0, 0];
    return toWorld(first2 + (third2 - first2) * floor2, second2 + (fourth2 - second2) * floor2);
  };
  for (let i = 0; i < count; i++) {
    if (plan.gateAt.has(i)) continue;
    const step4 = (i + 1) % count;
    const floor3 = isMain(i) ? 1 : 0.93;
    addOutline(tile, [
      ...out(i, floor3),
      ...out(step4, floor3),
      ...toWorld(...innerAt(step4)),
      ...toWorld(...innerAt(i)),
    ]);
  }
  addOutline(tile, [...toWorld(-140, -61), ...toWorld(-86, -61), ...toWorld(-86, 14), ...toWorld(-140, 14)]);
}

function clearGreen(tile: StadiumTile): void {
  tile.trunks = tile.trunks.filter(([x, z]) => {
    const [along7, value7] = toPitch(x, z);
    return !(isNear(along7, value7) || isAnnex(along7, value7));
  });
  const { leaves } = tile;
  if (!leaves) return;
  const none = new Matrix4().makeScale(0, 0, 0);
  tile.trees.forEach(([first3, second3], i) => {
    const [along8, value8] = toPitch(tile.cx + first3 / 100, tile.cz + second3 / 100);
    if (!(isNear(along8, value8) || isAnnex(along8, value8))) return;
    for (const options of Object.values(leaves)) {
      options.setMatrixAt(i, none);
      options.instanceMatrix.needsUpdate = true;
    }
  });
}

export function changeSolids(tile: StadiumTile, plan: Plan, isMain: (i: number) => boolean): void {
  removeOld(tile);
  addStandSolids(tile, plan, isMain);
  clearGreen(tile);
}
