import type { Position } from '../../../shared/geometry';
import { platformTop } from './platform-slab-view';
import { isUnderRoof } from './platform-roofs';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';
import { HALL } from './train-hall';

const DARK_METAL = 0x4a5054;
const ROD_M = 0.05;
const POST_M = 0.09;

/** Signs hang from the roof or the ceiling of the hall. Where neither is above them, they stand on a post */
export function holdSign(
  site: StationSite,
  look: StationLook,
  [along, across]: readonly [number, number],
  { top, toRoof = 1 }: { top: number; toRoof?: number },
): void {
  const at = (y: number): Position => site.grid.position(along, across, y);
  const isInHall = along > HALL.from && along < HALL.to && across > HALL.near && across < HALL.far;
  if (isUnderRoof(along, across)) site.rod(at(top), at(top + toRoof), ROD_M, DARK_METAL);
  else if (isInHall) site.rod(at(top), at(HALL.ceiling), ROD_M, DARK_METAL);
  else site.rod(at(platformTop(site, look, [along, across])), at(top), POST_M, DARK_METAL);
}
