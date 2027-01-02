import type { Position } from '../../../../shared/geometry';
import { createPlacedSurface } from '../../../rendering/materials';
import type { MarketSite } from './market-site';

export const PAVILION = { x: -81, z: -181.95, base: -2.38, turn: 0.13, sides: 9 };

/** Corner `index` of a ring of the nonagon, `radius` wide and `height` above the foot */
export function ringCorner(radius: number, index: number, height: number): Position {
  const { x, z, base, turn, sides } = PAVILION;
  const angle = turn + (index * 2 * Math.PI) / sides;
  return [x + radius * Math.sin(angle), base + height, z + radius * Math.cos(angle)];
}

/** Flying tin roof as a ring, inside it the lower tent roof with a skylight */
export function drawPavilionRoof(site: MarketSite): void {
  const { plasters } = site.tools.kit;
  const tin = createPlacedSurface(plasters.get(14, false), 0x8b9193);
  const underside = createPlacedSurface(plasters.get(10, false), 0xb9b8b0);
  const roof = (
    material: ReturnType<typeof createPlacedSurface>,
    [radius, height]: [number, number],
    [to, up]: [number, number],
  ): void => {
    for (let i = 0; i < PAVILION.sides; i++)
      site.batch.quad(
        material,
        [
          ringCorner(radius, i, height),
          ringCorner(radius, i + 1, height),
          ringCorner(to, i + 1, up),
          ringCorner(to, i, up),
        ],
        (radius + to) / 3,
        Math.abs(radius - to) / 3,
      );
  };
  roof(tin, [7.3, 3.46], [4.7, 3.3]);
  roof(underside, [7.3, 3.34], [4.7, 3.18]);
  roof(createPlacedSurface(null, 0x454c50), [7.3, 3.34], [7.3, 3.5]);
  roof(createPlacedSurface(null, 0x454c50), [4.7, 3.18], [4.7, 3.34]);
  roof(tin, [5.95, 2.52], [0.95, 2.98]);
  roof(createPlacedSurface(null, 0xcfe2e6), [0.95, 3.05], [0.04, 3.42]);
  roof(underside, [5.95, 2.3], [0.5, 2.3]);
}

/** Ribs under the roof */
export function drawPavilionRibs(site: MarketSite): void {
  for (let i = 0; i < PAVILION.sides; i++)
    for (let j = 0; j < 7; j++) {
      const between = (radius: number, height: number): Position => {
        const [first, second] = [ringCorner(radius, i, height), ringCorner(radius, i + 1, height)];
        return [
          first[0] + ((second[0] - first[0]) * j) / 7,
          first[1] + ((second[1] - first[1]) * j) / 7,
          first[2] + ((second[2] - first[2]) * j) / 7,
        ];
      };
      site.lumps.rod('rondelle', [between(7.3, 3.49), between(4.7, 3.33)], 0.018, 0x5f676a);
      if (j % 2 === 0) site.lumps.rod('rondelle', [between(5.9, 2.55), between(0.95, 3.01)], 0.016, 0x5f676a);
    }
}
