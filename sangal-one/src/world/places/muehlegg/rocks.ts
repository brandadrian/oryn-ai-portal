import type { Random } from '../../../shared/random';
import type { Height, Sample } from './gorge-course';
import type { Site } from './site';

const ROCK = [0x6f6a5c, 0x7d7768, 0x5f5b4f, 0x6c7048, 0x77804a, 0x86806f];
const LAYER = [0x7b7361, 0x8a816c, 0x6a6353, 0x948a74, 0x5f5a4b];

/** What the parts of the gorge share; the order of the calls of `random` must not change */
export interface Gorge {
  site: Site;
  random: Random;
  height: Height;
}

/** One of the first `choices` colours of rock */
export const rockColor = ({ random }: Gorge, choices = ROCK.length): number =>
  ROCK[Math.floor(random() * choices)] ?? 0;

export function drawRock(
  { site, random }: Gorge,
  [x, y, z]: readonly [number, number, number],
  size: number,
  color: number,
): void {
  const { tools, batch } = site;
  batch.box(
    [x, y - tools.groundAt(x, z), z],
    [size * (1 + random() * 0.7), size * (0.55 + random() * 0.5), size * (1 + random() * 0.5)],
    color,
    random() * 3,
    tools.shapes.leaf,
  );
}

/** One horizontal ledge of the rock face from height `low` to `high`, `out` metres beside the stream */
function drawLedges(
  gorge: Gorge,
  sample: Sample,
  side: number,
  [low, high, out]: readonly [number, number, number],
): void {
  const { random, site } = gorge;
  for (let y = low + 0.1; y < high + 0.1; y += 0.42) {
    const share = (y - low) / (high - low);
    const reach = out - 1 + share * 2 + random() * 0.35;
    const turn = Math.atan2(sample.nx * side, sample.nz * side) + (random() - 0.5) * 0.22;
    const width = 3.1 + random() * 0.9;
    const depth = 1.1 + random() * 0.5;
    const color = LAYER[Math.floor(random() * 5)];
    const tilt = (random() - 0.5) * 0.04;
    site.batch.part(
      'part',
      [sample.x + sample.nx * reach * side, y, sample.z + sample.nz * reach * side],
      [width, 0.4, depth],
      [turn, tilt],
      color,
    );
  }
}

/** Layered rock where the flank rises steeply */
export function drawRockFaces(gorge: Gorge, sample: Sample): void {
  const { height, site } = gorge;
  for (const side of [-1, 1]) {
    const levels = [3, 5, 7, 9].map((off) =>
      height(sample.x + sample.nx * off * side, sample.z + sample.nz * off * side),
    );
    for (let step = 1; step < 4; step++) {
      const low = levels[step - 1] ?? 0;
      const high = levels[step] ?? 0;
      if (!(high - low > 1.7)) continue;
      const out = 3 + step * 2 - 1;
      const x = sample.x + sample.nx * out * side;
      const z = sample.z + sample.nz * out * side;
      const isTaken = site.tile.solids.some(
        (rect) => x > rect[0] - 1.5 && x < rect[1] + 1.5 && z > rect[2] - 1.5 && z < rect[3] + 1.5,
      );
      if (!isTaken) drawLedges(gorge, sample, side, [low, high, out]);
    }
  }
}
