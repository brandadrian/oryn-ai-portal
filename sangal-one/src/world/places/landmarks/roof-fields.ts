import type { RoofContent } from '../../../content/schemas/landmarks';
import { hexNumber } from '../place-kit/house-looks';
import type { Site } from './site';

/** Metres per picture of each surface */
const PICTURE_M = { solar: 6.6, planted: 4 } as const;

/** Solar panels, planted fields and roof lights that lie on the measured roof of a hall */
export function drawRoofFields({ faces, batch, materials }: Site, { fields, lights }: RoofContent): void {
  const surfaces = { solar: materials.slabs, planted: materials.plaster };
  for (const { surface, color, corners } of fields) {
    const [first, second, third] = corners;
    const across = Math.hypot(second[0] - first[0], second[2] - first[2]) / PICTURE_M[surface];
    const up = Math.hypot(third[0] - second[0], third[2] - second[2]) / PICTURE_M[surface];
    faces.quad(surfaces[surface], hexNumber(color), corners, [
      [0, 0],
      [across, 0],
      [across, up],
      [0, up],
    ]);
  }
  for (const { color, size, turn, spots } of lights)
    for (const [x, y, z] of spots) batch.part('part', [x, y + size[1] / 2, z], size, turn, hexNumber(color));
}
