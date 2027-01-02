import type { SouthBathingContent } from '../../../content/schemas/south';
import type { Position } from '../../../shared/geometry';
import { drawBeam } from './hand-place';
import { placeAt, type SouthSite } from './site';
import type { Shore } from './south-tile';

type Pair = readonly [number, number];

const BOARD = 0xa8a194;
const RAIL = 0x6d5238;
const FLOAT_BLUE = 0x2f5f8f;
const BENCH_WOOD = 0x7b5b3d;
const IRON = 0x3a3d3f;
const SHORE_SEARCH_M = 60;
const RAFT_DISTANCES_M = [30, 24, 18];
const BENCH_SIDES_M = [-9, 9];

/** Floating raft with a diving board */
function drawRaft(site: SouthSite, [x, z]: Pair, level: number, turn: number): void {
  const place = placeAt(site, x, z, turn);
  place.box([0, level + 0.22, 0], [3.6, 0.12, 3.6], BOARD);
  for (const first of [-1, 1])
    for (const second of [-1, 1]) place.box([first * 1.3, level, second * 1.3], [0.9, 0.45, 0.9], FLOAT_BLUE);
  for (const first2 of [-1, 1]) place.box([first2 * 1.75, level + 0.6, 1.75], [0.07, 0.9, 0.07], 0xe9dfc4);
  place.box([0, level + 0.85, -1.4], [0.5, 0.5, 2], 0x8d3a30);
  place.box([0, level + 0.4, -0.2], [0.3, 0.5, 0.3], RAIL);
}

/** Lies on the slope, from its head to its foot */
function drawTowel(site: SouthSite, [x, z]: Pair, turn: number, color: number): void {
  const [dx, dz] = [Math.cos(turn) * 0.85, -Math.sin(turn) * 0.85];
  const at = (side: number): Position => {
    const [endX, endZ] = [x + side * dx, z + side * dz];
    return [endX, site.tools.groundAt(endX, endZ) + 0.06, endZ];
  };
  drawBeam(site.batch, at(-1), at(1), [0.04, 0.85], color);
}

/** Wooden bench on two iron feet, also on the church square */
export function drawBench(site: SouthSite, [x, z]: Pair, turn: number): void {
  const place = placeAt(site, x, z, turn);
  const y = site.tools.groundAt(x, z);
  place.box([0, y + 0.46, 0], [1.7, 0.07, 0.42], BENCH_WOOD);
  place.box([0, y + 0.75, -0.2], [1.7, 0.3, 0.05], BENCH_WOOD);
  for (const side of [-1, 1]) place.box([side * 0.7, y + 0.23, 0], [0.07, 0.46, 0.4], IRON);
}

/** Bathing spot near the shore: raft, towels on the meadow, benches */
export function drawBathingSpot(
  site: SouthSite,
  { at: [x, z] }: SouthBathingContent['spots'][string][number],
  towelColors: readonly number[],
): Shore | null {
  const shore = site.water.shoreNear(site.tile, x, z, SHORE_SEARCH_M);
  if (!shore) return null;
  const { random } = site.tools;
  const turn = Math.atan2(-shore.nz, shore.nx);
  const { nx, nz, tx, tz } = shore;
  for (const distance of RAFT_DISTANCES_M) {
    const raft: Pair = [shore.x + nx * distance, shore.z + nz * distance];
    if (site.water.isInside(shore.area, raft[0], raft[1], 6)) {
      drawRaft(site, raft, shore.level, turn);
      break;
    }
  }
  for (let i = 0; i < 6; i++) {
    const back = 4 + random() * 9;
    const side = (random() - 0.5) * 16;
    const towel: Pair = [shore.x - nx * back + tx * side, shore.z - nz * back + tz * side];
    drawTowel(site, towel, turn + (random() - 0.5) * 1.2, towelColors[i % towelColors.length] ?? 0);
  }
  for (const side of BENCH_SIDES_M)
    drawBench(site, [shore.x - nx * 3.2 + tx * side, shore.z - nz * 3.2 + tz * side], Math.atan2(nx, nz));
  return shore;
}
