import { isLineFree, type Point } from '../../shared/geometry';
import type { VehicleBody } from './bystander';
import { streetsLast } from './streets-last';

const CELL_M = 0.5;
const HALF = 68;
const WIDTH = HALF * 2 + 1;
const NEIGHBOURS = [1, -1, WIDTH, -WIDTH, WIDTH + 1, WIDTH - 1, 1 - WIDTH, -1 - WIDTH];
/** Close to the start narrow places are allowed, otherwise nobody gets away from a wall. */
const START_RADIUS = 1.3;
const START_CLEARANCE = 0.1;
const CLEARANCE = 0.45;
const LINE_CLEARANCE = 0.4;
const VEHICLE_CLEARANCE = 0.5;
const VEHICLE_RANGE = 45;
const LONGEST_TRAIL = 400;
const LINE_STEP_M = 0.3;
/** A straight way may lie on a street this far, which is enough to go across most of them in one go */
const LONGEST_SHORT_CUT_M = 9;

export interface WalkSpace {
  /** Distance to the next wall in metres. */
  clearanceAt: (x: number, z: number) => number;
  vehicles: () => readonly VehicleBody[];
  distanceToVehicle: (vehicle: VehicleBody, x: number, z: number) => number;
  /** Ways lead over a street only where there is no other, and then by the shortest way across */
  isStreet?: (x: number, z: number) => boolean;
}

/** All cells that can be reached on foot from one place. Each one knows the cell it was reached from. */
export class WalkNet {
  /** Reached cells, the nearest first, but those beyond a street after all others. */
  readonly cells: number[] = [HALF * WIDTH + HALF];
  readonly #cameFrom = new Int32Array(WIDTH * WIDTH).fill(-1);
  readonly #start: Point;
  readonly #isStreet: (x: number, z: number) => boolean;

  constructor(start: Point, space: WalkSpace) {
    this.#start = { x: start.x, z: start.z };
    const vehicles = space
      .vehicles()
      .filter(
        (vehicle) =>
          Math.abs(vehicle.x - start.x) < VEHICLE_RANGE && Math.abs(vehicle.z - start.z) < VEHICLE_RANGE,
      );
    this.#isStreet = space.isStreet ?? (() => false);
    this.#spread((x, z) => {
      const isNearStart = Math.hypot(x - start.x, z - start.z) < START_RADIUS;
      return !(
        space.clearanceAt(x, z) < (isNearStart ? START_CLEARANCE : CLEARANCE) ||
        vehicles.some((vehicle) => space.distanceToVehicle(vehicle, x, z) < VEHICLE_CLEARANCE)
      );
    });
  }

  placeOf(cell: number): Point {
    return {
      x: this.#start.x + ((cell % WIDTH) - HALF) * CELL_M,
      z: this.#start.z + (Math.floor(cell / WIDTH) - HALF) * CELL_M,
    };
  }

  cellAt({ x, z }: Point): number {
    const row = Math.round((z - this.#start.z) / CELL_M) + HALF;
    return row * WIDTH + Math.round((x - this.#start.x) / CELL_M) + HALF;
  }

  /** The way from a cell back to the start, empty if the cell cannot be reached. */
  trailFrom(cell: number): Point[] {
    const trail: Point[] = [];
    let current = cell;
    while (trail.length < LONGEST_TRAIL) {
      const previous = this.#cameFrom[current] ?? -1;
      if (previous < 0) break;
      trail.push(this.placeOf(current));
      if (previous === current) break;
      current = previous;
    }
    return trail;
  }

  #spread(isFree: (x: number, z: number) => boolean): void {
    const [first = 0] = this.cells;
    this.#cameFrom[first] = first;
    const later: number[] = [];
    for (const cell of streetsLast(this.cells, later)) {
      const column = cell % WIDTH;
      const row = Math.floor(cell / WIDTH);
      if (column < 1 || row < 1 || column > WIDTH - 2 || row > WIDTH - 2) continue;
      for (const step of NEIGHBOURS) {
        const next = cell + step;
        if ((this.#cameFrom[next] ?? 0) >= 0) continue;
        const { x, z } = this.placeOf(next);
        if (!isFree(x, z)) continue;
        this.#cameFrom[next] = cell;
        (this.#isStreet(x, z) ? later : this.cells).push(next);
      }
    }
  }
}

/** Can somebody walk straight from one place to the other? */
export const isWayOpen = (from: Point, to: Point, space: Pick<WalkSpace, 'clearanceAt'>): boolean =>
  isLineFree(from, to, LINE_STEP_M, (x, z) => space.clearanceAt(x, z) >= LINE_CLEARANCE);

/** Cutting a corner must not become a walk along a street */
export function staysOffStreet(from: Point, to: Point, isStreet: WalkSpace['isStreet']): boolean {
  if (!isStreet) return true;
  let onStreet = 0;
  return isLineFree(from, to, LINE_STEP_M, (x, z) => {
    if (isStreet(x, z)) onStreet += LINE_STEP_M;
    return onStreet < LONGEST_SHORT_CUT_M;
  });
}
