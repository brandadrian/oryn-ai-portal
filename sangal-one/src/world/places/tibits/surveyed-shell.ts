import type { TibitsContent } from '../../../content/schemas/tibits';
import type { CityTile } from '../../../domain/city/tile';
import type { Position } from '../../../shared/geometry';
import {
  alongWall,
  forEachTriangle,
  roofPicture,
  steepnessOf,
  type Triangle,
} from '../../city/measured-triangles';
import type { HouseDrawing } from './house-drawing';

type Range = readonly [first: number, count: number];
/** What the survey gives of a house: its triangles in the tile */
export type SurveyedTile = Pick<CityTile, 'houses' | 'shapes' | 'cx' | 'cz'>;

const ROOF_PICTURE_M = 2.4;
const WALL_PICTURE_M = 4;
const LEVEL = 0.1;
/** The surveyed tower is a little wider than the wall, its roof stands out */
const TOWER_MARGIN_M = 0.7;
const FRONT_MARGIN_M = 0.5;

function rangesOf(tile: SurveyedTile, houseId: string): { roof: Range; walls: Range } | undefined {
  let [roofAt, wallAt] = [0, tile.houses.reduce((sum, house) => sum + house.r, 0)];
  for (const house of tile.houses) {
    if (house.id === houseId) return { roof: [roofAt, house.r], walls: [wallAt, house.w] };
    roofAt += house.r;
    wallAt += house.w;
  }
  return undefined;
}

const isAtTower = ({ tower }: TibitsContent, triangle: Triangle): boolean =>
  triangle.every(
    ([x, , z]) => Math.hypot(x - tower.centre[0], z - tower.centre[1]) < tower.radius + TOWER_MARGIN_M,
  );

/** True if the corner stands on the line of a front */
function isOnFront([x, , z]: Position, { from, to }: TibitsContent['fronts'][number]): boolean {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dz);
  const along = ((x - from[0]) * dx + (z - from[1]) * dz) / length;
  const away = Math.abs((x - from[0]) * dz - (z - from[1]) * dx) / length;
  return away < FRONT_MARGIN_M && along > -FRONT_MARGIN_M && along < length + FRONT_MARGIN_M;
}

/** Roof and back walls as they were surveyed. The fronts and the tower are left out, they are drawn by hand. */
export function drawSurveyedShell({ main, materials, content }: HouseDrawing, tile: SurveyedTile): void {
  const ranges = rangesOf(tile, content.houseId);
  if (!ranges) return;
  const offset = { x: tile.cx, z: tile.cz };
  forEachTriangle(
    tile.shapes,
    ranges.roof,
    (triangle, normal) => {
      if (isAtTower(content, triangle)) return;
      const material = steepnessOf(normal) < LEVEL ? materials.metal : materials.tiles;
      main.triangle(
        material,
        triangle,
        triangle.flatMap((corner) => roofPicture(corner, normal, ROOF_PICTURE_M)),
      );
    },
    offset,
  );
  forEachTriangle(
    tile.shapes,
    ranges.walls,
    (triangle, normal) => {
      const isReplaced =
        isAtTower(content, triangle) ||
        content.fronts.some((front) => triangle.every((corner) => isOnFront(corner, front)));
      if (isReplaced) return;
      main.triangle(
        materials.stone,
        triangle,
        triangle.flatMap((corner) => [
          alongWall(corner, normal) / WALL_PICTURE_M,
          corner[1] / WALL_PICTURE_M,
        ]),
      );
    },
    offset,
  );
}
