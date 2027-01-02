import { FLOOR, LENGTH, RED, roofAt, WIDTH } from './hall-roof';
import type { Hall } from './site';

/** In front of the side wall of the neighbour house, which stands slightly askew */
const BACK = -3.25;
const LAMP = 0xfff3d0;

/** Floor, back wall, bench and lamps of the waiting hall. The roof and the other walls are seen from both sides */
export function drawInside({ site, long }: Hall): void {
  const { concrete, goldBrick, ply } = site.materials;
  const end = LENGTH + 0.9;
  long.quad(concrete, [0, FLOOR, 0], [end, FLOOR, 0], [end, FLOOR, -WIDTH], [0, FLOOR, -WIDTH], 5, 2);
  long.wall(goldBrick, 0, FLOOR - 0.2, LENGTH, roofAt(BACK), BACK, 1);
  for (const depth of [BACK + 0.04, -0.05]) long.wall(ply, 0, FLOOR, LENGTH, FLOOR + 1.2, depth, 1.4);
  long.box(LENGTH / 2, FLOOR + 1.22, BACK + 0.05, LENGTH, 0.07, 0.08, RED);
  long.box(LENGTH / 2, FLOOR + 1.22, -0.07, LENGTH, 0.07, 0.08, RED);
  long.box(5, FLOOR + 0.45, BACK + 0.16, 3, 0.06, 0.24, 0x8a6a48);
  for (const along of [3.7, 5, 6.3]) long.box(along, FLOOR + 0.21, BACK + 0.16, 0.06, 0.42, 0.2, 0x3a3f43);
  for (const along of [2, 5, 8]) {
    long.box(along, FLOOR + 3.3, -WIDTH / 2, 0.16, 0.06, WIDTH, RED);
    long.box(along, FLOOR + 3.22, -WIDTH / 2, 0.16, 0.06, 1.3, LAMP);
  }
}
