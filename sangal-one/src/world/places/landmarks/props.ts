import type { ParkBenchContent, PropContent } from '../../../content/schemas/landmarks';
import { LineFrame } from '../../../shared/geometry';
import { hexNumber } from '../place-kit/house-looks';
import { tileKeyAt } from '../place-kit/place-surface';
import type { Obstacles } from './obstacles';
import type { Site } from './site';
import type { LandmarksContent } from '../../../content/schemas/landmarks';

const WOOD = 0x8a6a48;
const IRON = 0x3c4144;
const BENCH = { length: 1.9, radius: 0.5 } as const;

/** Draws a part with its middle at the place, `up` from the ground. Boxes of the kit begin at their front. */
function drawCentred(
  site: Site,
  { kind, color, size, turn }: Pick<PropContent, 'kind' | 'size' | 'turn'> & { color: number },
  [x, up, z]: readonly [number, number, number],
): void {
  const ahead = kind === 'part' ? size[2] / 2 : 0;
  site.batch.part(
    kind,
    [x + Math.sin(turn) * ahead, site.tools.groundAt(x, z) + up, z + Math.cos(turn) * ahead],
    size,
    turn,
    color,
  );
}

function drawBench(site: Site, { x, z, turn }: ParkBenchContent): void {
  const { length, radius } = BENCH;
  const part = (size: PropContent['size'], along: number, up: number, out: number, color: number): void => {
    const atX = x + along * Math.cos(turn) + out * Math.sin(turn);
    const atZ = z - along * Math.sin(turn) + out * Math.cos(turn);
    drawCentred(site, { kind: 'part', size, turn, color }, [atX, up, atZ]);
  };
  part([length, 0.07, 0.45], 0, 0.45, 0, WOOD);
  part([length, 0.35, 0.06], 0, 0.75, -0.24, WOOD);
  for (const side of [-0.7, 0.7]) part([0.07, 0.45, 0.42], side, 0.22, 0, IRON);
  site.tile.trunks.push([x, z, radius]);
}

interface Furniture {
  /** Any place on the tile */
  at: { x: number; z: number };
  props: PropContent[];
  benches: ParkBenchContent[];
}

/** Sorts everything to the tile on which it stands */
export function furniturePerTile({ props, parkBenches }: Pick<LandmarksContent, 'props' | 'parkBenches'>) {
  const tiles = new Map<string, Furniture>();
  const at = (x: number, z: number): Furniture => {
    const key = tileKeyAt(x, z);
    const known = tiles.get(key) ?? { at: { x, z }, props: [], benches: [] };
    tiles.set(key, known);
    return known;
  };
  for (const prop of props)
    for (const spot of prop.spots) at(spot[0], spot[2]).props.push({ ...prop, spots: [spot] });
  for (const bench of parkBenches) at(bench.x, bench.z).benches.push(bench);
  return tiles;
}

export function drawFurniture(site: Site, { props, benches }: Furniture): void {
  for (const { color, solidM, spots, ...part } of props)
    for (const spot of spots) {
      drawCentred(site, { ...part, color: hexNumber(color) }, spot);
      if (solidM) site.tile.trunks.push([spot[0], spot[2], solidM]);
    }
  for (const bench of benches) drawBench(site, bench);
}

/** Straight pieces above the ground or the water that can be walked on */
export const footbridgeStages = (bridges: LandmarksContent['footbridges']): Obstacles => ({
  stages: bridges.map(({ from, to, halfWidthM, height }) => {
    const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    return {
      frame: LineFrame.between({ x, z }, { x: to[0], z: to[1] }),
      halfLength: Math.hypot(to[0] - from[0], to[1] - from[1]) / 2,
      halfWidth: halfWidthM,
      height,
    };
  }),
  solids: [],
});
