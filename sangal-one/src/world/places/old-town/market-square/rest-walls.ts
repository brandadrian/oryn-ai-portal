import type { MeasuredHouse, MeasuredWall } from '../measured-city';
import type { FaceLine } from './market-face';

/** Turret of the Hecht, drawn by hand */
const isAtTurret = (x: number, z: number): boolean => Math.hypot(x + 56.45, z + 226.75) < 2.7;

function isBehindFront(fronts: readonly FaceLine[], [fromX, fromZ, toX, toZ]: MeasuredWall): boolean {
  const middleX = (fromX + toX) / 2;
  const middleZ = (fromZ + toZ) / 2;
  const length = Math.hypot(toX - fromX, toZ - fromZ);
  return fronts.some(([startX, startZ, endX, endZ]) => {
    const across = Math.hypot(endX - startX, endZ - startZ);
    const ux = (endX - startX) / across;
    const uz = (endZ - startZ) / across;
    const along = (middleX - startX) * ux + (middleZ - startZ) * uz;
    const beside = Math.abs((middleX - startX) * uz - (middleZ - startZ) * ux);
    const slant = Math.abs((toX - fromX) * uz - (toZ - fromZ) * ux) / (length || 1);
    return beside < 3.3 && along > -0.7 && along < across + 0.7 && (slant < 0.5 || length < 2.8);
  });
}

/**
 * Walls of the houses with a hand-made front that the fronts do not cover. The building kit draws them bare.
 * `isAtSquare` tells whether a house has such a front.
 */
export function wallsBehindFronts(
  houses: readonly MeasuredHouse[],
  fronts: readonly FaceLine[],
  isAtSquare: (house: MeasuredHouse) => boolean,
): [MeasuredWall, MeasuredHouse][] {
  const walls: [MeasuredWall, MeasuredHouse][] = [];
  for (const house of houses) {
    if (!isAtSquare(house)) continue;
    for (const wall of house[6]) {
      const [fromX, fromZ, toX, toZ] = wall;
      if (isAtTurret((fromX + toX) / 2, (fromZ + toZ) / 2) || isBehindFront(fronts, wall)) continue;
      walls.push([wall, house]);
    }
  }
  return walls;
}
