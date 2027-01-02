import { drawRailCar } from './rail-car';
import type { DrawStationPart } from './station-look';

/** Trains standing at the platforms: cabs at both ends, pantographs on the second and the second last car */
export const drawTrains: DrawStationPart = (site, look) => {
  for (const { from, carLength, cars, across, stock, width, height } of look.place.trains)
    for (let i = 0; i < cars; i++)
      drawRailCar(
        site,
        look.materials.stock[stock],
        [site.grid.spot(from + i * carLength, across), site.grid.spot(from + (i + 1) * carLength, across)],
        {
          width,
          height,
          hasHead: i === cars - 1,
          hasTail: i === 0,
          hasPantograph: i === 1 || i === cars - 2,
        },
      );
};
