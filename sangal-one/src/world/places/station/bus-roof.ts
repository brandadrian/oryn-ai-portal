import type { Position } from '../../../shared/geometry';
import { sharedLiveBoard } from '../../transit/live-board';
import type { StationLook } from './station-look';
import type { StationSite } from './station-site';

/** A bus roof along the tracks: from, to, across, and the side of the waiting people */
export interface BusRoofLine {
  from: number;
  to: number;
  across: number;
  side?: number;
  /** Kerbs of the bus stop at this roof, east and south in metres */
  kerbs: readonly (readonly [x: number, z: number])[];
}

const HALF_WIDTH_M = 2.7;
const BENCH = 0x8d6840;
/** As in content/2027/buses.json */
const STOP_NAME = 'St. Gallen Bahnhof';
const BOARD = { width: 1.6, height: 0.8, depth: 0.14, middle: 3.2 } as const;

interface Bay {
  site: StationSite;
  look: StationLook;
  line: Required<BusRoofLine>;
  ground: number;
  at: (along: number, share: number, lift: number) => Position;
}

function drawShelter({ site, look, line, ground }: Bay, middle: number): void {
  const { across, side } = line;
  const start = site.grid.spot(middle + 1, across + side * 1.1);
  const end = site.grid.spot(middle + 5, across + side * 1.1);
  site.quad(look.materials.clearGlass, [
    [start[0], ground + 0.3, start[1]],
    [end[0], ground + 0.3, end[1]],
    [end[0], ground + 2.5, end[1]],
    [start[0], ground + 2.5, start[1]],
  ]);
  site.box([middle + 3, across + side * 0.65, 0.48], [2.6, 0.08, 0.5], BENCH);
  for (const leg of [-1, 1])
    site.box([middle + 3 + leg, across + side * 0.65, 0.23], [0.1, 0.45, 0.4], 0x6d7477);
}

/** Departure board under the roof, across the platform and readable from both sides */
function drawBoard({ site, line, ground }: Bay, [along, across]: readonly [number, number]): void {
  const { width, height, depth, middle } = BOARD;
  site.box([along, across, middle], [depth, height + 0.08, width + 0.08], 0x22282b);
  const { material } = sharedLiveBoard(STOP_NAME, { bus: STOP_NAME, kerbs: line.kerbs });
  for (const face of [-1, 1]) {
    const at = (aside: number, up: number): Position => {
      const [x, z] = site.grid.spot(along + face * (depth / 2 + 0.01), across + face * aside * width);
      return [x, ground + middle + up * height, z];
    };
    site.quad(material, [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)]);
  }
}

function drawDisplayAndPoster(bay: Bay, middle: number, index: number): void {
  const { site, look, line, ground } = bay;
  const { across, side } = line;
  drawBoard(bay, [middle, across - side * 0.2]);
  site.box([middle + 0.9, across + side * 1.1, 1.35], [1.25, 2, 0.14], 0x3b4347);
  for (const face of [-1, 1]) {
    const at = (along: number, y: number): Position => {
      const [x, z] = site.grid.spot(middle + 0.9 - face * along, across + side * 1.1 + face * 0.09);
      return [x, ground + y, z];
    };
    const left = (index >> 1) % 2 ? 0.5 : 0;
    site.triangle(
      look.materials.poster,
      [at(-0.52, 0.5), at(0.52, 0.5), at(0.52, 2.2)],
      [left, 0, left + 0.5, 0, left + 0.5, 1],
    );
    site.triangle(
      look.materials.poster,
      [at(-0.52, 0.5), at(0.52, 2.2), at(-0.52, 2.2)],
      [left, 0, left + 0.5, 1, left, 1],
    );
  }
}

function drawFurniture(bay: Bay, [start, end, index]: [number, number, number]): void {
  const { site, line } = bay;
  const middle = (start + end) / 2 - 1;
  site.box([middle, line.across + line.side * 1.1, 2], [0.26, 4.1, 0.55], 0xaab1b3);
  const [x, z] = site.grid.spot(middle, line.across + line.side * 1.1);
  site.addObstacle(x, z, 0.5);
  if (index % 4 === 2) drawShelter(bay, middle);
  else drawDisplayAndPoster(bay, middle, index);
}

function drawSegment(bay: Bay, [start, end, index, count]: [number, number, number, number]): void {
  const { site, look, at } = bay;
  const { roofGlass, flatGrey } = look.materials;
  site.quad(roofGlass, [at(start, -1, 0), at(end, -1, 0), at(end, 1, 0), at(start, 1, 0)], 2, 1);
  site.quad(
    roofGlass,
    [at(start, -0.96, -0.3), at(end, -0.96, -0.3), at(end, 0.96, -0.3), at(start, 0.96, -0.3)],
    2,
    1,
  );
  for (const share of [-1, 1])
    site.quad(flatGrey, [
      at(start, share, -0.32),
      at(end, share, -0.32),
      at(end, share, 0.04),
      at(start, share, 0.04),
    ]);
  if (index === 0)
    site.quad(flatGrey, [at(start, -1, -0.32), at(start, 1, -0.32), at(start, 1, 0.04), at(start, -1, 0.04)]);
  if (index === count - 1)
    site.quad(flatGrey, [at(end, -1, -0.32), at(end, 1, -0.32), at(end, 1, 0.04), at(end, -1, 0.04)]);
  if (index % 2 === 0) drawFurniture(bay, [start, end, index]);
}

/** Glass roof of a bus stop, rising towards one end, with masts, shelters, displays and the kerb */
export function drawBusRoof(
  site: StationSite,
  look: StationLook,
  { from, to, across, side = 1, kerbs }: BusRoofLine,
): void {
  const rise = (along: number): number =>
    4.15 + 0.9 * Math.pow(Math.max(0, ((along - from) / (to - from)) * 2 - 1), 2);
  const count = Math.round((to - from) / 4);
  for (let i = 0; i < count; i++) {
    const start = from + (i * (to - from)) / count;
    const end = from + ((i + 1) * (to - from)) / count;
    const [x, z] = site.grid.spot((start + end) / 2, across);
    if (!site.isMine(x, z)) continue;
    const ground = site.groundAt(x, z);
    const at = (along: number, share: number, lift: number): Position => {
      const [pointX, pointZ] = site.grid.spot(along, across + share * HALF_WIDTH_M);
      return [pointX, ground + rise(along) + share * side * 0.3 + lift, pointZ];
    };
    drawSegment({ site, look, line: { from, to, across, side, kerbs }, ground, at }, [start, end, i, count]);
  }
  // Kerb of light concrete
  for (let along = from - 3; along < to + 3; along += 4)
    for (const edge of [-1, 1]) site.box([along + 2, across + edge * 3.9, 0.06], [4, 0.2, 0.35], 0xcfcabe);
}
