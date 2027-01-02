import type { Point, Position } from '../../../../shared/geometry';
import { archCurve } from './arch-shapes';
import type { MarketMaterials } from './market-materials';
import { carve, type MarketSite } from './market-site';

const START = [140.35, 100.17] as const;
const END = [152.36, 107.4] as const;
const LENGTH = Math.hypot(END[0] - START[0], END[1] - START[1]);
const ALONG = [(END[0] - START[0]) / LENGTH, (END[1] - START[1]) / LENGTH] as const;
const HEDGE_GREEN = [0x3f6b2e, 0x4d7a35, 0x35592a] as const;

/** Place `distance` along the passage from `origin` and `across` to its side */
function beside(
  [fromX, fromZ]: readonly [number, number],
  distance: number,
  across: number,
): [number, number] {
  const [dx, dz] = ALONG;
  return [fromX + dx * distance - dz * across, fromZ + dz * distance + dx * across];
}

/** Clears the footprints so that the player can walk through */
function clearPassage(site: MarketSite): void {
  const { area, foot } = site.city.footprints();
  for (let distance = -1.2; distance < LENGTH + 1; distance += 0.1)
    for (let across = -1.3; across < 1.31; across += 0.1) {
      const [x, z] = beside(START, distance, across);
      const i = Math.floor((x - (area[0] ?? 0)) * 4);
      const j = Math.floor((z - (area[2] ?? 0)) * 4);
      foot.grid[j * foot.w + i] = 0;
    }
}

/** A pointed vault instead of the flat ceiling */
function drawVault(site: MarketSite, materials: Pick<MarketMaterials, 'rubble' | 'slateRoof'>): void {
  const [dx, dz] = ALONG;
  const isCeiling = ([x, y, z]: Position): boolean => {
    const distance = (x - START[0]) * dx + (z - START[1]) * dz;
    const across = (z - START[1]) * dx - (x - START[0]) * dz;
    return y > 4.1 && y < 4.3 && distance > -1 && distance < LENGTH + 1 && Math.abs(across) < 2.2;
  };
  for (const material of [site.city.flatRoof, materials.rubble, materials.slateRoof])
    carve(site.batch, material, (corners) => corners.every(isCeiling));
  const curve = archCurve([1.74, 4.16, 6.3], 7);
  const at = (distance: number, [across, y]: [number, number]): Position => {
    const [x, z] = beside(START, distance, across);
    return [x, y, z];
  };
  for (let i = 1; i < curve.length; i++)
    for (let piece = 0; piece < 4; piece++) {
      const before: [number, number] = curve[i - 1] ?? [0, 0];
      const here: [number, number] = curve[i] ?? [0, 0];
      const [near, far] = [(piece * LENGTH) / 4, ((piece + 1) * LENGTH) / 4];
      site.batch.quad(
        site.tools.kit.materials.stoneWall,
        [at(near, before), at(far, before), at(far, here), at(near, here)],
        1.2,
        0.2,
      );
    }
}

function drawSteps(site: MarketSite, turn: number): void {
  const ground = site.tools.groundAt;
  for (let i = 0; i < 27; i++) {
    const distance = 1 + i * 0.55;
    const [x, z] = beside(END, distance, 0);
    const [lowX, lowZ] = beside(END, distance - 0.27, 0);
    const y = Math.max(ground(lowX, lowZ), ground(x, z)) - 0.08;
    site.batch.part('part', [x, y, z], [0.6, 0.34, 3.5], [turn, 0], i % 2 ? 0xa9a69c : 0x9d9a91);
  }
}

/** One stretch of the wall beside the steps with its hedge */
function drawHedgeWall(site: MarketSite, turn: number, side: number, i: number): void {
  const ground = site.tools.groundAt;
  const [dx, dz] = ALONG;
  const [x, z] = beside(END, 1.9 + i * 2.1, side * 2.05);
  const y = ground(x, z);
  site.batch.part('part', [x, y + 0.15, z], [2.16, 1.5, 0.3], [turn, 0], 0xbdb9ae);
  const [hedgeX, hedgeZ] = beside(END, 1.9 + i * 2.1, side * 2.7);
  site.batch.part('part', [hedgeX, y + 0.5, hedgeZ], [2.16, 1.2, 0.8], [turn, 0], 0x3c662c);
  for (let tuft = 0; tuft < 7; tuft++)
    site.lumps.add(
      'karl',
      site.tools.shapes.leaf,
      [
        [
          hedgeX + (tuft - 3) * 0.31 * dx - dz * 0.25 * ((tuft % 3) - 1),
          y + 1.02 + 0.06 * (tuft % 2),
          hedgeZ + (tuft - 3) * 0.31 * dz + dx * 0.25 * ((tuft % 3) - 1),
        ],
        [0.62, 0.42, 0.62],
      ],
      HEDGE_GREEN[(i + tuft) % 3] ?? HEDGE_GREEN[0],
      [tuft],
    );
  if (x < 159) {
    const [nearX, nearZ] = beside(END, 0.9 + i * 2.1, side * 2.05);
    const posts: Point[] = [
      { x, z },
      { x: nearX, z: nearZ },
    ];
    for (const post of posts) site.tools.addObstacle(post, 0.5);
  }
}

function drawGardens(site: MarketSite): void {
  for (const side of [-1, 1]) {
    const at = (distance: number, across: number): Position => {
      const [x, z] = beside(END, distance, side * across);
      return [x, 0.1, z];
    };
    site.batch.quad(
      site.tools.surfaces.grass,
      [at(0.4, 3), at(15.5, 3), at(13.5, side < 0 ? 11 : 10), at(0.4, side < 0 ? 11 : 6)],
      4,
      2,
    );
  }
}

function drawRails(site: MarketSite): void {
  for (const side of [-1, 1]) {
    const top = (distance: number): Position => {
      const [x, z] = beside(END, distance, side * 1.75);
      return [x, site.tools.groundAt(x, z) + 1.05, z];
    };
    site.lumps.rod('karl', [top(1), top(15)], 0.025, 0x3a3f42);
  }
}

/** Vault and floor of the passage, then the steps down to the street between walls with hedges */
export function drawPassage(
  site: MarketSite,
  materials: Pick<MarketMaterials, 'rubble' | 'slateRoof'>,
): void {
  clearPassage(site);
  drawVault(site, materials);
  const [dx, dz] = ALONG;
  const turn = Math.atan2(-dz, dx);
  drawSteps(site, turn);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) drawHedgeWall(site, turn, side, i);
  drawGardens(site);
  drawRails(site);
}
