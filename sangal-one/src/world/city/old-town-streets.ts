import type { Material, MeshStandardMaterial } from 'three';
import { clipToOldTown, type GroundPoint } from '../../domain/city/old-town-area';
import { roundCorners } from '../../domain/city/smooth-line';
import { buildFlushStreets, type PavedStreet } from '../../domain/city/street-strips';
import type { Random } from '../../shared/random';
import type { CityBatch } from '../building-kit/city-batch';
import { addGrain, paintTexture } from '../rendering/canvas-texture';
import { createPlacedSurface, createSurface } from '../rendering/materials';

/** Number, line or outline, use of a building, kind of street, name. The rest of the entry is not used */
export type MapLine = readonly [
  id: string,
  points: readonly GroundPoint[],
  building: string | null,
  street: string | null,
  name: string | null,
  ...unknown[],
];

/** Ways without asphalt: the paving of the old town shows there */
const PAVED_KINDS = ['pedestrian', 'footway', 'steps', 'path', 'cycleway', 'corridor', 'platform'];
const HALF_WIDTH_M: Partial<Record<string, number>> = { service: 2.1, residential: 3 };
const USUAL_HALF_WIDTH_M = 4;
const KERB_COLOR = 0xb9b4aa;
const METRES_PER_PICTURE = 6;
const MEADOW_UP_M = 0.012;
/** Service ways on the abbey square are paved */
const ABBEY_SQUARE = { minX: -78, maxX: 96, minZ: 65, maxZ: 151 };
const ABBEY_PAVING = { minX: -80, maxX: 118, minZ: 70, maxZ: 154 };

const isFarFrom = ([x, z]: GroundPoint): boolean => x < -340 || x > 220 || z < -410 || z > 250;
const isOnAbbeySquare = ([x, z]: GroundPoint): boolean =>
  x > ABBEY_SQUARE.minX && x < ABBEY_SQUARE.maxX && z > ABBEY_SQUARE.minZ && z < ABBEY_SQUARE.maxZ;

/** Meadows and streets with asphalt. Returns all streets that have a name. */
export function drawStreets(
  batch: CityBatch,
  lines: readonly MapLine[],
  { grass, street, kerb }: { grass: Material; street: Material; kerb: Material },
): [line: readonly GroundPoint[], name: string][] {
  const named: [readonly GroundPoint[], string][] = [];
  const streets: PavedStreet[] = [];
  for (const [, points, building, kind, name] of lines) {
    if (points.every(isFarFrom) || building) continue;
    if (!kind) {
      const meadow = clipToOldTown(points, true);
      if (meadow.length > 2) batch.area(grass, meadow, MEADOW_UP_M);
      continue;
    }
    if (name) named.push([points, name]);
    const isPaved = PAVED_KINDS.includes(kind) || (kind === 'service' && points.some(isOnAbbeySquare));
    if (isPaved) continue;
    const line = clipToOldTown(points).map(([x, z]) => ({ x, z }));
    streets.push({ line, half: HALF_WIDTH_M[kind] ?? USUAL_HALF_WIDTH_M });
  }
  const strips = buildFlushStreets(streets);
  addTriangles(batch, street, strips.asphalt);
  addTriangles(batch, kerb, strips.kerb);
  return named;
}

function addTriangles(batch: CityBatch, material: Material, corners: readonly number[]): void {
  const [positions, uvs] = batch.trianglesOf(material);
  for (let i = 0; i < corners.length; i += 3) {
    const [x = 0, y = 0, z = 0] = corners.slice(i, i + 3);
    positions.push(x, y, z);
    uvs.push(x / METRES_PER_PICTURE, z / METRES_PER_PICTURE);
  }
}

/** Row of light stones along the asphalt */
export function createKerb(): MeshStandardMaterial {
  const material = createSurface(null, KERB_COLOR);
  material.userData = { ground: true };
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = -4;
  return material;
}

export function drawAbbeyPaving(batch: CityBatch, paving: Material): void {
  const { minX, maxX, minZ, maxZ } = ABBEY_PAVING;
  batch.quad(paving, [
    [minX, 0, maxZ],
    [maxX, 0, maxZ],
    [maxX, 0, minZ],
    [minX, 0, minZ],
  ]);
}

const SETTS_PX = { width: 1024, height: 512 };
const SETTS_IN_ROW = 42;
const SETTS_COLOR = 0xd6d2cb;

/** Paving with small stones and a row of slabs in the middle. */
export function createSetts(random: Random): MeshStandardMaterial {
  const { width, height } = SETTS_PX;
  const picture = paintTexture(width, height, (context, fill) => {
    fill(0, 0, width, height, '#6d6963');
    const stone = width / SETTS_IN_ROW;
    for (let column = 0; column < SETTS_IN_ROW; column++)
      for (let top = -(column % 2) * 9; top < height;) {
        const length = 14 + random() * 12;
        const tone = 118 + random() * 44;
        const color = [tone, tone * 0.965, tone * 0.9].map(Math.trunc).join(',');
        fill(column * stone + 1.5, top + 1.5, stone - 3, length - 3, `rgb(${color})`);
        fill(column * stone + 3, top + 3, stone - 7, 2, '#ffffff1c');
        top += length;
      }
    for (let top = 0; top < height; top += 64) {
      fill(492, top + 1, 40, 62, '#a9a59c');
      fill(492, top, 40, 2, '#5d5953');
    }
    addGrain(context, 14, random);
  });
  const material = createPlacedSurface(picture, SETTS_COLOR);
  // Lies on the ground like a street instead of at its own height
  material.userData = { ground: true };
  material.polygonOffset = true;
  material.polygonOffsetFactor = material.polygonOffsetUnits = -4;
  return material;
}

type Edges = readonly [leftX: number, leftZ: number, rightX: number, rightZ: number];
const SETTS_HALF_WIDTH_M = 6.4;
const SETTS_UP_M = 0.01;
const SETTS_STEP_M = 4;

/** Left and right edge of a street at every corner of its middle line. */
function edgesAlong(line: readonly GroundPoint[]): Edges[] {
  return line.map(([x, z], index) => {
    const before = line[Math.max(0, index - 1)] ?? [x, z];
    const after = line[Math.min(line.length - 1, index + 1)] ?? [x, z];
    const [dx, dz] = [after[0] - before[0], after[1] - before[1]];
    const length = Math.hypot(dx, dz);
    const [sideX, sideZ] = [(dz / length) * SETTS_HALF_WIDTH_M, (dx / length) * SETTS_HALF_WIDTH_M];
    return [x - sideX, z + sideZ, x + sideX, z - sideZ];
  });
}

/** Paves a street along its middle line, in short pieces so that it follows the ground. */
export function drawSetts(batch: CityBatch, setts: Material, corners: readonly GroundPoint[]): void {
  const line = roundCorners(corners.map(([x, z]) => ({ x, z }))).map(({ x, z }): GroundPoint => [x, z]);
  const edges = edgesAlong(line);
  let along = 0;
  for (const [index, end] of line.entries()) {
    const [start, from, to] = [line[index - 1], edges[index - 1], edges[index]];
    if (!start || !from || !to) continue;
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const pieces = Math.ceil(length / SETTS_STEP_M);
    const between = (share: number): Edges =>
      from.map((value, place) => value + (((to[place] ?? 0) - value) * share) / pieces) as unknown as Edges;
    for (let piece = 0; piece < pieces; piece++) {
      const [near, far] = [between(piece), between(piece + 1)];
      const [low, high] = [piece, piece + 1].map(
        (step) => (along + (length * step) / pieces) / SETTS_HALF_WIDTH_M,
      );
      const [first, second] = [
        [near[0], SETTS_UP_M, near[1]],
        [far[0], SETTS_UP_M, far[1]],
      ] as [[number, number, number], [number, number, number]];
      const third: [number, number, number] = [far[2], SETTS_UP_M, far[3]];
      const fourth: [number, number, number] = [near[2], SETTS_UP_M, near[3]];
      batch.triangle(setts, [first, second, third], [0, low ?? 0, 0, high ?? 0, 1, high ?? 0]);
      batch.triangle(setts, [first, third, fourth], [0, low ?? 0, 1, high ?? 0, 1, low ?? 0]);
    }
    along += length;
  }
}
