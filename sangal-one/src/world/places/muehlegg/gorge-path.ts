import { isInTile, type Height } from './gorge-course';
import type { Site } from './site';

type Corner = readonly [number, number];

/** Wooden railing on the side of the brook */
function drawRailing({ batch, south }: Site, height: Height, [from, to]: readonly [Corner, Corner]): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const nx = -(to[1] - from[1]) / length;
  const nz = (to[0] - from[0]) / length;
  const mx = (from[0] + to[0]) / 2;
  const mz = (from[1] + to[1]) / 2;
  const side = height(mx + nx * 2.5, mz + nz * 2.5) < height(mx - nx * 2.5, mz - nz * 2.5) ? 1 : -1;
  const count = Math.max(1, Math.round(length / 1.9));
  const post = (share: number): [number, number, number] => {
    const x = from[0] + (to[0] - from[0]) * share + nx * side * 1.1;
    const z = from[1] + (to[1] - from[1]) * share + nz * side * 1.1;
    return [x, height(x, z), z];
  };
  for (let step = 0; step <= count; step++) {
    const [x, y, z] = post(step / count);
    batch.part('part', [x, y + 0.5, z], [0.1, 1.15, 0.1], 0, 0x6b5138);
    if (step === count) continue;
    const end = post((step + 1) / count);
    for (const up of [0.55, 1.02])
      south.beam([x, y + up, z], [end[0], end[1] + up, end[2]], 0.08, 0.06, 0x7c6044);
  }
}

/** Sleepers on the stairs */
function drawSleepers({ batch }: Site, height: Height, [from, to]: readonly [Corner, Corner]): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  for (let step = 0; step < length / 0.42; step++) {
    const share = ((step + 0.5) * 0.42) / length;
    const x = from[0] + (to[0] - from[0]) * share;
    const z = from[1] + (to[1] - from[1]) * share;
    if (share < 1)
      batch.part(
        'part',
        [x, height(x, z) + 0.04, z],
        [1.7, 0.16, 0.4],
        Math.atan2(to[0] - from[0], to[1] - from[1]),
        0x9b9484,
      );
  }
}

/** The path through the gorge */
export function drawGorgePath(site: Site, height: Height): void {
  const { tile } = site;
  for (const [name, kind, bridge, , points] of tile.roads) {
    if (bridge || !/Schlucht|Mühlenweg/.test(name)) continue;
    for (let i = 2; i < points.length; i += 2) {
      const from: Corner = [tile.cx + (points[i - 2] ?? 0) / 100, tile.cz + (points[i - 1] ?? 0) / 100];
      const to: Corner = [tile.cx + (points[i] ?? 0) / 100, tile.cz + (points[i + 1] ?? 0) / 100];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (length < 0.8 || !isInTile(tile, (from[0] + to[0]) / 2, (from[1] + to[1]) / 2)) continue;
      drawRailing(site, height, [from, to]);
      if (kind === 'steps') drawSleepers(site, height, [from, to]);
    }
  }
}
