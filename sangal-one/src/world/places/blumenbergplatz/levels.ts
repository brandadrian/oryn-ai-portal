import type { BlumenbergplatzContent, WallCorners } from '../../../content/schemas/blumenbergplatz';
import type { GroundHeight } from '../../building-kit/batch-meshes';

export type Pair = readonly [number, number];
export type Outline = readonly Pair[];

/** Top at the street and foot below, corner by corner */
export interface WallLines {
  top: Outline;
  foot: Outline;
}

interface LevelArea {
  west: number;
  east: number;
  north: number;
  south: number;
  corners: Outline;
  from: number;
  to: number;
}

/** Only here level areas may replace the slope of the terrain */
const BOUNDS = { west: -345, east: -190, north: -313, south: -140 };
const NOWHERE: Pair = [0, 0];
const CROWN_M = 0.03;
const RAIL_CUT_END_X = -344.5;
const RAIL_CUT_STEP_M = 4;
const PORTAL_TOP_M = 3.95;
const TRACK_BED_M = -1.22;

const isInside = ({ west, east, north, south }: typeof BOUNDS, x: number, z: number): boolean =>
  x > west && x < east && z > north && z < south;

/** Level areas up to the top of the walls: there the height of the street counts instead of the slope. */
export class Levels {
  readonly mainRoad: WallLines;
  readonly railCut: WallLines;
  readonly terrainAt: GroundHeight;
  readonly #areas: LevelArea[] = [];
  readonly #axes: BlumenbergplatzContent['railCut'];

  constructor(terrainAt: GroundHeight, { mainRoadWall, railCut }: BlumenbergplatzContent) {
    this.terrainAt = terrainAt;
    this.#axes = railCut;
    this.mainRoad = mainRoadWall;
    const [top, foot]: [Pair[], Pair[]] = [[], []];
    for (let along = -1; this.railPoint(along, 2)[0] > RAIL_CUT_END_X; along += RAIL_CUT_STEP_M) {
      top.push(this.railPoint(along, -2.2));
      foot.push(this.railPoint(along, along < 4 ? 4 - (along + 1) * 0.38 : 2.1));
    }
    this.railCut = { top, foot };
    this.#addCrown(this.mainRoad);
    this.#addCrown(this.railCut);
    const point = (along: number, across: number): Pair => this.railPoint(along, across);
    this.#add([point(-3, 9.6), point(-3, -1), point(4.2, -1), point(4.2, 9.6)], PORTAL_TOP_M, PORTAL_TOP_M);
    this.#add([point(4.5, 2.4), point(70, 2.4), point(70, 8.2), point(4.5, 8.2)], TRACK_BED_M, TRACK_BED_M);
  }

  /** Place in the rail cut, metres along the tracks and across them */
  railPoint(along: number, across: number): [number, number] {
    const {
      origin,
      along: [alongX, alongZ],
      across: [acrossX, acrossZ],
    } = this.#axes;
    return [origin[0] + alongX * along + acrossX * across, origin[1] + alongZ * along + acrossZ * across];
  }

  /** Height of the ground with the level areas, for the whole city */
  readonly groundAt: GroundHeight = (x, z) => {
    if (isInside(BOUNDS, x, z))
      for (const area of this.#areas) {
        if (x < area.west || x > area.east || z < area.north || z > area.south) continue;
        const height = heightInArea(area, x, z);
        if (height !== undefined) return height;
      }
    return this.terrainAt(x, z);
  };

  /** Corners of a wall as part of an outline */
  cornersOf({ wall, edge, from = 0, reversed = false, shift }: WallCorners): Pair[] {
    const corners = (wall === 'mainRoad' ? this.mainRoad : this.railCut)[edge].slice(from);
    if (reversed) corners.reverse();
    return shift ? corners.map(([x, z]): Pair => [x + shift[0], z + shift[1]]) : corners;
  }

  #add(corners: Outline, from: number, to: number): void {
    const [xs, zs] = [corners.map(([x]) => x), corners.map(([, z]) => z)];
    this.#areas.push({
      west: Math.min(...xs),
      east: Math.max(...xs),
      north: Math.min(...zs),
      south: Math.max(...zs),
      corners,
      from,
      to,
    });
  }

  #addCrown({ top, foot }: WallLines): void {
    for (let i = 1; i < top.length; i++) {
      const [start, end] = [top[i - 1] ?? NOWHERE, top[i] ?? NOWHERE];
      this.#add(
        [start, end, foot[i] ?? NOWHERE, foot[i - 1] ?? NOWHERE],
        this.terrainAt(...start) + CROWN_M,
        this.terrainAt(...end) + CROWN_M,
      );
    }
  }
}

/** Height inside a four-cornered area, rising from its first edge along the second corner */
function heightInArea({ corners, from, to }: LevelArea, x: number, z: number): number | undefined {
  let sides = 0;
  for (let i = 0; i < 4; i++) {
    const [startX, startZ] = corners[i] ?? NOWHERE;
    const [endX, endZ] = corners[(i + 1) % 4] ?? NOWHERE;
    sides += Math.sign((endX - startX) * (z - startZ) - (endZ - startZ) * (x - startX)) || 0;
  }
  if (Math.abs(sides) < 3) return undefined;
  const [[firstX, firstZ], [secondX, secondZ]] = [corners[0] ?? NOWHERE, corners[1] ?? NOWHERE];
  const share = Math.max(
    0,
    Math.min(
      1,
      ((x - firstX) * (secondX - firstX) + (z - firstZ) * (secondZ - firstZ)) /
        ((secondX - firstX) ** 2 + (secondZ - firstZ) ** 2),
    ),
  );
  return from + (to - from) * share;
}
