import type { Point } from '../../../shared/geometry';
import type { Site } from './site';

/** Round wooden benches on the forecourt */
export function drawBenches({ tools, districts, tile, batch }: Site, spots: readonly Point[]): void {
  for (const { x, z } of spots) {
    const y = tools.groundAt(x, z);
    if (districts.isSolid(x, z)) continue;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const turn = -angle + Math.PI / 2;
      const atX = x + 1.9 * Math.cos(angle);
      const atZ = z + 1.9 * Math.sin(angle);
      batch.part('part', [atX, y + 0.45, atZ], [1.5, 0.09, 0.5], turn, 0xb0552c);
      batch.part('part', [atX, y + 0.2, atZ], [0.08, 0.42, 0.4], turn, 0x6a7074);
    }
    tile.trunks.push([x, z, 2.1]);
  }
}
