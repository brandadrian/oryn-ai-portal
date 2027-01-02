// The house with the rotunda at the corner of Bahnhofplatz, built in sandstone for a bank, today with tibits
import type { Material } from 'three';
import type { StationContent } from '../../../content/schemas/station';
import type { Position } from '../../../shared/geometry';
import { colorNumber } from '../../building-kit/wall-frame';
import { createSurface } from '../../rendering/materials';
import { createBoard, createLetters } from './sign-pictures';
import type { DrawStationPart } from './station-look';
import type { StationSite } from './station-site';
import { drawShell, wallsOf } from './survey-shell';
import { WallPlane, type StationWall } from './wall-plane';

type House = StationContent['cornerHouse'];

const STONE = 0xcbbd9f;
const CARVED = 0xb3a48a;
const PLINTH = 0x8d8574;
const DARK = 0x2a2d2b;
const GLASS = 0xdfe6e8;
const AWNING = 0x3b3d40;

/** Heights above the foot of the house, the same all around */
const FRIEZE = 5.65;
const FIRST = 7.95;
const SECOND = 11.5;
/** Facets of the round corner */
const FACETS = 12;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

interface Materials {
  stone: Material;
  door: Material;
  railway: Material;
  restaurant: Material;
}

/** Diamond carved into the stone between two floors */
function drawDiamond(plane: WallPlane, along: number, y: number): void {
  plane.site.part('trim', plane.at(along, y, 0.04), [0.34, 0.34, 0.08], [plane.turn, Math.PI / 4], CARVED);
}

/** Two tall windows side by side with their carved panel below */
function drawPair(plane: WallPlane, [along, y]: [number, number], [width, height]: [number, number]): void {
  for (const side of [-1, 1])
    plane.window({ along: along + (side * width) / 4, y, width: width / 2 - 0.14, height }, STONE, {
      bars: 1,
      rows: 3,
      out: 0.05,
    });
}

/** Ground floor window, and above the eave a dormer in the steep roof */
function drawWingBay(plane: WallPlane, wall: StationWall, [along, step]: [number, number]): void {
  const foot = wall.base;
  const width = step - 1.1;
  plane.window({ along, y: foot + 2.85, width: width * 0.92, height: 3.6 }, STONE, {
    bars: 2,
    rows: 3,
    out: 0.05,
  });
  plane.site.part('part', plane.at(along, foot + 3.75, 0.55), [width, 0.07, 1.1], [plane.turn, 0], AWNING);
  drawPair(plane, [along, foot + FIRST], [width, 2.6]);
  drawPair(plane, [along, foot + SECOND], [width, 2.3]);
  for (const side of [-0.3, 0.3]) drawDiamond(plane, along + side * width, foot + 9.75);
  const top = wall.eave - foot;
  if (top > 13.6) drawPair(plane, [along, foot + (13.1 + top) / 2 - 0.2], [width, top - 13.7]);
  plane.add('part', [along, wall.eave + 1.15, -1.25], [1.25, 1.5, 1.5], STONE);
  plane.add('pane', [along, wall.eave + 1.15, -0.49], [0.8, 1, 1], GLASS);
  plane.add('part', [along, wall.eave + 2, -1.15], [1.5, 0.18, 1.8], DARK);
}

/** One of the straight fronts beside the round corner */
function drawWing(site: StationSite, wall: StationWall, sign: Material): void {
  const plane = new WallPlane(site, [wall.x, wall.z, wall.toX, wall.toZ]);
  const bays = Math.max(1, Math.round(wall.length / 3.4));
  const step = wall.length / bays;
  const foot = wall.base;
  const across = wall.length + 0.1;
  plane.add('part', [0, foot + 0.45, 0.08], [across, 0.9, 0.16], PLINTH);
  plane.add('part', [0, foot + FRIEZE - 0.55, 0.14], [across, 0.22, 0.28], CARVED);
  plane.add('part', [0, foot + FRIEZE + 0.55, 0.2], [across, 0.26, 0.4], CARVED);
  plane.add('part', [0, wall.eave - 0.15, 0.35], [across + 0.4, 0.32, 0.8], STONE);
  for (let i = 0; i <= bays; i++) {
    const along = Math.max(0.3, Math.min(wall.length - 0.3, i * step)) - wall.length / 2;
    plane.add('part', [along, (foot + wall.eave) / 2, 0.11], [0.55, wall.eave - foot, 0.22], STONE);
  }
  for (let i = 0; i < bays; i++) drawWingBay(plane, wall, [(i + 0.5) * step - wall.length / 2, step]);
  // The lettering is on the two long fronts
  if (wall.length > 18) plane.quad(sign, [-5, 5], [foot + FRIEZE - 0.44, foot + FRIEZE + 0.44], 0.25);
}

/** Point on the round corner; the angle is measured from east towards south */
function around({ rotunda }: House, angle: number, out: number, y: number): Position {
  const radius = rotunda.radius + out;
  return [rotunda.x + radius * Math.cos(angle), y, rotunda.z + radius * Math.sin(angle)];
}

/** Flat piece of the round corner between two angles */
function facet(site: StationSite, house: House, [from, to]: [number, number], out = 0): WallPlane {
  const [x, , z] = around(house, to, out, 0);
  const [toX, , toZ] = around(house, from, out, 0);
  return new WallPlane(site, [x, z, toX, toZ]);
}

/** Narrow plane that touches the round corner at one angle, for openings */
const tangent = (site: StationSite, house: House, angle: number): WallPlane =>
  facet(site, house, [angle - 0.14, angle + 0.14], 0.07);

const anglesOf = ({ rotunda }: House): [number, number] => [radians(rotunda.from), radians(rotunda.to)];

/** Stone drum, the ledges around it and the lettering of the railway */
function drawDrum(site: StationSite, house: House, materials: Materials): void {
  const [from, to] = anglesOf(house);
  const { foot, top } = house.rotunda;
  const step = (to - from) / FACETS;
  const ledges: [y: number, height: number, out: number, color: number][] = [
    [0.45, 0.9, 0.08, PLINTH],
    [FRIEZE - 0.55, 0.22, 0.14, CARVED],
    [FRIEZE + 0.55, 0.28, 0.22, CARVED],
    [13.7, 0.35, 0.3, STONE],
    [top - foot - 1.25, 0.3, 0.4, STONE],
    [top - foot - 0.1, 0.22, 0.2, STONE],
  ];
  for (let i = 0; i < FACETS; i++) {
    const plane = facet(site, house, [from + i * step, from + (i + 1) * step]);
    const half = plane.length / 2;
    plane.quad(materials.stone, [-half, half], [foot, top], 0, [plane.length / 4, (top - foot) / 4]);
    for (const [y, height, out, color] of ledges)
      plane.add('part', [0, foot + y, out / 2], [plane.length + out * 0.4, height, out], color);
    for (const along of [-half / 2, half / 2])
      plane.add('part', [along, top - 0.66, 0.08], [0.2, 0.85, 0.16], STONE);
  }
  drawCurvedLetters(site, house, materials.railway);
}

/** The lettering is bent around the corner, one piece of the picture per facet */
function drawCurvedLetters(site: StationSite, house: House, material: Material): void {
  const [from, to] = anglesOf(house);
  const middle = (from + to) / 2;
  const span = (to - from) * 0.82;
  const y = house.rotunda.foot + FRIEZE;
  const pieces = 10;
  for (let i = 0; i < pieces; i++) {
    const [left, right] = [i / pieces, (i + 1) / pieces];
    // Read from outside, the angle falls from left to right
    const first = middle + span * (0.5 - left);
    const second = middle + span * (0.5 - right);
    const lowLeft = around(house, first, 0.09, y - 0.45);
    const lowRight = around(house, second, 0.09, y - 0.45);
    const highRight = around(house, second, 0.09, y + 0.45);
    const highLeft = around(house, first, 0.09, y + 0.45);
    site.triangle(material, [lowLeft, lowRight, highRight], [left, 0, right, 0, right, 1]);
    site.triangle(material, [lowLeft, highRight, highLeft], [left, 0, right, 1, left, 1]);
  }
}

/** Entrance in the middle and the three bronze reliefs above it, as plain shapes */
function drawEntrance(site: StationSite, house: House, materials: Materials): void {
  const [from, to] = anglesOf(house);
  const middle = (from + to) / 2;
  const { foot } = house.rotunda;
  const bronze = colorNumber(house.bronze);
  for (const [i, angle] of [middle - 0.62, middle, middle + 0.62].entries()) {
    const plane = tangent(site, house, angle);
    plane.add('part', [0, foot + 4.15, 0.02], [2.25, 1.7, 0.1], bronze);
    plane.add('ring', [0, foot + 4.15 + (i === 1 ? 0.1 : 0), 0.09], [0.8, 0.5, 1], CARVED);
    for (const side of [-0.7, 0.7]) plane.add('part', [side, foot + 4, 0.09], [0.22, 1.2, 0.08], 0x8a6f4e);
    const isDoor = i === 1;
    const [height, y] = isDoor ? [3.1, 1.6] : [2.4, 2];
    plane.add('part', [0, foot + y, 0.02], [1.9, height + 0.2, 0.06], DARK);
    plane.add('pane', [0, foot + y, 0.07], [1.65, height, 1], isDoor ? 0x8a9296 : GLASS);
    plane.add('part', [0, foot + y, 0.09], [0.08, height, 0.05], DARK);
    if (isDoor) plane.quad(materials.door, [-0.9, 0.9], [foot + 2.65, foot + 3.1], 0.14);
  }
  for (const angle of [middle - 0.93, middle - 0.31, middle + 0.31, middle + 0.93]) {
    const plane = tangent(site, house, angle);
    plane.add('part', [0, foot + 2.5, 0.07], [0.62, 5, 0.18], STONE);
    plane.add('part', [0, foot + 4.75, 0.12], [0.75, 0.4, 0.22], CARVED);
  }
}

/** Three axes of windows, with the round windows in their wreaths below the dome */
function drawRoundWindows(site: StationSite, house: House): void {
  const [from, to] = anglesOf(house);
  const middle = (from + to) / 2;
  const { foot } = house.rotunda;
  for (const angle of [middle - 0.8, middle, middle + 0.8]) {
    const plane = tangent(site, house, angle);
    drawPair(plane, [0, foot + FIRST], [1.9, 2.6]);
    drawPair(plane, [0, foot + SECOND], [1.9, 2.3]);
    for (const along of [-0.5, 0.5]) drawDiamond(plane, along, foot + 9.75);
    plane.add('stBall', [0, foot + 15, 0.02], [1.15, 0.95, 0.12], 0x56646c);
    plane.add('ring', [0, foot + 15, 0.1], [1.35, 0.9, 1], CARVED);
    for (const along of [-1.25, 1.25]) plane.add('part', [along, foot + 10, 0.06], [0.2, 7.4, 0.14], STONE);
  }
}

/** Flat dome with its point */
function drawDome(site: StationSite, house: House): void {
  const { x, z, radius, top } = house.rotunda;
  const color = colorNumber(house.dome);
  const across = (radius - 0.35) * 2;
  site.part('stCyl', [x, top + 0.2, z], [across + 0.3, 0.4, across + 0.3], 0, DARK);
  site.part('stBall', [x, top + 0.35, z], [across, 3.8, across], 0, color);
  site.part('stCyl', [x, top + 2.6, z], [0.12, 1, 0.12], 0, DARK);
  site.part('stPyr', [x, top + 3.5, z], [0.4, 0.9, 0.4], 0, color);
}

/** Sandstone corner house: the measured walls and roof with the fronts laid onto them */
export const drawCornerHouse: DrawStationPart = (site, { materials, place }) => {
  const house = place.cornerHouse;
  const { ashlar, flatGrey } = materials;
  const roof = createSurface(null, colorNumber(house.roof));
  drawShell(site, house.id, { wall: ashlar, roof, flat: flatGrey });
  const own: Materials = {
    stone: ashlar,
    door: createBoard(house.doorSign, 'bold 72px Georgia', 384),
    railway: createLetters(house.railway),
    restaurant: createLetters(house.restaurant),
  };
  for (const wall of wallsOf(site.tile, house.id))
    if (wall.length > 10 && wall.base < 2) drawWing(site, wall, own.restaurant);
  drawDrum(site, house, own);
  drawEntrance(site, house, own);
  drawRoundWindows(site, house);
  drawDome(site, house);
};
