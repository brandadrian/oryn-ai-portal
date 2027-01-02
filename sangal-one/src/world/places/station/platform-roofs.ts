import { drawPlatformRoof, type PlatformRoof } from './platform-roof';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

const GREEN = 0x5d6a62;
const GREY = 0x6b7073;

const first = { far: 30.4, color: GREEN, section: 5, level: 29, lamps: [25, 28], hasGutter: true };
/** The roof of platforms 6 and 7 falls to its middle from both sides */
const last = { from: -150, to: -2, color: GREY, section: 4, level: 74.5 };

const ROOFS: PlatformRoof[] = [
  // Platform 1: in front of the hall, and beside it, where the building steps back
  { ...first, from: -124, to: -3, near: 22.8, height: { near: 5.1, far: 4.7 } },
  {
    ...first,
    from: -3,
    to: 30,
    near: 20.5,
    height: { near: 5.1, far: 4.7 },
    columns: { from: 2, to: 30, step: 7, across: 29.8, width: 0.26, hasPipe: true },
  },
  // Platforms 4 and 5: held by the columns of the hall
  {
    from: -124,
    to: -3,
    near: 54.6,
    far: 62.2,
    height: { near: 5.5, far: 4.5 },
    color: GREEN,
    section: 5.5,
    level: 59.5,
    lamps: [56.4, 59.6],
    hasGutter: true,
  },
  { ...last, near: 69.2, far: 72.4, height: { near: 4.6, far: 4.1 }, lamps: [70.4], hasGutter: true },
  {
    ...last,
    near: 72.4,
    far: 75.8,
    height: { near: 4.1, far: 4.6 },
    lamps: [75],
    columns: { from: -146, to: 0, step: 8, across: 74.3, width: 0.22 },
  },
];

/** Signs just beside the edge still hang from the roof */
const EAVES_M = 0.3;

/** One of these roofs is above this place; the hall does not count */
export const isUnderRoof = (along: number, across: number): boolean =>
  ROOFS.some(
    ({ from, to, near, far }) => along > from && along < to && across >= near && across <= far + EAVES_M,
  );

/** Roofs of platforms 1, 4/5 and 6/7; 2/3 lies in the great hall */
export function drawPlatformRoofs(site: StationSite, look: StationLook): void {
  for (const roof of ROOFS) drawPlatformRoof(site, look, roof);
}
