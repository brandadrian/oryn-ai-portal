// Surfaces above and below the ground: bridges, platforms and underpasses. The ground itself is not part of it
import { clampToUnit, distanceBetween, isInOutline, LineFrame, type Point } from '../../shared/geometry';

const CELL_SIZE_M = 25;
/** Higher steps cannot be climbed */
export const STEP_UP_M = 0.7;

interface Surface {
  name?: string | null;
  /** Below the ground */
  under?: boolean;
  /** Below a roof although the ground is cut open there, so the camera stays low */
  roofed?: boolean;
  /** Thickness of a bridge */
  thick?: number;
}

/** Level area with any outline */
export interface Room extends Surface {
  /** Flat list x, z, x, z */
  ring: Float32Array;
  height: number;
}

/** Straight piece with a height at both ends */
export interface Strip extends Surface {
  ring?: undefined;
  frame: LineFrame;
  length: number;
  startHeight: number;
  endHeight: number;
  halfWidth: number;
  /** The surface reaches this far beyond its ends, so that no gap is left to the next one */
  before: number;
  after: number;
}

export type Floor = Room | Strip;

/** Turned rectangle around the start of its frame */
export interface Box {
  frame: LineFrame;
  halfLength: number;
  halfWidth: number;
}

/** Pier of a bridge, an obstacle up to its top */
export interface Post extends Box {
  top: number;
}

/** Furniture, an obstacle only at its own height */
export interface Prop extends Box {
  y: number;
}

export interface LevelCell {
  strips: Floor[];
  holes: Box[];
  walls: Box[];
  posts: Post[];
  props: Prop[];
}

export interface StripShape extends Surface {
  from: Point;
  to: Point;
  startHeight: number;
  endHeight: number;
  halfWidth: number;
  before?: number;
  after?: number;
}

interface Area {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const stripHeightAt = (strip: Strip, along: number): number =>
  strip.startHeight + (strip.endHeight - strip.startHeight) * clampToUnit(along / strip.length);

/** Height of the surface at a place, null beside it. */
export function heightOn(floor: Floor, x: number, z: number): number | null {
  if (floor.ring) return isInOutline(floor.ring, x, z) ? floor.height : null;
  const along = floor.frame.alongOf(x, z);
  if (along < -floor.before || along > floor.length + floor.after) return null;
  if (Math.abs(floor.frame.acrossOf(x, z)) > floor.halfWidth) return null;
  return stripHeightAt(floor, along);
}

export const isInBox = ({ frame, halfLength, halfWidth }: Box, x: number, z: number): boolean =>
  Math.abs(frame.alongOf(x, z)) < halfLength && Math.abs(frame.acrossOf(x, z)) < halfWidth;

/** Is the ground cut open here? */
export const isInHole = (cell: LevelCell, x: number, z: number): boolean =>
  cell.holes.some((hole) => isInBox(hole, x, z));

export function createStrip({ from, to, before = 0, after = 0, ...rest }: StripShape): Strip {
  const length = distanceBetween(from, to) || 0.01;
  return { ...rest, frame: LineFrame.between(from, to), length, before, after };
}

const around = ({ x, z }: Point, reach: number): Area => ({
  minX: x - reach,
  maxX: x + reach,
  minZ: z - reach,
  maxZ: z + reach,
});

function areaOf(points: readonly Point[], margin = 0): Area {
  const allX = points.map(({ x }) => x);
  const allZ = points.map(({ z }) => z);
  return {
    minX: Math.min(...allX) - margin,
    maxX: Math.max(...allX) + margin,
    minZ: Math.min(...allZ) - margin,
    maxZ: Math.max(...allZ) + margin,
  };
}

/** Divides the city into cells, so that a question about a place only looks at the surfaces near it. */
export class LevelMap {
  /** All openings in the ground */
  readonly holes: Box[] = [];
  readonly #cells = new Map<string, LevelCell>();

  cellAt(x: number, z: number): LevelCell | undefined {
    return this.#cells.get(`${Math.floor(x / CELL_SIZE_M)},${Math.floor(z / CELL_SIZE_M)}`);
  }

  addRoom(room: Room, outline: readonly Point[]): void {
    for (const cell of this.#cellsIn(areaOf(outline))) cell.strips.push(room);
  }

  addStrip(strip: Strip): void {
    const margin = strip.halfWidth + Math.max(strip.before, strip.after) + 1;
    const ends = [strip.frame, strip.frame.pointAt(strip.length, 0)];
    for (const cell of this.#cellsIn(areaOf(ends, margin))) cell.strips.push(strip);
  }

  addHole(hole: Box): void {
    this.holes.push(hole);
    for (const cell of this.#cellsAround(hole)) cell.holes.push(hole);
  }

  addWall(wall: Box): void {
    for (const cell of this.#cellsAround(wall)) cell.walls.push(wall);
  }

  /** `reach` is how far around `center` the post is looked for. */
  addPost(post: Post, center: Point, reach: number): void {
    for (const cell of this.#cellsIn(around(center, reach))) cell.posts.push(post);
  }

  addProp(prop: Prop, reach: number): void {
    for (const cell of this.#cellsIn(around(prop.frame, reach))) cell.props.push(prop);
  }

  /**
   * The highest surface that someone at the height `from` can stand on. `floor` is null on the ground,
   * `height` is null where there is only a hole.
   */
  findSurface(
    { x, z }: Point,
    from: number,
    ground: number,
    stepUp = STEP_UP_M,
  ): { height: number | null; floor: Floor | null } {
    const cell = this.cellAt(x, z);
    if (!cell) return { height: ground, floor: null };
    const isGroundAbove =
      ground > from + stepUp && cell.strips.some((floor) => floor.under && heightOn(floor, x, z) !== null);
    let height = isGroundAbove || isInHole(cell, x, z) ? null : ground;
    let found: Floor | null = null;
    for (const floor of cell.strips) {
      const candidate = heightOn(floor, x, z);
      if (candidate === null || candidate > from + stepUp) continue;
      if (height === null || candidate > height) {
        height = candidate;
        found = floor;
      }
    }
    return { height, floor: found };
  }

  #cellsAround(box: Box): LevelCell[] {
    return this.#cellsIn(around(box.frame, box.halfLength + box.halfWidth));
  }

  #cellsIn({ minX, maxX, minZ, maxZ }: Area): LevelCell[] {
    const cells: LevelCell[] = [];
    for (let i = Math.floor(minX / CELL_SIZE_M); i <= Math.floor(maxX / CELL_SIZE_M); i++)
      for (let j = Math.floor(minZ / CELL_SIZE_M); j <= Math.floor(maxZ / CELL_SIZE_M); j++)
        cells.push(this.#cell(`${i},${j}`));
    return cells;
  }

  #cell(key: string): LevelCell {
    let cell = this.#cells.get(key);
    if (!cell) {
      cell = { strips: [], holes: [], walls: [], posts: [], props: [] };
      this.#cells.set(key, cell);
    }
    return cell;
  }
}
