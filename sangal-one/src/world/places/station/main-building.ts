import type { Position } from '../../../shared/geometry';
import { COLUMNS, STONE, columnTurn, drawAxes, sweep, type PathPoint } from './main-building-axes';
import { drawCorners, drawWestWing, dressSides } from './main-building-wings';
import { drawRoughStones } from './rough-stones';
import type { DrawStationPart, StationLook } from './station-look';
import type { StationSite } from './station-site';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane } from './wall-plane';

const SPIRES: [number, number][] = [
  [-534, 127.8],
  [-554.6, 151.8],
];

/** Profiles of the curved cornices: out of the wall and height */
const CORNICES: (readonly [number, number])[][] = [
  [
    [-0.3, 14.8],
    [0.12, 14.85],
    [0.2, 15.1],
    [-0.3, 15.25],
  ],
  [
    [-0.6, 18.1],
    [0.1, 18.2],
    [0.16, 18.75],
    [0.5, 18.85],
    [0.85, 19.2],
    [0.95, 19.55],
    [-1.6, 19.8],
  ],
  [
    [-0.1, 20.95],
    [0.35, 20.95],
    [0.35, 21.25],
    [-0.1, 21.25],
  ],
  [
    [0.02, 19.6],
    [0.25, 19.75],
    [0.25, 20],
    [-0.1, 20],
  ],
];

/** Measured roof in slate, the lead roof of the middle part and level roofs in grey */
function drawRoofs(site: StationSite, { materials }: StationLook, id: string): void {
  drawShell(site, id, {
    wall: materials.ashlar,
    roof: (corners, isLevel) => {
      const heights = corners.map(([, y]) => y);
      const high = Math.max(...heights);
      const low = Math.min(...heights);
      if (isLevel) return materials.flatGrey;
      return low > 20.5 && high < 25.2 && corners.every(([x, , z]) => site.grid.trackSpot(x, z)[0] > -55)
        ? materials.lead
        : materials.slate;
    },
    flat: materials.flatGrey,
  });
}

/** Front and sides of the base of a column: along and out of their two ends, from left to right */
const PEDESTAL_SIDES = [
  [
    [-1.3, 2.5],
    [1.3, 2.5],
  ],
  [
    [1.3, 2.5],
    [1.3, 0.1],
  ],
  [
    [-1.3, 0.1],
    [-1.3, 2.5],
  ],
] as const;

/** Seven bundled columns of the middle part */
function drawColumns(site: StationSite): void {
  COLUMNS.forEach(([x, z], i) => {
    const turn = columnTurn(i);
    const at = (along: number, y: number, out: number): Position => [
      x + along * Math.cos(turn) + out * Math.sin(turn),
      y,
      z - along * Math.sin(turn) + out * Math.cos(turn),
    ];
    site.part('stCyl', at(0, 10.7, 0.5), [1.6, 16.4, 1.6], 0, STONE);
    for (const side of [-1, 1]) site.part('stCyl', at(side * 0.92, 10.7, 0.22), [0.95, 16.4, 0.95], 0, STONE);
    site.part('part', at(0, 1.1, 1.25), [2.6, 3, 2.5], turn, 0xa39a86);
    for (const [[from, fromOut], [to, toOut]] of PEDESTAL_SIDES) {
      const [[startX, , startZ], [endX, , endZ]] = [at(from, 0, fromOut), at(to, 0, toOut)];
      drawRoughStones(new WallPlane(site, [startX, startZ, endX, endZ]), {
        bottom: 0.1,
        top: 2.5,
        rows: 5,
        color: 0xada38f,
        out: 0,
      });
    }
    site.part('part', at(0, 2.7, 1.35), [2.75, 0.25, 2.6], turn, STONE);
    site.part('part', at(0, 17.6, 1.12), [0.42, 0.9, 0.4], turn, 0xb5a88c);
  });
}

/** Cornices along the curved front, balusters close by, tops of the columns */
function drawCornices(site: StationSite, look: StationLook, path: PathPoint[]): void {
  const line = path.slice().reverse();
  for (const profile of CORNICES) sweep(site, line, profile, look.materials.trimStone);
  site.later(() => {
    line.forEach(([x, z, outX, outZ], i) => {
      if (i % 17 !== 16)
        site.part('stCyl', [x + outX * 0.13, 20.5, z + outZ * 0.13], [0.2, 1, 0.2], 0, 0xa69c86);
    });
  });
  COLUMNS.forEach(([x, z], i) => {
    const turn = columnTurn(i);
    site.part(
      'stBox',
      [x + 1.3 * Math.sin(turn), 20.6, z + 1.3 * Math.cos(turn)],
      [0.95, 1.5, 0.7],
      turn,
      STONE,
    );
    site.part(
      'stBall',
      [x + 1.3 * Math.sin(turn), 21.7, z + 1.3 * Math.cos(turn)],
      [0.6, 0.75, 0.6],
      0,
      STONE,
    );
  });
}

/** Station building of 1911 to 1914 */
export const drawMainBuilding: DrawStationPart = (site, look) => {
  const id = look.place.buildings.main;
  drawRoofs(site, look, id);
  const walls = wallsOf(site.tile, id).filter((wall) => wall.length > 0.5);
  drawColumns(site);
  const path = drawAxes(site, look, walls);
  drawCornices(site, look, path);
  drawCorners(site, look, walls);
  dressSides(site, walls);
  drawWestWing(site, look, walls);
  for (const [x, z] of SPIRES) {
    site.part('stCyl', [x, 31.3, z], [0.5, 1.6, 0.5], 0, 0x6fa08c);
    site.part('stBall', [x, 32.5, z], [0.9, 0.9, 0.9], 0, 0x6fa08c);
  }
};
