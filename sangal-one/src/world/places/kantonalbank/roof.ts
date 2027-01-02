import type { MeasuredHouse } from '../../../domain/city/old-town-walls';
import type { Position } from '../../../shared/geometry';
import {
  alongWall,
  forEachTriangle,
  roofPicture,
  type Normal,
  type Triangle,
} from '../../city/measured-triangles';
import type { OutlineSide } from '../../building-kit/masonry/outline';
import type { BankDrawing } from './bank-drawing';
import { BAND, PARAPET } from './storeys';

/** What the survey gives of the old town */
export interface SurveyedTown {
  houses: readonly MeasuredHouse[];
  shapes: Int16Array;
  /** The triangles of all walls follow after this many of roofs */
  roofs: number;
}

const PICTURE_M = 4;
const ON_FRONT_M = 0.7;
/** The survey has small pieces at the corners that the fronts cover */
const PAST_END_M = 2.2;
const COLUMN_M = 0.5;
const SINK_M = 0.6;
/** Flat roof of the single storey that stands out at the southern corner */
const ANNEX_TOP = 7.2;

const isOnSide = ([x, , z]: Position, { surface, length }: OutlineSide): boolean => {
  const [fromX, , fromZ] = surface.at(0, 0, 0);
  const [toX, , toZ] = surface.at(length, 0, 0);
  const [dx, dz] = [(toX - fromX) / length, (toZ - fromZ) / length];
  const along = (x - fromX) * dx + (z - fromZ) * dz;
  const away = Math.abs((x - fromX) * dz - (z - fromZ) * dx);
  return away < ON_FRONT_M && along > -PAST_END_M && along < length + PAST_END_M;
};

const lowestOf = (triangle: Triangle): number => Math.min(...triangle.map(([, up]) => up));
const highestOf = (triangle: Triangle): number => Math.max(...triangle.map(([, up]) => up));

/** Edges that belong to one triangle only, which is the outline of them all */
function outlineOf(triangles: readonly Triangle[]): (readonly [Position, Position])[] {
  const edges = new Map<string, readonly [Position, Position]>();
  const keyOf = ([x, , z]: Position): string => `${x.toFixed(1)},${z.toFixed(1)}`;
  for (const [first, second, third] of triangles)
    for (const edge of [
      [first, second],
      [second, third],
      [third, first],
    ] as const) {
      const back = `${keyOf(edge[1])}|${keyOf(edge[0])}`;
      if (!edges.delete(back)) edges.set(`${keyOf(edge[0])}|${keyOf(edge[1])}`, edge);
    }
  return [...edges.values()];
}

/** The roof of the annex goes on from the band: as thick, with the same edge and ceiling, on a few columns */
function drawAnnex(
  { main, materials, colors, content, groundAt }: BankDrawing,
  roof: readonly Triangle[],
): void {
  const lowered = ([x, , z]: Position): Position => [x, BAND[0], z];
  for (const [first, second, third] of roof)
    main.triangle(materials.soffit, [lowered(first), lowered(second), lowered(third)], [0, 0, 1, 0, 1, 1]);
  for (const [from, to] of outlineOf(roof)) {
    const length = Math.hypot(to[0] - from[0], to[2] - from[2]) / PICTURE_M;
    const height = (from[1] - BAND[0]) / PICTURE_M;
    main.quad(materials.concrete, [lowered(from), lowered(to), to, from], length, height);
  }
  for (const [x, z] of content.annex.columns) {
    const foot = groundAt(x, z) - SINK_M;
    main.part('part', [x, (foot + BAND[0]) / 2, z], [COLUMN_M, BAND[0] - foot, COLUMN_M], 0, colors.concrete);
  }
}

function drawWall({ main, materials }: BankDrawing, triangle: Triangle, normal: Normal): void {
  const isAboveRoof = lowestOf(triangle) > PARAPET[0] - 0.5;
  const pictures = triangle.flatMap((corner) => [
    alongWall(corner, normal) / PICTURE_M,
    corner[1] / PICTURE_M,
  ]);
  main.triangle(isAboveRoof ? materials.cladding : materials.concrete, triangle, pictures);
}

/** Roofs, the storey on top and the staircases as they were surveyed. The fronts are drawn by hand. */
export function drawSurveyedRest(bank: BankDrawing, town: SurveyedTown, sides: readonly OutlineSide[]): void {
  let [roofAt, wallAt] = [0, town.roofs];
  for (const [id, , , , roofs, walls] of town.houses) {
    if (id === bank.content.houseId) {
      const annex: Triangle[] = [];
      forEachTriangle(town.shapes, [roofAt, roofs], (triangle, normal) => {
        const isLow = highestOf(triangle) < ANNEX_TOP;
        // Elsewhere the survey took the band for a low roof
        if (isLow && triangle.some(([x]) => x > bank.content.annex.eastEdge)) return;
        if (isLow) annex.push(triangle);
        const pictures = triangle.flatMap((corner) => roofPicture(corner, normal, PICTURE_M));
        bank.main.triangle(bank.materials.roof, triangle, pictures);
      });
      drawAnnex(bank, annex);
      forEachTriangle(town.shapes, [wallAt, walls], (triangle, normal) => {
        const isFront = sides.some((side) => triangle.every((corner) => isOnSide(corner, side)));
        if (!isFront && highestOf(triangle) > ANNEX_TOP) drawWall(bank, triangle, normal);
      });
    }
    roofAt += roofs;
    wallAt += walls;
  }
}
