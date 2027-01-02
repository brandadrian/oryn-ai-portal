// Which wall of a house is its front, and which narrow walls together make up a round corner
import { distanceBetween, type Point } from '../../shared/geometry';

/** One side of a measured house, in the order of the file city.json */
export type MeasuredWall = readonly [
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  base: number,
  eave: number,
  ridge: number,
  isAtStreet: number | boolean,
  /** Stands on a lower part of the house */
  isRaised: number | boolean,
  shopKey: string,
  /** Number of the neighbour whose look it has */
  otherHouse?: string,
];

export type MeasuredHouse = readonly [
  id: string,
  isChurch: number | boolean,
  x: number,
  z: number,
  roofTriangles: number,
  wallTriangles: number,
  walls: readonly MeasuredWall[],
];

/** Walls that are narrower belong to a round corner */
const CORNER_PIECE_M = 1.5;
const SAME_PLACE_M = 0.75;
/** A front towards the shopping street wins against every longer wall */
const SHOPPING_STREET = { reach: 11, bonus: 1e3 };
const WINDOW_EVERY_M = 1.35;
const WINDOW_ALONE_M = 0.62;

const startOf = ([x, z]: MeasuredWall): Point => ({ x, z });
const endOf = ([, , x, z]: MeasuredWall): Point => ({ x, z });
export const lengthOfWall = (wall: MeasuredWall): number => distanceBetween(startOf(wall), endOf(wall));

/** House whose look a wall has: its own one, or the neighbour that was built together with it. */
export const houseOfWall = (wall: MeasuredWall, houseId: string): string => wall[10] ?? houseId;

export type Line = readonly [x1: number, z1: number, x2: number, z2: number];

/** Metres from a place to the nearest of some lines. */
export function distanceToLines(lines: readonly Line[], x: number, z: number): number {
  return Math.min(
    ...lines.map(([x1, z1, x2, z2]) => {
      const squared = (x2 - x1) ** 2 + (z2 - z1) ** 2 || 1;
      const share = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / squared));
      return Math.hypot(x1 + (x2 - x1) * share - x, z1 + (z2 - z1) * share - z);
    }),
  );
}

/** Houses that are described by hand, with the place their front looks at if that is known */
export type KnownFaces = Readonly<Record<string, { face?: readonly [number, number] | undefined }>>;

/** The front of every house: the longest wall at a street, or the one that the description of the house asks for. */
export function findFronts(
  houses: readonly MeasuredHouse[],
  known: KnownFaces,
  shoppingStreet: readonly Line[],
): Map<string, MeasuredWall> {
  const best = new Map<string, { wall: MeasuredWall; score: number }>();
  const scoreOf = (wall: MeasuredWall, id: string): number => {
    const length = lengthOfWall(wall);
    const house = known[id];
    const [x, z] = [(wall[0] + wall[2]) / 2, (wall[1] + wall[3]) / 2];
    if (house?.face) return length > 2.5 ? -Math.hypot(x - house.face[0], z - house.face[1]) : -1e3;
    const isAtShops = house && distanceToLines(shoppingStreet, x, z) < SHOPPING_STREET.reach;
    return length + (isAtShops ? SHOPPING_STREET.bonus : 0);
  };
  for (const [houseId, , , , , , walls] of houses)
    for (const wall of walls) {
      if (!wall[7] || wall[8]) continue;
      const id = houseOfWall(wall, houseId);
      const score = scoreOf(wall, id);
      const former = best.get(id);
      if (!former || score > former.score) best.set(id, { wall, score });
    }
  return new Map([...best].map(([id, { wall }]) => [id, wall]));
}

export interface CornerPiece {
  /** Height of the whole corner */
  eave: number;
  base: number;
  hasWindow: boolean;
}

const areNeighbours = (first: MeasuredWall, second: MeasuredWall): boolean =>
  [startOf(first), endOf(first)].some((end) =>
    [startOf(second), endOf(second)].some((other) => distanceBetween(end, other) < SAME_PLACE_M),
  );

/** Takes the last wall out of the list together with all that hang together with it. */
function takeCorner(walls: MeasuredWall[]): MeasuredWall[] {
  const last = walls.pop();
  const corner = last ? [last] : [];
  for (const wall of corner)
    for (const other of [...walls])
      if (areNeighbours(wall, other)) {
        corner.push(other);
        walls.splice(walls.indexOf(other), 1);
      }
  return corner;
}

/** Sorts the pieces of a corner from one end to the other. */
function sortCorner(corner: MeasuredWall[], first: MeasuredWall): void {
  const distanceFrom = (place: MeasuredWall) => (wall: MeasuredWall) =>
    distanceBetween(startOf(wall), startOf(place));
  const fromFirst = distanceFrom(first);
  const end = corner.reduce((far, wall) => (fromFirst(wall) > fromFirst(far) ? wall : far), first);
  const fromEnd = distanceFrom(end);
  corner.sort((one, other) => fromEnd(one) - fromEnd(other));
}

/** Spreads the windows evenly over the pieces of a round corner. */
function describePieces(corner: readonly MeasuredWall[]): [MeasuredWall, CornerPiece][] {
  const lengths = corner.map(lengthOfWall);
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const windows = Math.floor(total / WINDOW_EVERY_M);
  const eave = Math.min(...corner.map((wall) => wall[5]));
  const base = corner[0]?.[4] ?? 0;
  const windowsUpTo = (along: number) => Math.floor((along / total) * windows + 0.5);
  let along = 0;
  return corner.map((wall, index) => {
    const before = windowsUpTo(along);
    const length = lengths[index] ?? 0;
    along += length;
    const isNext = corner.length === 1 ? length > WINDOW_ALONE_M : windowsUpTo(along) > before;
    return [wall, { eave, base, hasWindow: windows > 0 && isNext }];
  });
}

export function findCorners(houses: readonly MeasuredHouse[]): Map<MeasuredWall, CornerPiece> {
  const pieces = new Map<MeasuredWall, CornerPiece>();
  for (const [, , , , , , walls] of houses) {
    const narrow = walls.filter((wall) => !wall[8] && lengthOfWall(wall) < CORNER_PIECE_M);
    while (narrow.length) {
      const corner = takeCorner(narrow);
      const [first] = corner;
      if (first) sortCorner(corner, first);
      for (const [wall, piece] of describePieces(corner)) pieces.set(wall, piece);
    }
  }
  return pieces;
}
