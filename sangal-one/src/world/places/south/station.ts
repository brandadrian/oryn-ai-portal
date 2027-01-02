import type { Material } from 'three';
import type { SouthContent } from '../../../content/schemas/south';
import { createSurface } from '../../rendering/materials';
import { drawBeam, type HandPlace } from './hand-place';
import { drawMeasuredShape, onlyRoof } from './measured-shape';
import { placeAt, type SouthSite } from './site';
import type { StationMaterials } from './station-materials';
import { drawCarPit, PIT } from './car-pit';
import { drawGutters } from './station-gutters';
import { drawStrip } from './village';

const STATION_ID = '309832509';
const atY = 77.15;
const CON = 0x8d8c85;
const FRA = 0x3c4347;
const height = 6.84;
const EAVE = 81.12;
const TRANSOM = atY + 2.95;
/** The bay of the front without glass */
const ENTRANCE = [2.49, 4.37] as const;

export interface Station {
  site: SouthSite;
  F: HandPlace;
  materials: StationMaterials;
  asphalt: Material;
  signs: SouthContent['signs'];
}

/** Base, floor, the room with the stairs. The car of the funicular moves, see muehlegg/ride/ */
function drawInside({ site, F }: Station): void {
  const { rough, brick } = site.materials;
  const base = 0x8a8780;
  F.box([8, atY - 0.55, (1.15 + PIT.front) / 2], [27, 1.1, 1.15 - PIT.front], base);
  for (const [from, to] of [
    [-5.5, PIT.left],
    [PIT.right, 21.5],
  ] as const)
    F.box(
      [(from + to) / 2, atY - 1.5, (PIT.front + PIT.back) / 2],
      [to - from, 3, PIT.front - PIT.back],
      base,
    );
  const floor = createSurface(null, 0x77756f);
  for (const [from, to, near, far] of [
    [0, height, 0, PIT.front],
    [0, PIT.left, PIT.front, PIT.back],
    [PIT.right, height, PIT.front, PIT.back],
  ] as const)
    F.quad(floor, [
      [from, atY + 0.02, near],
      [to, atY + 0.02, near],
      [to, atY + 0.02, far],
      [from, atY + 0.02, far],
    ]);
  F.wall(rough, [0, PIT.left], [atY, 84.2], PIT.back);
  F.wall(rough, [PIT.right, height], [atY, 84.2], PIT.back);
  F.wall(rough, [PIT.left, PIT.right], [PIT.top, 84.2], PIT.back);
  drawCarPit(F, atY);
  for (const along of [0.05, height - 0.02])
    F.quad(
      brick,
      [
        [along, atY, -5.6],
        [along, atY, 0.05],
        [along, 81.2, 0.05],
        [along, 83.7, -5.6],
      ],
      5.6,
      5,
    );
  for (let i = 0; i < 7; i++) F.box([5.6, atY + 0.1 + i * 0.2, -3 - i * 0.3], [1.8, 0.2, 0.32], 0xa5a196);
  for (let i = 0; i < 3; i++) F.box([1.2 + i * 2.2, atY + 3.5, -2.4], [1.3, 0.05, 0.16], 0xfff3d0);
}

function drawWays({ site, asphalt }: Station): void {
  drawStrip(site, asphalt, [
    [178.5, 557.3, 178.9, 559.4],
    [184.9, 557.2, 185.3, 559.2],
    [192.2, 555.1, 193.4, 558],
    [207, 550.4, 207.9, 556.6],
  ]);
  drawStrip(site, asphalt, [
    [191.6, 553.6, 192.3, 555.3],
    [207, 549.4, 207.4, 551],
  ]);
}

/** A bay of the front: glass with mullions */
function drawBay(
  { F }: Station,
  [first, second]: readonly [number, number],
  count: number,
  material: Material,
): void {
  F.wall(material, [first, second], [atY + 0.1, TRANSOM - 0.08], 0, 2);
  F.wall(material, [first, second], [TRANSOM + 0.1, EAVE - 0.3], 0, 2);
  for (let i = 0; i <= count; i++)
    F.box(
      [first + ((second - first) * i) / count, (atY + TRANSOM) / 2, 0.05],
      [i && i < count ? 0.08 : 0.06, TRANSOM - atY, 0.1],
      FRA,
    );
}

function drawPicture(
  { F }: Station,
  material2: Material,
  [first2, second2]: readonly [number, number],
  [low, high]: readonly [number, number],
  deep: number,
): void {
  F.quad(
    material2,
    [
      [first2, low, deep],
      [second2, low, deep],
      [second2, high, deep],
      [first2, high, deep],
    ],
    1,
    1,
  );
}

function drawFront(station: Station): void {
  const { F, site, materials, signs } = station;
  for (const along2 of [0.17, 2.33, 4.53, 6.66])
    F.box([along2, (atY + EAVE) / 2 - 0.1, 0.12], [0.32, EAVE - atY + 0.2, 0.46], CON);
  F.box([height / 2, EAVE - 0.16, 0], [height, 0.3, 0.3], FRA);
  // No bar on the ground and no glass in the middle bay, this is the way in
  for (const [from, to] of [
    [0, ENTRANCE[0]],
    [ENTRANCE[1], height],
  ] as const)
    F.box([(from + to) / 2, atY + 0.06, 0], [to - from, 0.14, 0.14], FRA);
  F.box([height / 2, TRANSOM, 0.04], [height, 0.17, 0.16], FRA);
  drawBay(station, [0.33, 2.17], 3, materials.glass);
  F.wall(materials.glass, ENTRANCE, [TRANSOM + 0.1, EAVE - 0.3], 0, 2);
  for (const along of ENTRANCE) F.box([along, (atY + TRANSOM) / 2, 0.05], [0.08, TRANSOM - atY, 0.1], FRA);
  drawBay(station, [4.69, 6.5], 3, materials.frost);
  for (const item of [1.28, 2.02])
    drawPicture(station, materials.dash, [0.36, 2.14], [atY + item, atY + item + 0.13], 0.07);
  F.box([0.62, atY + 1.9, 0.03], [0.42, 1.3, 0.02], 0x2b6d8f);
  F.box([0.62, atY + 2.1, 0.05], [0.34, 0.25, 0.02], 0xe7e4da);
  F.box([1.9, atY + 1.95, 0.08], [0.24, 0.3, 0.02], 0xf4f4f0);
  const name = site.labels.getClear(signs.station, '#e9ebea', { h: 96, size: 0.86, style: 'normal' });
  drawPicture(station, name, [2.56, 4.32], [TRANSOM + 0.11, TRANSOM + 0.43], 0.09);
  F.box([1.55, EAVE - 0.75, -0.2], [0.4, 0.26, 0.3], 0xd9dcd9);
}

const LEFT_WALL = -1.42;

function drawTicketMachine({ F }: Station): void {
  const along4 = -2.95;
  const deep2 = LEFT_WALL;
  F.box([along4, atY + 1.75, deep2 + 0.04], [1.02, 1.65, 0.1], 0x3a3f43);
  F.box([along4, atY + 1.75, deep2 + 0.1], [0.78, 1.4, 0.06], 0xb8bdc0);
  F.box([along4, atY + 1.95, deep2 + 0.14], [0.44, 0.4, 0.04], 0x23333c);
  F.box([along4 + 0.02, atY + 1.5, deep2 + 0.2], [0.5, 0.1, 0.16], 0x8d9396);
  F.box([along4 + 0.02, atY + 1.3, deep2 + 0.15], [0.3, 0.14, 0.04], 0x2b2f31);
  F.box([along4, atY + 2.5, deep2 + 0.11], [0.98, 0.17, 0.05], 0x1e2528);
  F.box([along4, atY + 2.95, deep2 + 0.05], [0.66, 0.5, 0.05], 0xe4e6e3);
  F.box([along4 - 0.05, atY + 2.95, deep2 + 0.09], [0.22, 0.28, 0.02], 0x23282b);
}

/** Left wing: brick, ticket machine, gate, signpost and stairs */
function drawLeftWing(station: Station): void {
  const { F, site, materials } = station;
  const { brick } = site.materials;
  const deep3 = LEFT_WALL;
  F.wall(brick, [-4.95, 0], [atY - 0.3, 80.25], deep3, 1);
  F.quad(
    brick,
    [
      [-4.95, atY - 0.5, -5.4],
      [-4.95, atY - 0.5, deep3],
      [-4.95, 80.2, deep3],
      [-4.95, 82.2, -5.4],
    ],
    4,
    4,
  );
  F.box([-3.2, atY + 0.1, deep3 + 0.02], [3.5, 0.3, 0.06], 0xaaa498);
  F.quad(
    materials.louver,
    [
      [-1.3, atY + 0.05, deep3 + 0.05],
      [-0.02, atY + 0.05, deep3 + 0.05],
      [-0.02, 80.15, deep3 + 0.05],
      [-1.3, 80.15, deep3 + 0.05],
    ],
    1.2,
    1,
  );
  drawTicketMachine(station);
  for (let i = 0; i < 6; i++)
    F.box([-4.6, atY + 2.98 - i * 0.2, deep3 + 0.05], [0.58 - (i % 3) * 0.05, 0.17, 0.03], 0xf2b21c);
  for (let i = 0; i < 9; i++)
    F.box([-5.75, atY + 0.1 + i * 0.19, 0.2 - i * 0.42], [1.35, 0.16, 0.44], 0x8d8069);
  F.beam([-6.45, atY + 0.95, 0.5], [-6.45, atY + 2.75, -3.5], [0.1, 0.07], 0x6e3a2c);
  for (let i = 0; i < 4; i++)
    F.box([-6.45, atY + 0.55 + i * 0.55, 0.3 - i * 1.15], [0.08, 1.2, 0.08], 0x6e3a2c);
  F.box([-6.95, atY + 0.5, 0.35], [0.5, 1, 0.45], 0x58a845);
}

const RIGHT_WALL = -1.34;

/** Table with stools in front of the kiosk */
function drawTable({ site, F }: Station): void {
  const { tools, batch } = site;
  const { cylinder, cube } = tools.shapes;
  const point2 = F.at(8.6, 0, 0.2);
  batch.box([point2[0], 0.72, point2[2]], [0.8, 0.05, 0.8], 0xc9b48c, 0, cylinder);
  batch.box([point2[0], 0.36, point2[2]], [0.06, 0.72, 0.06], 0xe6e6e2, 0, cube);
  for (let i = 0; i < 4; i++) {
    const first4 = i * 1.7 + 0.4;
    const x = point2[0] + 0.75 * Math.cos(first4);
    const z = point2[2] + 0.75 * Math.sin(first4);
    batch.box(
      [x, 0.45, z],
      [0.38, 0.05, 0.38],
      [0xd99a8a, 0x5b8fc0, 0xd9b48a, 0x6fae7a][i] ?? 0,
      0,
      cylinder,
    );
    for (let step = 0; step < 3; step++)
      batch.box(
        [x + 0.13 * Math.cos(step * 2.1), 0.22, z + 0.13 * Math.sin(step * 2.1)],
        [0.04, 0.44, 0.04],
        0xc9a878,
      );
  }
  tools.addObstacle({ x: point2[0], z: point2[2] }, 0.9);
}

/** Right wing: front of the kiosk, brick behind it */
function drawKioskWing(station: Station): void {
  const { F, site, materials } = station;
  const { brick } = site.materials;
  const deep4 = RIGHT_WALL;
  const u1 = 7.55;
  const u2 = 11.9;
  F.wall(brick, [height, 21.7], [atY - 0.3, 80.25], deep4, 1);
  F.quad(
    brick,
    [
      [21.7, atY - 0.3, -5.4],
      [21.7, atY - 0.3, deep4],
      [21.7, 80.2, deep4],
      [21.7, 82.2, -5.4],
    ],
    4,
    4,
  );
  drawPicture(station, materials.kiosk, [u1, u2], [atY + 0.42, 79.75], deep4 + 0.05);
  for (const along5 of [u1, u1 + 1.5, u1 + 2.95, u2])
    F.box([along5, atY + 1.45, deep4 + 0.08], [0.09, 2.7, 0.1], FRA);
  for (const item3 of [0.08, 2.68])
    F.box([(u1 + u2) / 2, atY + item3, deep4 + 0.08], [u2 - u1, 0.13, 0.12], FRA);
  for (const along6 of [14.5, 17.6]) {
    F.part('pane', [along6, atY + 1.9, deep4 + 0.06], [1.6, 1.2, 1]);
    F.box([along6, atY + 1.25, deep4 + 0.1], [1.8, 0.09, 0.16], 0xa19d92);
  }
  drawTable(station);
}

/** Aerial on the ridge, back wall against the slope */
function drawBack({ site, F }: Station): void {
  const { batch, tools } = site;
  drawBeam(batch, [190.2, 84.2, 549.2], [190.2, 85.1, 549.2], [0.05, 0.05], 0xb9bdbf);
  drawBeam(batch, [189.9, 84.8, 549.25], [190.5, 84.8, 549.1], [0.05, 0.05], 0xb9bdbf);
  for (let i = 0; i < 9; i++) {
    const along = i * 2.4 - 1;
    // The hall is open
    if (along > 0 && along < height) continue;
    const point3 = F.at(along, 0, 0);
    tools.addObstacle({ x: point3[0], z: point3[2] - 1.2 }, 0.8);
  }
}

/** Upper station of the Mühleggbahn: hall with concrete posts and glass, brick wings, kiosk on the right */
export function drawStation(site: SouthSite, look: Omit<Station, 'site' | 'F'>): void {
  drawMeasuredShape(site.batch, site.tile, {
    id: STATION_ID,
    pick: onlyRoof(site.materials.tileBrown),
    metres: 2,
  });
  const station: Station = { ...look, site, F: placeAt(site, 185.1, 556.5, 0.2665) };
  drawInside(station);
  drawWays(station);
  drawFront(station);
  drawGutters(station.site, station.F);
  drawLeftWing(station);
  drawKioskWing(station);
  drawBack(station);
}
