import type { Point } from '../../shared/geometry';

/** A straight piece of a street between two points. */
export type StreetPiece = readonly [from: Point, to: Point];

/** Loaded part of the city. Points of a road are pairs in centimetres around the middle of the tile. */
export interface RoadTile {
  cx: number;
  cz: number;
  roads: readonly (readonly [
    name: unknown,
    kind: unknown,
    isBridge: unknown,
    width: unknown,
    points: readonly number[],
  ])[];
}

const RADIUS = 70;
const SIZE = RADIUS * 2 + 1;
const STREET_STEP_M = 4;
/** Without a street nearby, for example in the wood, every free point of a coarse grid is a start */
const GRID_STEP = 5;

export function* streetPieces({ cx, cz, roads }: RoadTile): Generator<StreetPiece> {
  for (const [, , isBridge, , points] of roads) {
    if (isBridge) continue;
    const at = (i: number): Point => ({ x: cx + (points[i] ?? 0) / 100, z: cz + (points[i + 1] ?? 0) / 100 });
    for (let i = 2; i < points.length; i += 2) yield [at(i - 2), at(i)];
  }
}

/** Cells of one metre around a place that can be reached on foot. Cell (RADIUS, RADIUS) is the place itself. */
class ReachableCells {
  readonly #visited = new Uint8Array(SIZE * SIZE);
  readonly #isFree: (i: number, j: number) => boolean;
  readonly cells: [i: number, j: number][] = [];

  constructor(isFree: (i: number, j: number) => boolean) {
    this.#isFree = isFree;
  }

  add(i: number, j: number): void {
    if (i < 0 || j < 0 || i >= SIZE || j >= SIZE || this.#visited[j * SIZE + i]) return;
    this.#visited[j * SIZE + i] = 1;
    if (this.#isFree(i, j)) this.cells.push([i, j]);
  }

  /** The list grows while it is read, until all neighbours are in it. */
  spread(): void {
    for (const [i, j] of this.cells) {
      this.add(i + 1, j);
      this.add(i - 1, j);
      this.add(i, j + 1);
      this.add(i, j - 1);
    }
  }
}

function addStreet(reachable: ReachableCells, [from, to]: StreetPiece, { x, z }: Point): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / STREET_STEP_M));
  for (let step = 0; step <= steps; step++) {
    reachable.add(
      Math.round(from.x + ((to.x - from.x) * step) / steps - x + RADIUS),
      Math.round(from.z + ((to.z - from.z) * step) / steps - z + RADIUS),
    );
  }
}

/**
 * The closest place to `target` that can be reached from a street on foot, so that nobody lands in a closed
 * courtyard. Null if there is none within 70 m.
 */
export function nearestOutside(
  target: Point,
  streets: Iterable<StreetPiece>,
  isFree: (x: number, z: number) => boolean,
): Point | null {
  const placeOf = (i: number, j: number): Point => ({ x: target.x + i - RADIUS, z: target.z + j - RADIUS });
  const reachable = new ReachableCells((i, j) => {
    const { x, z } = placeOf(i, j);
    return isFree(x, z);
  });
  for (const piece of streets) addStreet(reachable, piece, target);
  if (reachable.cells.length === 0) {
    for (let j = 0; j < SIZE; j += GRID_STEP) for (let i = 0; i < SIZE; i += GRID_STEP) reachable.add(i, j);
  }
  reachable.spread();

  let best: Point | null = null;
  let shortest = Infinity;
  for (const [i, j] of reachable.cells) {
    const distance = Math.hypot(i - RADIUS, j - RADIUS);
    if (distance >= shortest) continue;
    shortest = distance;
    best = placeOf(i, j);
  }
  return best;
}
