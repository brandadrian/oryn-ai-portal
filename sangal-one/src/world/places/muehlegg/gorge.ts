import { createRandomFor } from '../../../shared/random';
import { courseInTile, type Height } from './gorge-course';
import { drawGorgePath } from './gorge-path';
import { drawRockFaces, type Gorge } from './rocks';
import type { Site } from './site';
import type { Line } from './stream-ground';
import { drawFall, drawPool } from './water';

/** Stream of the Mülenen gorge: pools and small steps, falls where it is steep, boulders and layered rock */
export function drawGorge(site: Site, line: Line): void {
  const { tile, districts } = site;
  const height: Height = (x, z) => districts.tileHeight(tile, x, z);
  const samples = courseInTile(tile, line, height);
  const first = samples[0];
  if (!first) return;
  const gorge: Gorge = { site, height, random: createRandomFor(tile.i * 31 + tile.j * 7 + 5) };
  let level = first.y;
  for (let i = 1; i < samples.length; i++) {
    const from = samples[i - 1] ?? first;
    const to = samples[i] ?? first;
    if (Math.hypot(from.x - to.x, from.z - to.z) > 4) {
      level = to.y;
      continue;
    }
    const reach = { from, to, index: i, width: from.x < 62 && from.z < 290 ? 1.9 : 1.35 };
    level = from.y - to.y > 0.38 ? drawFall(gorge, reach) : drawPool(gorge, reach, level);
    if (i % 3 === 0) drawRockFaces(gorge, to);
  }
  drawGorgePath(site, height);
}
