import type { Hall } from './site';
import type { SouthPlace } from './south-kit';

/** Window with a brown frame and a shutter box */
function drawWindow(
  house: SouthPlace,
  at: number,
  y: number,
  [width, height]: readonly [number, number] = [0.95, 1.5],
): void {
  house.box(at, y, 0.46, width + 0.34, height + 0.34, 0.1, 0x5f3d33);
  house.kit('pane', at, y, 0.53, width, height);
  house.box(at, y, 0.53, 0.06, height, 0.03, 0xeeeae0);
  house.box(at, y + height / 2 - 0.16, 0.54, width, 0.32, 0.05, 0x7c8a80);
  house.box(at, y - height / 2 - 0.16, 0.55, width + 0.5, 0.09, 0.24, 0x553830);
}

const HALF_M = 3.62;

function drawFront({ site }: Hall): void {
  const { plasterWhite, whiteShingle } = site.materials;
  const house = site.south.place(50.97, 256.48, Math.atan2(-0.561, -0.828));
  const halfWidth = HALF_M;
  house.wall(plasterWhite, -halfWidth, 5.9, halfWidth, 9, 0.45, 3);
  house.quad(
    whiteShingle,
    [-halfWidth, 9, 0.45],
    [halfWidth, 9, 0.45],
    [halfWidth, 11.75, 0.45],
    [-halfWidth, 11.75, 0.45],
    3.6,
    1.4,
  );
  house.tri(
    whiteShingle,
    [-halfWidth, 11.75, 0.45],
    [halfWidth, 11.75, 0.45],
    [0, 14.7, 0.45],
    [0, 0, 3.6, 0, 1.6, 1.5],
  );
  house.box(0, 9, 0.47, 2 * halfWidth, 0.12, 0.12, 0x5b5650);
  for (const at of [-2.2, 0.2, 2.4]) drawWindow(house, at, 10.5);
  drawWindow(house, -0.35, 12.7, [0.9, 1.2]);
  house.box(1.5, 7.3, 0.47, 1.25, 2.5, 0.08, 0x23282a);
  house.kit('pane', 1.5, 7.3, 0.53, 1.05, 2.3);
  house.box(-1.4, 7.6, 0.47, 2.6, 1.9, 0.08, 0x3a3f41);
  house.kit('pane', -1.4, 7.6, 0.53, 2.45, 1.75);
  house.box(1.35, 7.7, 0.55, 0.26, 0.36, 0.02, 0xe7a9ac);
  house.beam([halfWidth + 0.1, 11.55, 0.55], [0, 14.85, 0.55], 0.28, 0.1, 0x8a4238);
  house.beam([-halfWidth - 0.1, 11.55, 0.55], [0, 14.85, 0.55], 0.28, 0.1, 0x8a4238);
  house.box(halfWidth - 0.15, 8.2, 0.55, 0.1, 6.6, 0.1, 0x54463f);
}

/** House next to the hall: white shingles above a plastered ground floor */
export function drawNeighbour(hall: Hall): void {
  drawFront(hall);
  const { south, materials } = hall.site;
  const side = south.place(50.25, 261.55, Math.atan2(-0.8, 0.6));
  side.quad(
    materials.whiteShingle,
    [-3.8, 8.6, 0.45],
    [3.8, 8.6, 0.45],
    [3.8, 14.4, 0.45],
    [-3.8, 11.95, 0.45],
    3.8,
    2.3,
  );
  for (const at of [0.4, 2.5]) drawWindow(side, at, 12.55, [0.85, 1.35]);
}
