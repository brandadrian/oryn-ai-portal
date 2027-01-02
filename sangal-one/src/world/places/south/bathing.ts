import type { SouthBathingContent } from '../../../content/schemas/south';
import { placeAt, type SouthSite } from './site';
import type { Shore, WaterArea } from './south-tile';

type Pair = readonly [number, number];

const BOARD = 0xa8a194;
const POST = 0x5e4630;
const RAIL = 0x6d5238;
const FLOAT_BLUE = 0x2f5f8f;
const BENCH_WOOD = 0x7b5b3d;
const IRON = 0x3a3d3f;
const REED_COLORS = [0x8a8f4a, 0xa59a52, 0x6f8340, 0x9aa35a];
const SHORE_SEARCH_M = 60;
const RAFT_DISTANCES_M = [30, 24, 18];
const BENCH_SIDES_M = [-9, 9];
const SPOT_CLEARANCE_M = 9;
const DECK_LIFT_M = 0.07;

interface Jetty {
  /** End on land */
  from: Pair;
  turn: number;
  length: number;
  width: number;
  /** Height of the boards */
  deck: number;
}

/** Jetty on posts with a cross piece at its end */
function drawJetty(site: SouthSite, { from: [x, z], turn, length, width, deck }: Jetty): void {
  const place = placeAt(site, x, z, turn);
  const half = length / 2;
  place.box([half, deck, 0], [length, 0.14, width], BOARD);
  for (let along2 = 0.5; along2 < length; along2 += 0.7)
    place.box([along2, deck + 0.08, 0], [0.05, 0.03, width + 0.02], 0x7d776b);
  for (let along3 = 0; along3 <= length; along3 += 2.4)
    for (const side of [-1, 1]) {
      place.box([along3, deck - 0.9, side * (width / 2 - 0.12)], [0.16, 2.2, 0.16], POST);
      if (along3 > 0) place.box([along3, deck + 0.5, side * (width / 2 - 0.05)], [0.1, 0.9, 0.1], RAIL);
    }
  for (const side of [-1, 1])
    place.box([half, deck + 0.95, side * (width / 2 - 0.05)], [length, 0.07, 0.07], RAIL);
  place.box([length, deck, 0], [width + 3.5, 0.14, 2.6], BOARD, 0, Math.PI / 2);
  place.box([length + 0.3, deck, 0], [0.16, 0.1, 4], 0x8a6d49);
  const middle = place.at(half, 0, 0);
  site.water.addDeck(site.tile, [middle[0], middle[2]], [half, width / 2], turn, deck + DECK_LIFT_M);
  const end = place.at(length, 0, 0);
  site.water.addDeck(
    site.tile,
    [end[0], end[2]],
    [width / 2 + 1.75, 1.3],
    turn + Math.PI / 2,
    deck + DECK_LIFT_M,
  );
}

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

function drawTowel(site: SouthSite, [x, z]: Pair, turn: number, color: number): void {
  const y = site.tools.groundAt(x, z);
  placeAt(site, x, z, turn).box([0, y + 0.025, 0], [1.7, 0.04, 0.85], color);
}

/** Wooden bench on two iron feet, also on the church square */
export function drawBench(site: SouthSite, [x, z]: Pair, turn: number): void {
  const place = placeAt(site, x, z, turn);
  const y = site.tools.groundAt(x, z);
  place.box([0, y + 0.46, 0], [1.7, 0.07, 0.42], BENCH_WOOD);
  place.box([0, y + 0.75, -0.2], [1.7, 0.3, 0.05], BENCH_WOOD);
  for (const side of [-1, 1]) place.box([side * 0.7, y + 0.23, 0], [0.07, 0.46, 0.4], IRON);
}

/** Reeds along the shore, every `spacing` metres, not near the bathing spots */
export function drawReeds(site: SouthSite, water: WaterArea, spacing: number, spots: readonly Pair[]): void {
  const { random } = site.tools;
  const corners = water.outer;
  let total = 0;
  const edges: [Pair, Pair, number][] = [];
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const from = corners[j] ?? [0, 0];
    const to = corners[i] ?? [0, 0];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    edges.push([from, to, length]);
    total += length;
  }
  const count = Math.round(total / spacing);
  for (let third = 0; third < count; third++) {
    const distance = ((third + random()) * total) / count;
    let start = 0;
    for (const [from, to, length] of edges) {
      if (distance <= start + length) {
        const share = (distance - start) / length;
        const x = from[0] + (to[0] - from[0]) * share;
        const z = from[1] + (to[1] - from[1]) * share;
        if (!spots.some(([first3, second2]) => Math.hypot(first3 - x, second2 - z) < SPOT_CLEARANCE_M))
          drawReedTuft(site, [x, z], water.level);
        break;
      }
      start += length;
    }
  }
}

function drawReedTuft(site: SouthSite, [x0, z0]: Pair, level: number): void {
  const { random } = site.tools;
  for (let item = 0; item < 5; item++) {
    const x = x0 + (random() - 0.5) * 1.8;
    const z = z0 + (random() - 0.5) * 1.8;
    const height = 1.1 + random() * 1.1;
    const lean = (random() - 0.5) * 0.3;
    site.batch.part(
      'part',
      [x, level + height / 2 - 0.2, z],
      [0.05, height, 0.05],
      [random() * 3, lean],
      REED_COLORS[item % 4],
    );
  }
}

/** Bathing spot near the shore: jetty, raft, towels on the meadow, benches */
export function drawBathingSpot(
  site: SouthSite,
  { at: [x, z], hasJetty }: SouthBathingContent['spots'][string][number],
  towelColors: readonly number[],
): Shore | null {
  const shore = site.water.shoreNear(site.tile, x, z, SHORE_SEARCH_M);
  if (!shore) return null;
  const { random } = site.tools;
  const turn = Math.atan2(-shore.nz, shore.nx);
  const { nx, nz, tx, tz } = shore;
  if (hasJetty)
    drawJetty(site, {
      from: [shore.x - nx * 1.2, shore.z - nz * 1.2],
      turn,
      length: 9 + 1.2,
      width: 1.9,
      deck: shore.level + 0.42,
    });
  for (const distance of RAFT_DISTANCES_M) {
    const raft: Pair = [shore.x + nx * distance, shore.z + nz * distance];
    if (site.water.isInside(shore.area, raft[0], raft[1], 6)) {
      site.water.addRaft(site.tile, raft);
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
