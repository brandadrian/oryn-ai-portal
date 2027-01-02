import type { Position } from '../../../shared/geometry';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

const MAST = 0x8b9092;
const BOARD = 0x15181a;
const RIM = 0xe6e4dc;
const HOOD = 0x2a2e31;
const DARK_LAMP = 0x33302c;
const RED = 0xff2a1c;
const HEIGHT_M = 4.4;
const BOARD_M = { width: 0.72, height: 1.5 };
/** Lamps of the board: aside, up from its middle, and colour; the red one is on */
const LAMPS: readonly (readonly [aside: number, up: number, color: number])[] = [
  [-0.17, 0.48, DARK_LAMP],
  [0.17, 0.3, DARK_LAMP],
  [-0.17, 0.1, DARK_LAMP],
  [0.17, -0.12, DARK_LAMP],
  [0, -0.45, RED],
];

/** Signals at the ends of the platforms: dark board with a light rim, lamps under hoods, ladder on the mast */
export function drawSignals(site: StationSite, { place }: StationLook): void {
  for (const { at: spot, faces } of place.signals) {
    const [along, across] = spot;
    const [x, z] = site.grid.spot(along, across);
    if (!site.isMine(x, z)) continue;
    const ground = site.groundAt(x, z);
    const at = (ahead: number, aside: number, y: number): Position =>
      site.grid.position(along + faces * ahead, across + aside, ground + y);
    const { turn } = site.grid;
    site.part('stCyl', at(0, 0, HEIGHT_M / 2), [0.16, HEIGHT_M, 0.16], turn, MAST);
    site.part('stBox', at(0.12, 0, HEIGHT_M), [0.06, BOARD_M.height + 0.1, BOARD_M.width + 0.1], turn, RIM);
    site.part('stBox', at(0.16, 0, HEIGHT_M), [0.06, BOARD_M.height, BOARD_M.width], turn, BOARD);
    site.part('stBox', at(0, 0, 0.1), [0.6, 0.6, 0.6], turn, 0x9a968d);
    site.addObstacle(x, z, 0.3);
    for (const [aside, up, color] of LAMPS)
      site.part('stBall', at(0.19, aside, HEIGHT_M + up), [0.06, 0.15, 0.15], turn, color);
    site.later(() => {
      for (const [aside, up] of LAMPS)
        site.part('stBox', at(0.28, aside, HEIGHT_M + up + 0.1), [0.18, 0.02, 0.2], turn, HOOD);
      for (const aside of [-0.16, 0.16])
        site.rod(at(-0.2, aside, 0.4), at(-0.2, aside, HEIGHT_M), 0.03, MAST);
      for (let y = 0.6; y < HEIGHT_M; y += 0.3) site.rod(at(-0.2, -0.16, y), at(-0.2, 0.16, y), 0.025, MAST);
    });
  }
}
