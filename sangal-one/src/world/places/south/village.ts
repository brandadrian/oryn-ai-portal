import type { Material } from 'three';
import type { HouseLookContent, SouthContent } from '../../../content/schemas/south';
import type { Random } from '../../../shared/random';
import { colorNumber } from '../../building-kit/wall-frame';
import { addGrain, paintTexture } from '../../rendering/canvas-texture';
import { createSurface } from '../../rendering/materials';
import { drawBench } from './bathing';
import { placeAt, type SouthSite } from './site';
import type { QuarterHouses, RandomFor, SouthTile } from './south-tile';

type Spot = readonly [number, number];
/** Two edges of a strip: x and z of one side, x and z of the other */
export type StripPoint = readonly [number, number, number, number];

const DRESSED = new Set(['town', 'villa', 'farm']);

export interface VillageMaterials {
  paver: Material;
  asphalt: Material;
}

/** Paving of small fields */
export const createPaver = (random: Random): Material =>
  createSurface(
    paintTexture(128, 128, (base, floor) => {
      floor(0, 0, 128, 128, '#b4ad9f');
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 9; x++) {
          const value = (150 + random() * 40) | 0;
          floor(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 14, `rgb(${value},${value - 5},${value - 14})`);
        }
      addGrain(base, 14, random);
    }),
  );

export const createAsphalt = (random: Random): Material =>
  createSurface(
    paintTexture(256, 256, (base2, floor2) => {
      floor2(0, 0, 256, 256, '#a29e98');
      for (let i = 0; i < 30; i++)
        floor2(
          random() * 256,
          random() * 256,
          10 + random() * 60,
          6 + random() * 40,
          random() < 0.5 ? '#00000012' : '#ffffff12',
        );
      addGrain(base2, 30, random);
    }),
  );

/** Look of a house in the form of the quarter builder */
export function toQuarterLook({
  wall,
  roof,
  shutter,
  beam,
  ...rest
}: HouseLookContent): Record<string, unknown> {
  return {
    ...rest,
    wall: colorNumber(wall),
    roof: colorNumber(roof),
    ...(shutter ? { shutter: colorNumber(shutter) } : {}),
    ...(beam ? { beam: colorNumber(beam) } : {}),
  };
}

/** Houses around the church get shingles, timber framing and shutters */
export function dressVillage(
  tile: SouthTile,
  village: SouthContent['village'],
  houses: QuarterHouses,
  randomFor: RandomFor,
): void {
  const [vx, vz] = village.middle;
  for (const rise of tile.houses as readonly (SouthTile['houses'][number] & {
    s: string;
    f: readonly number[][];
  })[]) {
    if (!DRESSED.has(rise.s)) continue;
    if (houses[rise.id]) continue;
    const corner = rise.f[0] ?? [0, 0];
    const atX = tile.cx + (corner[0] ?? 0) / 100;
    const atZ = tile.cz + (corner[1] ?? 0) / 100;
    if (Math.hypot(atX - vx, atZ - vz) > village.radius) continue;
    const radius = randomFor(Number(rise.id) + 7);
    const style = village.styles[Math.floor(radius() * village.styles.length)];
    houses[rise.id] = { ...(style ? toQuarterLook(style) : {}), floors: rise.s === 'villa' ? 2 : 3 };
  }
}

/** Fields of paving that follow the ground */
function pave(site: SouthSite, material: Material, [x0, z0]: Spot, [x1, z1]: Spot): void {
  const nx = 6;
  const nz = 4;
  const atY = (x: number, z: number): number => site.tools.groundAt(x, z) + 0.05;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const first = x0 + ((x1 - x0) * i) / nx;
      const second = x0 + ((x1 - x0) * (i + 1)) / nx;
      const third = z0 + ((z1 - z0) * j) / nz;
      const fourth = z0 + ((z1 - z0) * (j + 1)) / nz;
      site.batch.quad(
        material,
        [
          [first, atY(first, third), third],
          [second, atY(second, third), third],
          [second, atY(second, fourth), fourth],
          [first, atY(first, fourth), fourth],
        ],
        (second - first) / 2,
        (fourth - third) / 2,
      );
    }
}

function drawFountain({ tools, batch }: SouthSite, x: number, z: number): void {
  const { cylinder, ball } = tools.shapes;
  batch.box([x, 0.35, z], [4.2, 0.7, 4.2], 0xb9b2a2, 0, cylinder);
  batch.box([x, 0.75, z], [3.7, 0.2, 3.7], 0x5d9bb4, 0, cylinder);
  batch.box([x, 1.1, z], [0.7, 1.6, 0.7], 0xcfc7b4, 0, cylinder);
  batch.box([x, 1.9, z], [1.7, 0.22, 1.7], 0xcfc7b4, 0, cylinder);
  batch.box([x, 2.05, z], [1.4, 0.1, 1.4], 0x5d9bb4, 0, cylinder);
  batch.box([x, 2.5, z], [0.2, 0.9, 0.2], 0x5d9bb4, 0, cylinder);
  batch.box([x, 3.0, z], [0.5, 0.5, 0.5], 0xcfc7b4, 0, ball);
  tools.addObstacle({ x, z }, 2.2);
}

function drawBusStop(site: SouthSite, [x, z]: Spot, turn: number): void {
  const place = placeAt(site, x, z, turn);
  const { tools, batch } = site;
  const y = tools.groundAt(x, z);
  place.box([0, y + 0.08, 0], [4, 0.16, 1.7], 0x8d897f);
  for (const sign of [-1, 1]) place.box([sign * 1.9, y + 1.3, -0.7], [0.1, 2.5, 0.1], 0x3a3d3f);
  place.box([0, y + 2.6, 0], [4.3, 0.12, 2], 0x3a6b5a);
  place.box([0, y + 1.3, -0.78], [3.9, 2.3, 0.05], 0xd7e4e6);
  place.box([0, y + 0.5, -0.4], [2.2, 0.07, 0.5], 0x7b5b3d);
  const [atX2, , atZ2] = place.at(2.6, 0, 0.5);
  batch.box([atX2, 1.5, atZ2], [0.08, 3, 0.08], 0x555a5c, 0, tools.shapes.cylinder);
  batch.box([atX2, 3.1, atZ2], [0.7, 0.7, 0.06], 0xf2c21b, turn, tools.shapes.cylinder);
  tools.addObstacle({ x: atX2, z: atZ2 }, 0.2);
}

function drawStripPiece(
  site: SouthSite,
  material2: Material,
  [start, end]: readonly [StripPoint, StripPoint],
  lift: number,
): void {
  const at = (x: number, z: number): [number, number, number] => [x, site.tools.groundAt(x, z) + lift, z];
  const mid = (item: StripPoint): Spot => [(item[0] + item[2]) / 2, (item[1] + item[3]) / 2];
  const M1 = mid(start);
  const M2 = mid(end);
  site.batch.quad(material2, [at(start[0], start[1]), at(end[0], end[1]), at(...M2), at(...M1)], 0.14, 0.14);
  site.batch.quad(material2, [at(...M1), at(...M2), at(end[2], end[3]), at(start[2], start[3])], 0.14, 0.14);
}

/** Paved way on the ground */
export function drawStrip(
  site: SouthSite,
  material3: Material,
  points: readonly StripPoint[],
  lift = 0.06,
): void {
  for (let i = 1; i < points.length; i++) {
    const [first2, second2, third2, fourth2] = points[i - 1] ?? [0, 0, 0, 0];
    const [eave, floor3, base3, rise2] = points[i] ?? [0, 0, 0, 0];
    const count = Math.ceil(Math.hypot(eave - first2, floor3 - second2) / 1.5);
    const at = (item2: number): StripPoint => [
      first2 + (eave - first2) * item2,
      second2 + (floor3 - second2) * item2,
      third2 + (base3 - third2) * item2,
      fourth2 + (rise2 - fourth2) * item2,
    ];
    for (let j = 0; j < count; j++)
      drawStripPiece(site, material3, [at(j / count), at((j + 1) / count)], lift);
  }
}

/** Square in front of the church with fountain, bus stop and benches, the way and the crossing */
export function drawChurchSquare(site: SouthSite, { paver, asphalt }: VillageMaterials): void {
  drawStrip(site, asphalt, [
    [384.3, 897, 387.3, 897],
    [384.1, 908, 386.7, 908],
    [384.4, 920, 387.2, 920],
    [386.3, 932, 390.6, 932],
  ]);
  for (let i = 0; i < 7; i++)
    drawStrip(
      site,
      createSurface(null, 0xe2b23a),
      [
        [378 + i * 0.95, 919.4, 378.5 + i * 0.95, 919.4],
        [378 + i * 0.95, 922.6, 378.5 + i * 0.95, 922.6],
      ],
      0.05,
    );
  pave(site, paver, [392, 930], [424, 946]);
  drawFountain(site, 404, 936);
  drawBusStop(site, [393.5, 954], -1.35);
  for (const [x, z] of [
    [396, 932],
    [420, 948],
    [393, 941],
  ] as const)
    drawBench(site, [x, z], Math.atan2(x - 404, z - 936) + Math.PI);
}
