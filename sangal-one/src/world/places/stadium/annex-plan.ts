// The building in the west on its columns, in the frame of the pitch. Measured outline, columns as on the photos
import type { LevelMap } from '../../../domain/levels/level-map';
import { createStrip } from '../../../domain/levels/level-map';
import { toWorld, type Spot } from './plan';
import { STREET_Y, TERRACE_Y } from './terrace-plan';

export const ANNEX_FLOOR_Y = STREET_Y - 0.1;
export const ANNEX = {
  west: -140,
  east: -99,
  north: -61,
  south: 14,
  underside: TERRACE_Y - 0.3,
  columnM: 0.75,
  /** Wall below the terrace, which lies between the building and the stands */
  wall: -101.5,
  courtEast: -88,
  courtSouth: 14.5,
};
const COLUMNS = { inset: 2, everyAlong: 8.6, everyAcross: 9 };

export function annexColumns(): Spot[] {
  const { west, wall, north, south } = ANNEX;
  const { inset, everyAlong, everyAcross } = COLUMNS;
  const places: Spot[] = [];
  for (let along = west + inset; along < wall - 2; along += everyAlong)
    for (let across = north + inset; across < south; across += everyAcross) places.push([along, across]);
  return places;
}

/** Beside the wall the low ground reaches below the terrace, so that no slope sticks out of the wall. */
const LOW_GROUND = { west: -152, north: -57, south: 28, east: -104, eastBesideWall: -93, wallEnd: 11 };

/** Ground below the building, as far as the wall. The height data holds a slope there. */
export function isBelowAnnex([along, across]: Spot): boolean {
  const { west, north, south, east, eastBesideWall, wallEnd } = LOW_GROUND;
  const end = across < wallEnd ? eastBesideWall : east;
  return along > west && along < end && across > north && across < south;
}

/** Closes the gap between the wall and the ground of the terrace. */
export function addAnnexLevels(levels: LevelMap): void {
  const middle = (ANNEX.wall + ANNEX.courtEast) / 2;
  const asPoint = (place: Spot) => {
    const [x, z] = toWorld(...place);
    return { x, z };
  };
  levels.addStrip(
    createStrip({
      from: asPoint([middle, ANNEX.north]),
      to: asPoint([middle, ANNEX.courtSouth]),
      startHeight: TERRACE_Y,
      endHeight: TERRACE_Y,
      halfWidth: (ANNEX.courtEast - ANNEX.wall) / 2,
      thick: 0.3,
    }),
  );
}
