import type { Position } from '../../../shared/geometry';
import type { Context } from '../../rendering/canvas-texture';
import { drawBoardwalk } from './boardwalk';
import { drawBeam } from './hand-place';
import type { SouthSite } from './site';
import type { RandomFor, SouthTile } from './south-tile';

type Spot = readonly [number, number];
type Meadow = readonly [x: number, z: number, radius: number];

const PATH_KINDS = new Set(['footway', 'steps']);
const MEADOW_SPOTS = ['#4f7a2c', '#8fb04f', '#5f8f38', '#a3a95a'];

/** Seats on the south slope of the Mannenweier */
function drawSeatSteps(site: SouthSite, first: Spot, second: Spot, length: number): void {
  const count = Math.ceil(length / 3);
  for (let step = 0; step < count; step++) {
    const at = (floor: number): Position => {
      const atX = first[0] + (second[0] - first[0]) * floor - 0.75;
      const atZ = first[1] + (second[1] - first[1]) * floor - 1;
      return [atX, site.tools.groundAt(atX, atZ) + 0.18, atZ];
    };
    drawBeam(
      site.batch,
      at(step / count),
      at((step + 1) / count),
      [0.5, 0.42],
      step % 2 ? 0x857b69 : 0x8f8674,
    );
  }
}

const isSeatPath = ([ax, az]: Spot, [bx, bz]: Spot): boolean => {
  const mx = (ax + bx) / 2;
  const mz = (az + bz) / 2;
  return mx > 655 && mx < 735 && mz > 395 && mz < 447 && Math.abs((bz - az) / (bx - ax) + 0.62) < 0.35;
};

function drawPathPiece(site: SouthSite, first2: Spot, second2: Spot, level: number): void {
  const { tile, water } = site;
  const mx = (first2[0] + second2[0]) / 2;
  const mz = (first2[1] + second2[1]) / 2;
  const length2 = Math.hypot(first2[0] - second2[0], first2[1] - second2[1]);
  if (length2 < 4 || Math.abs(mx - tile.cx) > 100 || Math.abs(mz - tile.cz) > 100) return;
  const pond = (tile.water ?? []).find(
    (deep) => Math.abs(deep.level - level) < 1 && water.isInside(deep, mx, mz, 1),
  );
  if (pond) drawBoardwalk(site, [first2, second2], pond.level + 0.42, mx < 680 ? 2.4 : 1.3, mx < 680);
  else if (isSeatPath(first2, second2)) drawSeatSteps(site, first2, second2, length2);
}

/** Jetties that are mapped as ways in the water, and the seats on the slope */
export function drawWalks(site: SouthSite, level: number): void {
  const { tile } = site;
  for (const [, kind, , , point] of tile.roads) {
    if (!PATH_KINDS.has(kind)) continue;
    const item: Spot[] = [];
    for (let i = 0; i < point.length; i += 2)
      item.push([tile.cx + (point[i] ?? 0) / 100, tile.cz + (point[i + 1] ?? 0) / 100]);
    for (let i = 1; i < item.length; i++)
      drawPathPiece(site, item[i - 1] ?? [0, 0], item[i] ?? [0, 0], level);
  }
}

function plant(tile: SouthTile, [x, z]: Spot, [rise, deep2]: Spot): void {
  if (Math.abs(x - tile.cx) < 99 && Math.abs(z - tile.cz) < 99) {
    tile.trees.push([(x - tile.cx) * 100, (z - tile.cz) * 100, rise * 100, deep2 * 100]);
    tile.trunks.push([x, z, (0.16 + rise * 0.017) * 0.8]);
  }
}

/** More forest behind the upper station, bushes instead of high trees in front of the waterfall */
export function changeForest(tile: SouthTile, randomFor: RandomFor): void {
  const radius2 = randomFor(tile.i * 19 + tile.j * 3 + 11);
  if (tile.key === '2,4')
    for (let i = 0; i < 26; i++)
      plant(tile, [170 + radius2() * 46, 512 + radius2() * 25], [11 + radius2() * 7, 2.8 + radius2() * 1.6]);
  if (tile.key === '1,3' || tile.key === '2,3') lowerTrees(tile);
}

function lowerTrees(tile: SouthTile): void {
  for (const item2 of tile.trees) {
    const x = tile.cx + (item2[0] ?? 0) / 100;
    const z = tile.cz + (item2[1] ?? 0) / 100;
    if (x > 43 && x < 82 && z > 274 && z < 312) {
      item2[2] = (item2[2] ?? 0) * 0.42;
      item2[3] = (item2[3] ?? 0) * 0.5;
    }
  }
}

function clipGrass(base: Context, tile: SouthTile): void {
  base.beginPath();
  for (const [kind, rings] of tile.areas)
    if (kind === 'grass' || kind === 'garden')
      for (const item3 of rings) {
        for (let i = 0; i < item3.length; i += 2)
          base.lineTo((item3[i] ?? 0) / 100, (item3[i + 1] ?? 0) / 100);
        base.closePath();
      }
  base.clip('evenodd');
}

/** Lawns for lying in the sun with light spots instead of one even green */
export function paintMeadows(
  base2: Context,
  tile: SouthTile,
  meadows: readonly Meadow[],
  randomFor: RandomFor,
): void {
  if (!meadows.some(([atX2, atZ2, radius]) => Math.hypot(atX2 - tile.cx, atZ2 - tile.cz) < radius + 140))
    return;
  const radius3 = randomFor(tile.i * 77 + tile.j * 13);
  const isNear = (x: number, z: number): boolean =>
    meadows.some(([atX3, atZ3, item4]) => Math.hypot(atX3 - tile.cx - x, atZ3 - tile.cz - z) < item4);
  base2.save();
  clipGrass(base2, tile);
  base2.fillStyle = '#6f9c3f55';
  base2.fillRect(-100, -100, 200, 200);
  for (let i = 0; i < 260; i++) {
    const x = radius3() * 200 - 100;
    const z = radius3() * 200 - 100;
    if (!isNear(x, z)) continue;
    const item5 = 3 + radius3() * 11;
    const color = MEADOW_SPOTS[Math.floor(radius3() * 4)] ?? '';
    const spot = base2.createRadialGradient(x, z, 0, x, z, item5);
    spot.addColorStop(0, `${color}55`);
    spot.addColorStop(1, `${color}00`);
    base2.fillStyle = spot;
    base2.fillRect(x - item5, z - item5, 2 * item5, 2 * item5);
  }
  base2.restore();
}
