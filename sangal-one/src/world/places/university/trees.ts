import { createRandomFor } from '../../../shared/random';
import { addCrowns } from './art';
import { CAMPUS_TURN } from './campus';
import type { UniversitySite } from './university-site';

/** Sequoia in front of the teaching pavilion */
export function drawSequoia(site: UniversitySite): void {
  const { batch, tools, tile, group } = site;
  const [x, z] = [-131.5, -773];
  const y = tools.groundAt(x, z);
  const random = createRandomFor(1898);
  batch.box([x, 7, z], [1.7, 14, 1.7], 0x7c4a32, 0, site.trees.stem);
  tile.trunks.push([x, z, 1.1]);
  addCrowns(
    group,
    site.trees,
    Array.from({ length: 15 }, (_, i) => {
      const share = i / 14;
      const dx = random() - 0.5;
      const dz = random() - 0.5;
      return [x + dx * 0.8, y + 5 + share * 25, z + dz * 0.8, (1 - share) * 4.9 + 0.7, 2.5] as const;
    }),
    [0x3d5c2c, 0x46672f, 0x385527],
  );
  // Two rough blocks at the foot of the big stairs
  for (const along of [-2.9, 2.9]) {
    const blockX = -128.4 + along * 0.64;
    const blockZ = -752.3 - along * 0.77;
    const ground = tools.groundAt(blockX, blockZ);
    batch.part('part', [blockX, ground + 0.9, blockZ], [1.3, 2, 1.7], [CAMPUS_TURN, 0], 0xcfcbc1);
    tile.trunks.push([blockX, blockZ, 0.95]);
  }
}

/** Copper beech at the street */
export function drawBeech(site: Pick<UniversitySite, 'tools' | 'tile' | 'group' | 'batch' | 'trees'>): void {
  const { batch, tools, tile, group } = site;
  const [x, z] = [-116, -843];
  const ground = tools.groundAt(x, z);
  batch.box([x, 3, z], [1, 7, 1], 0x6d6259, 0, site.trees.stem);
  tile.trunks.push([x, z, 0.6]);
  addCrowns(
    group,
    site.trees,
    [
      [x, ground + 8.5, z, 6.4, 5.4],
      [x + 2, ground + 11.5, z - 1, 4.6, 4.2],
      [x - 2.2, ground + 6.5, z + 1.6, 4.6, 3.6],
    ],
    [0x6b2f36, 0x74343a, 0x5d2a33],
  );
}
