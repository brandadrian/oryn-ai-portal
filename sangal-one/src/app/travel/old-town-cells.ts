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

/** How long painting may hold the game back in one go */
const SLICE_MS = 6;

/**
 * All places of the old town that can be reached on foot from the stops of the tour. Finding them takes a while, so it
 * can be done in small steps beforehand. Whoever needs them earlier gets them at once.
 */
export class OldTownCells {
  readonly #obstacles: OldTownObstacles;
  readonly #starts: readonly Point[];
  #context: CanvasRenderingContext2D | undefined;
  #row = 0;
  #cells: WalkableCells | undefined;

  constructor(obstacles: OldTownObstacles, starts: readonly Point[]) {
    this.#obstacles = obstacles;
    this.#starts = starts;
  }

  /** Do the cells exist already? */
  get isReady(): boolean {
    return this.#cells !== undefined;
  }

  /** Paints for a few milliseconds and returns true when everything is done. */
  prepare(now: () => number = () => performance.now()): boolean {
    const until = now() + SLICE_MS;
    while (this.#row < OLD_TOWN_GRID.rows) {
      this.#paintRow();
      if (now() >= until) return false;
    }
    this.get();
    return true;
  }

  get(): WalkableCells {
    if (this.#cells) return this.#cells;
    while (this.#row < OLD_TOWN_GRID.rows) this.#paintRow();
    const { columns, rows } = OLD_TOWN_GRID;
    const pixels = this.#canvas().getImageData(0, 0, columns, rows).data;
    this.#cells = new WalkableCells(OLD_TOWN_GRID, (cell) => Boolean(pixels[cell * 4 + 3]), this.#starts);
    return this.#cells;
  }

  /** The canvas with the round obstacles painted. Every painted pixel is blocked. */
  #canvas(): CanvasRenderingContext2D {
    if (this.#context) return this.#context;
    const { west, north, columns, rows, size } = OLD_TOWN_GRID;
    const canvas = document.createElement('canvas');
    canvas.width = columns;
    canvas.height = rows;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('The browser does not offer a canvas to paint on');
    context.scale(1 / size, 1 / size);
    context.translate(-west, -north);
    for (const [x, z, radius] of this.#obstacles.round) {
      context.beginPath();
      context.arc(x, z, radius + OBSTACLE_DISTANCE_M, 0, FULL_CIRCLE);
      context.fill();
    }
    this.#context = context;
    return context;
  }

  /** Paints the houses of one row of cells. */
  #paintRow(): void {
    const { west, north, columns, size } = OLD_TOWN_GRID;
    const context = this.#canvas();
    const { isHouse } = this.#obstacles;
    const z = this.#row * size + north;
    for (let i = 0; i < columns; i++) {
      const x = i * size + west;
      const isNearHouse = [-HOUSE_DISTANCE_M, HOUSE_DISTANCE_M].some(
        (side) => isHouse(x + side, z - HOUSE_DISTANCE_M) || isHouse(x + side, z + HOUSE_DISTANCE_M),
      );
      if (isNearHouse) context.fillRect(x - 0.05, z - 0.05, 0.1, 0.1);
    }
    this.#row++;
  }
}

/** The cell that a place falls into, as a place. */
export function toCellPlace({ x, z }: Point): Point {
  const { west, north, size } = OLD_TOWN_GRID;
  return {
    x: Math.round((x - west) / size) * size + west,
    z: Math.round((z - north) / size) * size + north,
  };
}
