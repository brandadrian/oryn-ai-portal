import { CylinderGeometry, TorusGeometry, type Material, type MeshStandardMaterial } from 'three';
import type { LoungeContent } from '../../../content/schemas/lounge';
import { seatsAround } from '../../../domain/people/beer-garden';
import { colorNumber } from '../../building-kit/wall-frame';
import { createSurface } from '../../rendering/materials';
import { addMesh } from '../../rendering/meshes';
import type { LoungeSite } from './site';

/** Wheels of the car under rubber */
export function drawCarWheels(site: LoungeSite): void {
  const {
    at: [x, z],
    turn,
  } = site.place.car;
  for (const along of [-1.5, -0.5, 0.5, 1.5])
    site.addObstacle(x + along * Math.sin(turn), z - along * Math.cos(turn), 0.9);
  for (const side of [-1, 1])
    for (const along of [-1.32, 1.25]) {
      const wheel = addMesh(site.group, new TorusGeometry(0.31, 0.05, 6, 18), site.surfaces.furniture, [
        x + along * Math.sin(turn) + side * 0.93 * Math.cos(turn),
        site.tools.groundAt(x, z) + 0.34,
        z - along * Math.cos(turn) + side * 0.93 * Math.sin(turn),
      ]);
      wheel.rotation.y = -turn + Math.PI / 2;
      wheel.castShadow = false;
    }
}

const COLUMN_RINGS = [
  [0.64, 0.66, 0.24, 0.12, 0x55514a],
  [0.68, 0.68, 0.3, 2.9, 0x3a2f27],
  [0.84, 0.9, 0.1, 3.1, 0x4b453c],
  [0.34, 0.84, 0.34, 3.32, 0x6c6a52],
  [0.05, 0.34, 0.24, 3.6, 0x78775c],
] as const;

/** Round poster column with a mossy roof. `colors` keeps one material per colour for all draws */
export function drawPosterColumn(
  site: LoungeSite,
  posters: Material,
  colors: Map<number, MeshStandardMaterial>,
): void {
  const [x, z] = site.place.posterColumn;
  const ground = site.tools.groundAt(x, z);
  addMesh(site.group, new CylinderGeometry(0.62, 0.62, 2.55, 28, 1, true), posters, [
    x,
    ground + 1.5,
    z,
  ]).rotation.y = 2;
  for (const [top, bottom, height, up, color] of COLUMN_RINGS) {
    let material = colors.get(color);
    if (!material) {
      material = createSurface(null, color);
      colors.set(color, material);
    }
    addMesh(site.group, new CylinderGeometry(top, bottom, height, 24), material, [x, ground + up, z]);
  }
  site.addObstacle(x, z, 0.72);
}

/** Board on one post, or on two, with the picture on both sides */
export function drawBoard(
  site: LoungeSite,
  material: Material,
  board: LoungeContent['squareSign'],
  hasTwoPosts = false,
): void {
  const {
    at: [x, z],
    turn,
    size: [width, height],
    top,
  } = board;
  const ground = site.tools.groundAt(x, z);
  for (const side of hasTwoPosts ? [-1, 1] : [0])
    site.batch.part(
      'part',
      [x + side * width * 0.5 * Math.cos(turn), ground + top / 2, z - side * width * 0.5 * Math.sin(turn)],
      [0.05, top, 0.05],
      [turn, 0],
      0xb9bdbf,
    );
  site.batch.part(
    'part',
    [x, ground + 0.03, z],
    [hasTwoPosts ? width + 0.3 : 0.6, 0.05, 0.45],
    [turn, 0],
    0x9da1a3,
  );
  for (const back of [0, Math.PI]) {
    const out = 0.035;
    const corner = (across: number, upwards: number): [number, number, number] => [
      x + ((across * width) / 2) * Math.cos(turn + back) + out * Math.sin(turn + back),
      ground + top - height / 2 + (upwards * height) / 2,
      z - ((across * width) / 2) * Math.sin(turn + back) + out * Math.cos(turn + back),
    ];
    site.batch.quad(material, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], 1, 1);
  }
  site.addObstacle(x, z, 0.14);
}

/** Bollards, bins and the yellow box */
export function drawBollardsAndBins(site: LoungeSite): void {
  const { batch, place } = site;
  const round = site.tools.shapes.cylinder;
  for (const [x, z] of place.bollards) {
    batch.box([x, 0.45, z], [0.13, 0.95, 0.13], 0xa9adae, 0, round);
    site.addObstacle(x, z, 0.1);
  }
  for (const [x, z] of place.bins) {
    batch.box([x, 0.5, z], [0.4, 1, 0.4], 0xa4a8aa, 0, round);
    batch.box([x, 1.02, z], [0.42, 0.06, 0.42], 0x5c6062, 0.3, round);
    site.addObstacle(x, z, 0.25);
  }
  const {
    at: [x, z],
    turn,
  } = place.crate;
  batch.box([x, 0.3, z], [0.95, 0.55, 0.7], 0xb5ac98, turn);
  batch.box([x, 0.64, z], [1, 0.16, 0.75], 0xe0b02f, turn);
}

function drawTable(
  site: LoungeSite,
  [x, z, hasParasol]: readonly [number, number, boolean],
  [turn, color]: [number, number],
): void {
  const { batch } = site;
  const round = site.tools.shapes.cylinder;
  batch.box([x, 0.37, z], [0.06, 0.74, 0.06], 0x6b7073, 0, round);
  batch.box([x, 0.75, z], [0.75, 0.04, 0.75], color, turn);
  for (let seat = 0; seat < 4; seat++) {
    const side = turn + (seat * Math.PI) / 2;
    const [sx, sz] = [x + 0.72 * Math.sin(side), z + 0.72 * Math.cos(side)];
    batch.box([sx, 0.45, sz], [0.42, 0.04, 0.42], color, side);
    batch.box([sx + 0.2 * Math.sin(side), 0.68, sz + 0.2 * Math.cos(side)], [0.42, 0.38, 0.04], color, side);
    for (const leg of [-1, 1])
      batch.box(
        [sx + leg * 0.18 * Math.cos(side), 0.22, sz - leg * 0.18 * Math.sin(side)],
        [0.03, 0.44, 0.36],
        0x8c9193,
        side,
      );
  }
  if (hasParasol) {
    batch.box([x, 1.35, z], [0.05, 2.7, 0.05], 0xd8d8d4, 0, round);
    batch.box([x, 2.5, z], [3, 0.55, 3], 0xf1efe8, turn, site.surroundings.umbrella);
  }
  site.tools.addServedTable({ x, z, seats: seatsAround([x, z], turn, 4, 0.72) });
  site.addObstacle(x, z, 0.75);
}

/** Garden restaurant before the yellow house and white chairs before the grey one */
export function drawTables(site: LoungeSite): void {
  for (const { turn, color, tables } of [site.place.gardenTables, site.place.whiteTables])
    for (const table of tables) drawTable(site, table, [turn, colorNumber(color)]);
}
