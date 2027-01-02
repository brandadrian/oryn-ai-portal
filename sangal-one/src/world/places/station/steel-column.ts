import type { StationSite } from './station-site';

const PAD = 0x9a968d;
const BOLT = 0x3f4445;
const FLANGE_M = 0.035;

interface Column {
  along: number;
  across: number;
  /** Absolute heights of the floor around it and of its top */
  floor: number;
  top: number;
  /** Width of the flanges */
  width: number;
  color: number;
}

/** Steel column: two flanges and a web on a bolted plate, stiffened at the top and above the foot */
export function drawSteelColumn(site: StationSite, column: Column): void {
  const { along, across, floor, top, width, color } = column;
  const [x, z] = site.grid.spot(along, across);
  if (!site.isMine(x, z) || site.grid.isInOpening(x, z, width / 2)) return;
  const at = (aside: number, out: number, y: number): [number, number, number] =>
    site.grid.position(along + aside, across + out, y);
  const piece = (
    aside: number,
    out: number,
    y: number,
    size: [number, number, number],
    tone = color,
  ): void => {
    site.part('stBox', at(aside, out, y), size, site.grid.turn, tone);
  };
  const height = top - floor;
  const middle = (top + floor) / 2;
  for (const side of [-1, 1]) piece(0, side * (width / 2), middle, [width, height, FLANGE_M]);
  piece(0, 0, middle, [FLANGE_M, height, width]);
  piece(0, 0, floor - 0.2, [width * 2, 0.5, width * 2], PAD);
  piece(0, 0, floor + 0.065, [width * 1.7, 0.03, width * 1.7]);
  piece(0, 0, top - 0.02, [width * 1.5, 0.04, width * 1.5]);
  site.addObstacle(x, z, width / 2 + 0.1);
  site.later(() => {
    for (const y of [floor + 1.2, floor + 2.6, top - 0.5])
      piece(0, 0, y, [width * 0.94, 0.025, width * 0.94]);
    for (const side of [-1, 1]) {
      piece(side * width * 0.28, 0, floor + 0.2, [width * 0.5, 0.24, 0.025]);
      for (const out of [-1, 1])
        piece(side * width * 0.7, out * width * 0.7, floor + 0.1, [0.05, 0.05, 0.05], BOLT);
    }
  });
}
