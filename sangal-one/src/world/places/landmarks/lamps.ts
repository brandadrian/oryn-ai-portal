import type { LampContent } from '../../../content/schemas/landmarks';
import { hexNumber } from '../place-kit/house-looks';
import { tileKeyAt } from '../place-kit/place-surface';
import type { Site } from './site';

const MAST_M = 0.14;
const TRUNK_M = 0.15;
const HEAD = [0.9, 0.12, 0.35] as const;

/** Lamps grouped by the tile on which they stand */
export function lampsPerTile(lamps: readonly LampContent[]): LampContent[][] {
  const tiles = new Map<string, LampContent[]>();
  for (const lamp of lamps) {
    const key = tileKeyAt(lamp.x, lamp.z);
    tiles.set(key, [...(tiles.get(key) ?? []), lamp]);
  }
  return [...tiles.values()];
}

/** Plain mast with a flat head, `turn` is the direction of the head */
export function drawLamps({ tile, tools, batch }: Site, lamps: readonly LampContent[]): void {
  for (const { x, z, heightM, turn, color } of lamps) {
    const ground = tools.groundAt(x, z);
    const tone = hexNumber(color);
    batch.part('part', [x, ground + heightM / 2, z], [MAST_M, heightM, MAST_M], turn, tone);
    const [headX, headZ] = [x + (Math.cos(turn) * HEAD[0]) / 2, z - (Math.sin(turn) * HEAD[0]) / 2];
    batch.part('part', [headX, ground + heightM, headZ], HEAD, turn, tone);
    tile.trunks.push([x, z, TRUNK_M]);
  }
}
