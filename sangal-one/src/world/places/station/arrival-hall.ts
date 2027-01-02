import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import { drawRaisedLetters } from './raised-letters';
import type { DrawStationPart } from './station-look';
import type { StationSite } from './station-site';
import { WallPlane } from './wall-plane';

// Glass cube above the main stairs: along from, along to, across from, across to, floor and roof height
const ALONG_FROM = 3.3;
const ALONG_TO = 24.5;
const ACROSS_FROM = -7.6;
const ACROSS_TO = 12.6;
const FLOOR = 4;
const ROOF = 14;
/** Panels of milky glass: size, joint and how far foot and top stand out. The marks of the clock fit into them. */
const PANEL = { width: 1.93, rows: 5, joint: 0.03, foot: 0.24, top: 0.1, thick: 0.03 };
/** Panels in front of which the clock stands, from the left and from below */
const CLOCK = { column: 2, row: 1, columns: 6, rows: 3, out: 0.3 };
const STEEL = 0x72898a;
const CLAMP = 0xd5dddd;
const OPERATOR_RED = 0xd3222a;
const SLAB_LIGHT = 0xb9c2c2;
const SLAB_DARK = 0x3b4043;

const SUPPORTS: [number, number][] = [
  [5.6, -5.6],
  [14.6, -6],
  [21.6, -6],
  [5.6, 11.4],
  [22.6, 11.4],
  [22.6, 2],
];

const at = (site: StationSite, along: number, across: number, y: number): Position =>
  site.grid.position(along, across, y);

/** Sides of the cube from left to right as seen from outside: along and across of both edges */
const SIDES = [
  [ALONG_FROM, ACROSS_FROM, ALONG_TO, ACROSS_FROM],
  [ALONG_TO, ACROSS_FROM, ALONG_TO, ACROSS_TO],
  [ALONG_TO, ACROSS_TO, ALONG_FROM, ACROSS_TO],
  [ALONG_FROM, ACROSS_TO, ALONG_FROM, ACROSS_FROM],
] as const;

function planeOfSide(site: StationSite, [from, fromAcross, to, toAcross]: (typeof SIDES)[number]): WallPlane {
  return new WallPlane(site, [...site.grid.spot(from, fromAcross), ...site.grid.spot(to, toAcross)]);
}

/** Panels of one side. Each one leans out at its foot over the one below, the joints are open. */
function drawPanels(plane: WallPlane, glass: Material): void {
  const columns = Math.round(plane.length / PANEL.width);
  const [width, height] = [plane.length / columns, (ROOF - FLOOR) / PANEL.rows];
  for (let column = 0; column < columns; column++)
    for (let row = 0; row < PANEL.rows; row++) {
      const left = column * width - plane.length / 2 + PANEL.joint / 2;
      const right = left + width - PANEL.joint;
      const foot = FLOOR + row * height - 0.04;
      const top = foot + height;
      const edge = (out: number): [Position, Position] => [
        plane.at(left, foot, out),
        plane.at(right, foot, out),
      ];
      const [footLeft, footRight] = edge(PANEL.foot);
      const [backLeft, backRight] = edge(PANEL.foot - PANEL.thick);
      plane.site.quad(glass, [
        footLeft,
        footRight,
        plane.at(right, top, PANEL.top),
        plane.at(left, top, PANEL.top),
      ]);
      plane.site.quad(glass, [backLeft, backRight, footRight, footLeft], 1, 0.02);
      plane.site.later(() => {
        for (const along of [left + 0.25, right - 0.25])
          plane.add('trim', [along, foot + 0.05, PANEL.foot - 0.01], [0.09, 0.12, 0.07], CLAMP);
      });
    }
}

/** Panels of milky glass in front of a frame of steel, and the floor slabs */
function drawCube(site: StationSite, glass: Material): void {
  const [s0, s1, n0, n1, lo, hi] = [ALONG_FROM, ALONG_TO, ACROSS_FROM, ACROSS_TO, FLOOR, ROOF];
  for (const side of SIDES) drawPanels(planeOfSide(site, side), glass);
  const [x, z] = site.grid.spot((s0 + s1) / 2, (n0 + n1) / 2);
  const slab = (y: number, height: number, extra: number, color: number): void => {
    site.part('stBox', [x, y, z], [s1 - s0 + extra, height, n1 - n0 + extra], site.grid.turn, color);
  };
  slab((lo + hi) / 2, hi - lo, 0, STEEL);
  slab(hi + 0.03, 0.06, 0.3, SLAB_LIGHT);
  slab(lo - 0.3, 0.5, 0.5, SLAB_LIGHT);
  slab(lo - 0.75, 0.45, -0.6, SLAB_DARK);
}

/** Binary clock on the front, name of the station on the roof with its two posts */
function drawFront(site: StationSite, look: Parameters<DrawStationPart>[1]): void {
  const { binaryClock, stationName } = look.materials;
  const [n0, hi] = [ACROSS_FROM, ROOF];
  const middle = (ALONG_FROM + ALONG_TO) / 2;
  const front = planeOfSide(site, SIDES[0]);
  const width = front.length / Math.round(front.length / PANEL.width);
  const height = (ROOF - FLOOR) / PANEL.rows;
  const left = CLOCK.column * width - front.length / 2;
  const foot = FLOOR + CLOCK.row * height;
  front.quad(
    binaryClock.material,
    [left, left + CLOCK.columns * width],
    [foot, foot + CLOCK.rows * height],
    CLOCK.out,
  );
  front.add('part', [-3.2, hi + 0.75, -0.25], [5.1, 0.9, 0.1], OPERATOR_RED);
  drawRaisedLetters(front, look.place.labels.operator, [-3.2, hi + 0.75, -0.18], {
    height: 0.5,
    color: 0xffffff,
  });
  site.quad(stationName, [
    at(site, middle + 1, n0 + 0.2, hi + 0.3),
    at(site, middle + 6.1, n0 + 0.2, hi + 0.3),
    at(site, middle + 6.1, n0 + 0.2, hi + 1.2),
    at(site, middle + 1, n0 + 0.2, hi + 1.2),
  ]);
  for (const along of [-5.2, -1.2, 1.4, 5.7])
    site.part(
      'stBox',
      at(site, middle + along, n0 + 0.4, hi + 0.4),
      [0.12, 1, 0.12],
      site.grid.turn,
      0x555b5e,
    );
}

/** Lamps below the floor, supports, flat canopy to the town hall and the dark lift core */
function drawBelow(site: StationSite): void {
  const { grid } = site;
  const lo = FLOOR;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++)
      site.part(
        'stBox',
        at(site, ALONG_FROM + 2.4 + i * 4.1, ACROSS_FROM + 2.5 + j * 5, lo - 0.99),
        [1.6, 0.05, 0.25],
        grid.turn,
        0xfff3d6,
      );
  for (const [along, across] of SUPPORTS) {
    const [x, z] = grid.spot(along, across);
    site.part('stBox', [x, lo / 2 - 0.5, z], [0.5, lo + 1, 0.9], grid.turn, 0xaab2b3);
    site.addObstacle(x, z, 0.55);
  }
  const [canopyX, canopyZ] = grid.spot(29.5, 1);
  site.part('stBox', [canopyX, lo - 0.25, canopyZ], [10.5, 0.35, 13], grid.turn, SLAB_LIGHT);
  site.part('stBox', [canopyX, lo - 0.45, canopyZ], [10, 0.1, 12.5], grid.turn, SLAB_DARK);
  const [coreX, coreZ] = grid.spot(21.8, 7.2);
  site.part('stBox', [coreX, lo / 2 - 0.7, coreZ], [3.2, lo + 0.2, 7], grid.turn, 0x2c3236);
  site.addSolid(coreX, coreZ, grid.turn, [3.2, 7]);
}

/** Ticket machines, poster stands and the board of the next trains */
function drawFurniture(site: StationSite, look: Parameters<DrawStationPart>[1]): void {
  for (const [along, across, color] of [
    [20.05, 6, 0x2b5da0],
    [20.05, 8.2, 0x2b5da0],
  ] as const)
    site.box([along, across, 1], [0.35, 1.9, 0.9], color);
  for (const along of [2.2, 20.3]) site.box([along, -6.3, 1.25], [1, 2.5, 0.35], 0x23282b);
  const side = -1;
  const corner = (along: number, y: number): Position => {
    const [x, z] = site.grid.spot(21.8 + side * along, 3.68);
    return [x, y, z];
  };
  site.quad(look.materials.departures, [
    corner(1.4, 1.3),
    corner(-1.4, 1.3),
    corner(-1.4, 2.3),
    corner(1.4, 2.3),
  ]);
}

/** Arrival hall: cube of frosted glass above the main stairs, with the binary clock */
export const drawArrivalHall: DrawStationPart = (site, look) => {
  drawCube(site, look.materials.frostedGlass);
  drawFront(site, look);
  drawBelow(site);
  drawFurniture(site, look);
};
