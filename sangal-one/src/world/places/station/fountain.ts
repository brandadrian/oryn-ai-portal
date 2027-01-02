import type { Position } from '../../../shared/geometry';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

const AROUND = 40;
const UP = 12;
const HEIGHT_M = 6.3;
const TURN = 0.5;
const KNOT: [number, number, number][] = [
  [0.5, 1, 0.6],
  [0.85, 1.15, 0.5],
  [0.2, 1.25, 0.55],
  [1.1, 0.85, 0.45],
  [-1.3, 0.5, 0.5],
];

/** Textile fountain: a hanging cloth of bronze with folds, a knot at its foot */
export function drawFountain(site: StationSite, look: StationLook): void {
  const [x, z] = site.grid.spot(28, -54.5);
  const ground = site.groundAt(x, z);
  if (!site.isMine(x, z)) return;
  const at = (i: number, j: number): Position => {
    const angle = (i / AROUND) * 2 * Math.PI;
    const y = j / UP;
    const width = 1.12 - 0.66 * Math.pow(y, 0.75) + (j ? 0 : 0.12);
    const depth = 0.78 - 0.42 * y;
    const fold =
      1 + (0.1 + 0.1 * (1 - y)) * Math.sin(angle * 9 + y * 1.6) + 0.05 * Math.sin(angle * 17 - y * 3);
    const clothX = Math.cos(angle) * width * fold - 0.28 * (1 - y);
    const clothZ = Math.sin(angle) * depth * fold;
    return [
      x + clothX * Math.cos(TURN) + clothZ * Math.sin(TURN),
      ground + y * HEIGHT_M + 0.12 * Math.sin(angle * 3) * Number(j === UP),
      z - clothX * Math.sin(TURN) + clothZ * Math.cos(TURN),
    ];
  };
  const { bronze } = look.materials;
  for (let j = 0; j < UP; j++)
    for (let i = 0; i < AROUND; i++)
      site.quad(bronze, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], 0.2, 0.5);
  for (let i = 0; i < AROUND; i++)
    site.triangle(bronze, [at(i, UP), at(i + 1, UP), [x, ground + 6.4, z]], [0, 0, 1, 0, 0.5, 1]);
  for (const [along, out, size] of KNOT)
    site.part(
      'stBall',
      [x + along, ground + 0.2, z + out],
      [size * 1.5, 0.42, size * 0.8],
      along * 2,
      0x55625a,
    );
  site.addObstacle(x, z, 1.2);
}
