import type { Position } from '../../../shared/geometry';
import { drawRailCar } from './rail-car';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

/** Where the model of a rail car stands, its front towards -z before it is turned */
export interface StandingCar {
  look: string;
  at: Position;
  turn: number;
  hasPantograph: boolean;
}

/** Top of the rails above the ground */
const RAIL_TOP_M = 0.15;

/**
 * Trains standing at the platforms in their plain form, with cabs at both ends. They stop the player on every
 * tile they reach. Returns the cars whose middle lies on this tile, for their models.
 */
export function drawTrains(site: StationSite, look: StationLook): StandingCar[] {
  const standing: StandingCar[] = [];
  for (const { from, across, cars, stock, width, height } of look.place.trains) {
    let along = from;
    cars.forEach(({ look: id, length, isTurned = false, hasPantograph = false }, i) => {
      const ends = [site.grid.spot(along, across), site.grid.spot(along + length, across)] as const;
      drawRailCar(site, look.materials.stock[stock], [...ends], {
        width,
        height,
        hasHead: i === cars.length - 1,
        hasTail: i === 0,
        hasPantograph,
      });
      const [x, z] = site.grid.spot(along + length / 2, across);
      along += length;
      if (!site.isMine(x, z)) return;
      const turn = site.grid.turn + (isTurned ? Math.PI / 2 : -Math.PI / 2);
      standing.push({ look: id, at: [x, site.groundAt(x, z) + RAIL_TOP_M, z], turn, hasPantograph });
    });
  }
  return standing;
}
