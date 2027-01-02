import type { StationContent } from '../../../content/schemas/station';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

const EDGE = 0xc9c4b8;
const WHITE_LINE = 0xeceae2;
const YELLOW_LINE = 0xe8b92c;
const WOOD = 0x8d6840;
const DARK_METAL = 0x4a5054;
const STAND = 0x555b5e;
const SEGMENT_M = 4;

/** One line painted on the edge of a platform, lying on the highest ground below it */
function drawLine(
  site: StationSite,
  [start, end, across]: [number, number, number],
  [width, color]: [number, number],
): void {
  const from = site.grid.spot(start, across);
  const to = site.grid.spot(end, across);
  const y =
    Math.max(
      site.groundAt(...from),
      site.groundAt(...to),
      site.groundAt((from[0] + to[0]) / 2, (from[1] + to[1]) / 2),
    ) + 0.045;
  site.part(
    'stBox',
    [(from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2],
    [end - start + 0.02, 0.03, width],
    site.grid.turn,
    color,
  );
}

/** Edges of the platforms that are not raised yet, with the white lines and every eight metres a yellow one */
export function drawPlatformEdges(site: StationSite, platforms: StationContent['platforms']): void {
  for (const { from, to, across, side, slabs } of platforms) {
    if (slabs) continue;
    for (let start = from; start < to; start += SEGMENT_M) {
      const end = Math.min(start + SEGMENT_M, to);
      const [x, z] = site.grid.spot((start + end) / 2, across);
      if (!site.isMine(x, z)) continue;
      site.box([(start + end) / 2, across + side * 0.2, 0.1], [end - start + 0.03, 0.3, 0.42], EDGE);
      for (const out of [1.05, 1.19, 1.33, 1.47])
        drawLine(site, [start, end, across + side * out], [0.07, WHITE_LINE]);
      if (start % 8 === 0 && (across < 32 || start > -50))
        drawLine(site, [start, end, across + side * 0.55], [0.1, YELLOW_LINE]);
    }
  }
}

function drawBench(site: StationSite, [along, across]: [number, number]): void {
  site.box([along, across, 0.48], [2.4, 0.07, 0.5], WOOD);
  site.box([along, across, 0.8], [2.4, 0.5, 0.06], WOOD);
  for (const side of [-0.9, 0.9]) site.box([along + side, across, 0.24], [0.08, 0.45, 0.42], DARK_METAL);
}

function drawPosterBoard(site: StationSite, [along, across]: [number, number]): void {
  site.box([along, across, 1.5], [1.3, 1.5, 0.16], 0x27497f);
  site.box([along, across, 1.5], [1.15, 1.3, 0.18], 0xf2efe4);
  for (const side of [-0.6, 0.6]) site.box([along + side, across, 0.9], [0.08, 1.9, 0.08], STAND);
}

const FURNITURE_ROWS: [across: number, from: number, to: number][] = [
  [42.6, -200, 66],
  [57.6, -178, 38],
  [72.4, -178, -4],
];

/** Benches, boards and bins in turn along the platforms */
export function drawPlatformFurniture(site: StationSite): void {
  for (const [across, from, to] of FURNITURE_ROWS)
    for (let along = from, i = 0; along < to; along += 13, i++) {
      const [x, z] = site.grid.spot(along, across);
      if (!site.isMine(x, z) || site.grid.isInOpening(x, z, 1.6)) continue;
      if (i % 3 === 0) {
        drawBench(site, [along, across]);
        site.addObstacle(x, z, 0.5);
      } else if (i % 3 === 1) {
        drawPosterBoard(site, [along, across]);
        site.addObstacle(x, z, 0.4);
      } else {
        site.box([along, across, 0.5], [0.45, 0.95, 0.45], 0x565c60);
        site.addObstacle(x, z, 0.35);
      }
    }
}

/** Blue name board hanging from the roof, on both sides */
function hangNameBoard(
  site: StationSite,
  look: StationLook,
  [along, across, height]: [number, number, number],
): void {
  const [x, z] = site.grid.spot(along, across);
  if (!site.isMine(x, z)) return;
  const top = site.groundAt(x, z) + height;
  for (const side of [-1, 1]) {
    const at = (offset: number, y: number): [number, number, number] =>
      site.grid.position(along + side * offset, across + side * 0.07, top + y);
    site.quad(look.materials.stationName, [at(1.7, -0.32), at(-1.7, -0.32), at(-1.7, 0.32), at(1.7, 0.32)]);
  }
  site.box([along, across, height], [3.5, 0.68, 0.1], 0x1d3f7c);
  for (const side of [-1.5, 1.5])
    site.rod(
      [site.grid.spot(along + side, across)[0], top + 0.3, site.grid.spot(along + side, across)[1]],
      [site.grid.spot(along + side, across)[0], top + 1.3, site.grid.spot(along + side, across)[1]],
      0.05,
      DARK_METAL,
    );
}

/** Round clock hanging from the roof, faces along the tracks */
function hangClock(
  site: StationSite,
  look: StationLook,
  [along, across, height]: [number, number, number],
): void {
  const [x, z] = site.grid.spot(along, across);
  if (!site.isMine(x, z)) return;
  const top = site.groundAt(x, z) + height;
  for (const side of [-1, 1]) {
    const at = (offset: number, y: number): [number, number, number] =>
      site.grid.position(along + side * 0.1, across + side * offset, top + y);
    site.quad(look.materials.clockWhite, [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)]);
  }
  site.box([along, across, height], [0.16, 0.9, 0.9], 0x2b2e31);
  site.rod([x, top + 0.4, z], [x, top + 1.4, z], 0.06, DARK_METAL);
}

/** Name boards and clocks under the platform roofs */
export function drawHangingSigns(site: StationSite, look: StationLook): void {
  for (const along of [-112, -66, -14, 18]) {
    hangNameBoard(site, look, [along, 27, 4.1]);
    hangNameBoard(site, look, [along - 8, 42.6, 4.4]);
    hangNameBoard(site, look, [along - 3, 57.6, 4]);
  }
  for (const along of [-95, -52, -12]) hangNameBoard(site, look, [along, 72.4, 3.5]);
  for (const along of [-80, -30, 10]) {
    hangClock(site, look, [along, 28, 3.9]);
    hangClock(site, look, [along, 42.6, 4.2]);
    hangClock(site, look, [along - 5, 58.4, 3.9]);
  }
}
