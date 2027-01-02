import { WalkableCells, type CellGrid } from '../../domain/map/walkable-cells';
import type { Point } from '../../shared/geometry';

/** The old town in cells of half a metre */
export const OLD_TOWN_GRID: CellGrid = { west: -283, north: -354, columns: 882, rows: 1090, size: 0.5 };
/** Nobody stands closer to houses and to round obstacles than this */
const HOUSE_DISTANCE_M = 0.35;
const OBSTACLE_DISTANCE_M = 0.3;
const FULL_CIRCLE = 7;

export interface OldTownObstacles {
  isHouse: (x: number, z: number) => boolean;
  /** Trees, lamps and monuments with their radius */
  round: readonly (readonly [x: number, z: number, radius: number])[];
}

/** Paints everything that is in the way, one pixel per cell. Every painted pixel is blocked. */
function paintObstacles({ isHouse, round }: OldTownObstacles): Uint8ClampedArray {
  const { west, north, columns, rows, size } = OLD_TOWN_GRID;
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The browser does not offer a canvas to paint on');
  context.scale(1 / size, 1 / size);
  context.translate(-west, -north);
  for (const [x, z, radius] of round) {
    context.beginPath();
    context.arc(x, z, radius + OBSTACLE_DISTANCE_M, 0, FULL_CIRCLE);
    context.fill();
  }
  const isNearHouse = (x: number, z: number): boolean =>
    [-HOUSE_DISTANCE_M, HOUSE_DISTANCE_M].some(
      (side) => isHouse(x + side, z - HOUSE_DISTANCE_M) || isHouse(x + side, z + HOUSE_DISTANCE_M),
    );
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const x = i * size + west;
      const z = j * size + north;
      if (isNearHouse(x, z)) context.fillRect(x - 0.05, z - 0.05, 0.1, 0.1);
    }
  return context.getImageData(0, 0, columns, rows).data;
}

/** All places of the old town that can be reached on foot from the stops of the tour. */
export function createOldTownCells(obstacles: OldTownObstacles, starts: readonly Point[]): WalkableCells {
  const pixels = paintObstacles(obstacles);
  return new WalkableCells(OLD_TOWN_GRID, (cell) => Boolean(pixels[cell * 4 + 3]), starts);
}
