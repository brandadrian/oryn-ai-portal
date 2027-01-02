import type { BufferAttribute, Material, Object3D } from 'three';
import type { BlumenbergplatzContent, Pavement } from '../../../content/schemas/blumenbergplatz';
import type { CityBatch } from '../../building-kit/city-batch';
import { LEVELS, type GroundPainter } from './ground-painter';
import type { Levels, Outline, Pair } from './levels';

/** The street bands of the whole city are replaced only inside this area */
const STREET_AREA = { west: -345, east: -170, north: -345, south: -160 };
/** The ground of the city is lowered near the walls only inside this area */
const GROUND_AREA = { east: -190, north: -316, south: -135 };
const NEAR_WALL_M = 5.5;
const LOWER_M = 0.35;
const GRASS_M = 0.018;

/** What the paving needs from the city that is already drawn */
export interface CityGround {
  /** Street bands of the whole city, drawn before */
  street: Material;
  /** The measured ground of the city, as a grid of heights */
  groundMesh?: Object3D & { geometry?: { attributes: { position?: BufferAttribute } } };
}

export function isInsideOutline(outline: Outline, x: number, z: number): boolean {
  let isInside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [startX, startZ] = outline[i] ?? [0, 0];
    const [endX, endZ] = outline[j] ?? [0, 0];
    if (startZ > z !== endZ > z && x < ((endX - startX) * (z - startZ)) / (endZ - startZ) + startX)
      isInside = !isInside;
  }
  return isInside;
}

export const readAsphalt = (levels: Levels, asphalt: BlumenbergplatzContent['asphalt']): Pair[][] =>
  asphalt.map((outline) => outline.flatMap((piece) => ('wall' in piece ? levels.cornersOf(piece) : [piece])));

/** Leaves out the former simple street bands under the new asphalt */
export function removeOldStreet(batch: CityBatch, street: Material, asphalt: readonly Outline[]): void {
  const isInside = (x: number, z: number): boolean =>
    asphalt.some((outline) => isInsideOutline(outline, x, z));
  const [positions, uvs] = batch.faces.get(street) ?? [[], []];
  const [keptPositions, keptUvs]: [number[], number[]] = [[], []];
  for (let i = 0; i < positions.length / 9; i++) {
    const corners = positions.slice(i * 9, i * 9 + 9);
    const [x, z] = [0, 2].map(
      (corner) => ((corners[corner] ?? 0) + (corners[corner + 3] ?? 0) + (corners[corner + 6] ?? 0)) / 3,
    ) as [number, number];
    const { west, east, north, south } = STREET_AREA;
    if (
      x > west &&
      x < east &&
      z > north &&
      z < south &&
      isInside(x, z) &&
      [0, 3, 6].filter((corner) => isInside(corners[corner] ?? 0, corners[corner + 2] ?? 0)).length > 1
    )
      continue;
    keptPositions.push(...corners);
    keptUvs.push(...uvs.slice(i * 6, i * 6 + 6));
  }
  if (batch.faces.has(street)) batch.faces.set(street, [keptPositions, keptUvs]);
}

function isNearLine(line: Outline, x: number, z: number): boolean {
  return line.some(([endX, endZ], i) => {
    if (!i) return false;
    const [startX, startZ] = line[i - 1] ?? [0, 0];
    const share = Math.max(
      0,
      Math.min(
        1,
        ((x - startX) * (endX - startX) + (z - startZ) * (endZ - startZ)) /
          ((endX - startX) ** 2 + (endZ - startZ) ** 2),
      ),
    );
    return (
      Math.hypot(startX + (endX - startX) * share - x, startZ + (endZ - startZ) * share - z) < NEAR_WALL_M
    );
  });
}

/** Lowers the paving of the city under the asphalt near the walls, so that nothing shows through (only the picture, not the height) */
export function lowerGroundNearWalls(ground: CityGround, levels: Levels, asphalt: readonly Outline[]): void {
  const positions = ground.groundMesh?.geometry?.attributes.position;
  if (!positions) return;
  const walls = [levels.mainRoad.top, levels.mainRoad.foot, levels.railCut.top];
  for (let i = 0; i < positions.count; i++) {
    const [x, z] = [positions.getX(i), positions.getZ(i)];
    if (x > GROUND_AREA.east || z < GROUND_AREA.north || z > GROUND_AREA.south) continue;
    if (
      walls.some((wall) => isNearLine(wall, x, z)) &&
      asphalt.some((outline) => isInsideOutline(outline, x, z))
    )
      positions.setY(i, positions.getY(i) - LOWER_M);
  }
}

export function drawPavement(painter: GroundPainter, pavement: readonly Pavement[]): void {
  const { materials } = painter;
  for (const piece of pavement)
    if (piece.kind === 'kerb') painter.kerb(piece.line, piece.width);
    else painter.area(materials[piece.material], piece.outline, LEVELS[piece.level] + (piece.raise ?? 0));
}

export function drawGrass(painter: GroundPainter, grass: readonly Outline[]): void {
  for (const outline of grass) painter.area(painter.materials.grass, outline, GRASS_M);
}
