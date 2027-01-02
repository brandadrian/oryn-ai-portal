import type { Position } from '../../../shared/geometry';
import type { StationSite } from './station-site';

const HALF_M = 0.19;
const BAR_M = 0.075;
const FIELD_M = 0.75;
const PAD = 0x9a968d;

/** Mast of four corner bars with crossing flats in between, on a foot of concrete */
export function drawLatticeMast(
  site: StationSite,
  [along, across]: readonly [number, number],
  height: number,
  color: number,
): void {
  const [x, z] = site.grid.spot(along, across);
  if (!site.isMine(x, z)) return;
  const ground = site.groundAt(x, z);
  const at = (aside: number, out: number, y: number): Position =>
    site.grid.position(along + aside, across + out, ground + y);
  const { turn } = site.grid;
  for (const aside of [-HALF_M, HALF_M])
    for (const out of [-HALF_M, HALF_M])
      site.part('stBox', at(aside, out, height / 2), [BAR_M, height, BAR_M], turn, color);
  site.part('stBox', at(0, 0, 0.1), [0.8, 0.9, 0.8], turn, PAD);
  if (!site.grid.isInOpening(x, z, HALF_M)) site.addObstacle(x, z, HALF_M + 0.15);
  site.later(() => {
    for (let low = 0.6, side = 1; low < height - 0.2; low += FIELD_M, side = -side) {
      const high = Math.min(low + FIELD_M, height);
      for (const out of [-HALF_M, HALF_M]) {
        site.rod(at(-side * HALF_M, out, low), at(side * HALF_M, out, high), 0.035, color);
        site.rod(at(out, side * HALF_M, low), at(out, -side * HALF_M, high), 0.035, color);
      }
    }
  });
}
