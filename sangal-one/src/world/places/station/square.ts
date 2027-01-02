import type { Position } from '../../../shared/geometry';
import { drawBusRoof, type BusRoofLine } from './bus-roof';
import { drawFountain } from './fountain';
import { drawRailCar } from './rail-car';
import type { DrawStationPart, StationLook } from './station-look';
import type { StationSite } from './station-site';

type Place = [along: number, across: number];

const MASTS: Place[] = [
  [-31, -23.6],
  [4.6, -23.6],
  [24.2, -24.4],
  [55, -23.6],
  [-21, -35],
  [56, -36.5],
];
const TREES: Place[] = [
  [10, -49],
  [20, -50],
  [30, -51],
  [38, -53],
  [46, -50],
  [24, -58],
  [34, -60],
];
/** The four roofs, each with the kerbs of the bus lines that stop there */
const BUS_ROOFS: readonly BusRoofLine[] = [
  {
    from: -29,
    to: 3.6,
    across: -23,
    kerbs: [
      [-526, 173],
      [-505, 142],
    ],
  },
  {
    from: 25.4,
    to: 52,
    across: -23,
    kerbs: [
      [-483, 123],
      [-469, 101],
    ],
  },
  { from: -19, to: 2.6, across: -37.6, side: -1, kerbs: [[-491, 152]] },
  { from: 27, to: 53, across: -38.4, side: -1, kerbs: [[-456, 114]] },
];
const BUSES: Place[] = [
  [-24, -28.7],
  [29, -28.7],
];
const WIRE = 0x2b2f31;
const BENCH = 0x8d6840;

const lifted = (site: StationSite, [along, across, y]: Position): Position =>
  site.grid.position(along, across, y + 0.05);

function wire(site: StationSite, from: Position, to: Position, thickness = 0.02): void {
  site.rod(lifted(site, from), lifted(site, to), thickness, WIRE);
}

/** Masts of the trolleybuses */
function drawMasts(site: StationSite): void {
  for (const [along, across] of MASTS) {
    const [x, z] = site.grid.spot(along, across);
    if (!site.isMine(x, z)) continue;
    site.part('stCyl', [x, site.groundAt(x, z) + 5, z], [0.36, 10, 0.36], 0, 0x9aa1a3);
    site.part('stCyl', [x, site.groundAt(x, z) + 0.4, z], [0.5, 0.9, 0.5], 0, 0x8a9193);
    site.box([along, across, 9.9], [0.5, 0.5, 0.5], 0x6d7477);
    site.addObstacle(x, z, 0.35);
  }
}

/** Spans from one mast over the street and the contact wires */
function drawSpans(site: StationSite, [along, across]: Place): void {
  wire(site, [along, across, 8.6], [along, 0, along < 5 ? 8.8 : 9]);
  for (const line of [-13, -15.5]) wire(site, [along - 0.1, line, 7.6], [along, line, 5.7], 0.025);
  if (along < 20) wire(site, [along, across, 8.6], [along, along < 0 ? -43 : -54, 10.5]);
  if (along < 20)
    for (const line of [-29.5, -33]) {
      wire(site, [along, line - 0.5, 6.6], [along, line + 0.5, 6.6], 0.05);
      wire(site, [along, line, 8.4], [along, line, 5.7], 0.025);
    }
}

const mastAt = (index: number): Place => MASTS[index] ?? [0, 0];

/** Contact wires, their spans and the wires from mast to mast */
function drawWires(site: StationSite): void {
  for (const across of [-13, -15.5, -29.5, -33])
    for (const offset of [-0.3, 0.3])
      for (let along = -64; along < 64; along += 16)
        wire(site, [along, across + offset, 5.7], [along + 16, across + offset, 5.7]);
  for (const mast of MASTS.slice(0, 4)) drawSpans(site, mast);
  for (let i = 0; i < 3; i++) wire(site, [...mastAt(i), 9.2], [...mastAt(i + 1), 9.2]);
  wire(site, [...mastAt(3), 9], [...mastAt(5), 9]);
}

/** Guide lines for blind people across the square */
function drawGuideLines(site: StationSite): void {
  for (const offset of [-0.3, -0.1, 0.1, 0.3])
    for (let across = -46; across < -9; across += 2)
      if ((across < -34 && across > -43) || (across > -27.5 && across < -19) || across > -10.5)
        site.box([13.8 + offset, across + 1, 0.035], [0.09, 0.03, 2], 0xf1efe8);
}

/** Trees in troughs, benches and slim light steles on the light square */
function drawSteles(site: StationSite): void {
  for (const [along, across] of TREES) {
    const [x, z] = site.grid.spot(along, across);
    if (!site.isMine(x, z)) continue;
    site.box([along + 2, across, 0.46], [1.9, 0.08, 0.55], BENCH);
    site.box([along + 2, across - 0.3, 0.75], [1.9, 0.45, 0.07], BENCH);
    for (const leg of [-0.8, 0.8]) site.box([along + 2 + leg, across, 0.22], [0.08, 0.44, 0.5], 0x4a5054);
    site.part('stCyl', [x, site.groundAt(x, z) + 4, z], [0.24, 8, 0.24], 0, 0x8f979a);
    site.part('stCyl', [x, site.groundAt(x, z) + 8.1, z], [0.26, 0.5, 0.26], 0, 0xf6eed6);
    site.addObstacle(x, z, 0.25);
  }
}

/** Articulated buses at the kerbs */
function drawBuses(site: StationSite, look: StationLook): void {
  const { bus } = look.materials.stock;
  for (const [along, across] of BUSES) {
    drawRailCar(site, bus, [site.grid.spot(along, across), site.grid.spot(along + 8.7, across)], {
      width: 2.5,
      height: 3.2,
      hasHead: false,
      hasTail: true,
    });
    drawRailCar(site, bus, [site.grid.spot(along + 9.2, across), site.grid.spot(along + 18, across)], {
      width: 2.5,
      height: 3.2,
      hasHead: true,
      hasTail: false,
    });
    const [x, z] = site.grid.spot(along + 8.95, across);
    if (site.isMine(x, z))
      site.part('stBox', [x, site.groundAt(x, z) + 1.75, z], [0.8, 2.3, 2.2], site.grid.turn, 0x2c3033);
  }
}

/** Station square: bus stops, trolley wires, guide lines, steles, buses and the textile fountain */
export const drawSquare: DrawStationPart = (site, look) => {
  for (const roof of BUS_ROOFS) drawBusRoof(site, look, roof);
  drawMasts(site);
  drawWires(site);
  drawGuideLines(site);
  drawSteles(site);
  drawBuses(site, look);
  drawFountain(site, look);
};
