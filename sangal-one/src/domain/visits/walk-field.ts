import { streetsLast } from '../people/streets-last';
import { distanceBetween, type Point } from '../../shared/geometry';

const CELL_SIZE = 0.5;
const CELLS_TO_EDGE = 68;
const WIDTH = CELLS_TO_EDGE * 2 + 1;
const UNREACHED = -1;
const LONGEST_PATH = 400;
const NEIGHBOURS = [1, -1, WIDTH, -WIDTH, WIDTH + 1, WIDTH - 1, 1 - WIDTH, -1 - WIDTH];

/** All places within 34 m that can be reached on foot from a centre, and the way from each of them to the centre. */
export class WalkField {
  readonly center: Point;
  /** Reachable cells, the nearest first, but those beyond a street after all others. */
  readonly cells: readonly number[];
  #towardsCenter = new Int32Array(WIDTH * WIDTH).fill(UNREACHED);

  /** Ways lead over a street only where there is no other, and then by the shortest way across. */
  constructor(
    center: Point,
    isFree: (x: number, z: number) => boolean,
    isStreet: (x: number, z: number) => boolean = () => false,
  ) {
    this.center = { ...center };
    this.cells = this.#spread(isFree, isStreet);
  }

  placeOf(cell: number): Point {
    return {
      x: this.center.x + ((cell % WIDTH) - CELLS_TO_EDGE) * CELL_SIZE,
      z: this.center.z + (Math.floor(cell / WIDTH) - CELLS_TO_EDGE) * CELL_SIZE,
    };
  }

  /** The places from here to the centre, empty if there is no way. */
  pathFrom(place: Point): Point[] {
    const path: Point[] = [];
    let cell = this.#cellAt(place);
    while (path.length < LONGEST_PATH) {
      const next = this.#towardsCenter[cell] ?? UNREACHED;
      if (next === UNREACHED) return path;
      path.push(this.placeOf(cell));
      if (next === cell) return path;
      cell = next;
    }
    return path;
  }

  /** Reachable places in a ring around the centre. */
  placesBetween(nearest: number, farthest: number): Point[] {
    return this.cells
      .map((cell) => this.placeOf(cell))
      .filter((place) => {
        const distance = distanceBetween(place, this.center);
        return distance > nearest && distance < farthest;
      });
  }

  #cellAt({ x, z }: Point): number {
    const column = Math.round((x - this.center.x) / CELL_SIZE) + CELLS_TO_EDGE;
    const row = Math.round((z - this.center.z) / CELL_SIZE) + CELLS_TO_EDGE;
    const isInside = column >= 0 && row >= 0 && column < WIDTH && row < WIDTH;
    return isInside ? row * WIDTH + column : UNREACHED;
  }

  #spread(isFree: (x: number, z: number) => boolean, isStreet: (x: number, z: number) => boolean): number[] {
    const start = CELLS_TO_EDGE * WIDTH + CELLS_TO_EDGE;
    const reached = [start];
    const later: number[] = [];
    this.#towardsCenter[start] = start;
    for (const cell of streetsLast(reached, later)) {
      const column = cell % WIDTH;
      if (column < 1 || column > WIDTH - 2 || cell < WIDTH || cell >= WIDTH * (WIDTH - 1)) continue;
      for (const offset of NEIGHBOURS) {
        const neighbour = cell + offset;
        if (this.#towardsCenter[neighbour] !== UNREACHED) continue;
        const { x, z } = this.placeOf(neighbour);
        if (!isFree(x, z)) continue;
        this.#towardsCenter[neighbour] = cell;
        (isStreet(x, z) ? later : reached).push(neighbour);
      }
    }
    return reached;
  }
}
