import type { Position } from '../../shared/geometry';

/** A wall of the measured old town in metres: x, z, u, v, foot, eave, ridge, flags, raised, …, owner */
export type MeasuredCityWall = readonly number[];
/** A house of the measured old town: id, …, number of roof triangles, number of wall triangles, walls */
export type MeasuredCityHouse = readonly [
  id: number | string,
  x: number,
  z: number,
  height: number,
  roofs: number,
  walls: number,
  lines: readonly MeasuredCityWall[],
  ...rest: unknown[],
];

/** The measured old town, as the game has loaded it. */
export interface MeasuredCity {
  houses: readonly MeasuredCityHouse[];
  /** Corners of all triangles in fiftieths of a metre, first the roofs of all houses, then the walls */
  shapes: ArrayLike<number>;
  /** Number of all roof triangles */
  roofs: number;
}

const OWNER = 10;
const FLAT_M = 0.3;
const CORNER_M = 0.5;
const PROBE_M = 4;

function trianglesOf(
  city: MeasuredCity,
  [roofAt, wallAt]: [number, number],
  house: MeasuredCityHouse,
): Position[][] {
  const triangles: Position[][] = [];
  for (const [start, count] of [
    [roofAt, house[4]],
    [wallAt, house[5]],
  ] as const)
    for (let i = start; i < start + count; i++) {
      const corner = (offset: number): Position => {
        const at = i * 9 + offset;
        return [
          (city.shapes[at] ?? 0) / 50,
          (city.shapes[at + 1] ?? 0) / 50,
          (city.shapes[at + 2] ?? 0) / 50,
        ];
      };
      triangles.push([corner(0), corner(3), corner(6)]);
    }
  return triangles;
}

/** Start, end and foot of a wall in metres */
export const wallLine = (
  wall: MeasuredCityWall,
): [x: number, z: number, toX: number, toZ: number, foot: number] => [
  wall[0] ?? 0,
  wall[1] ?? 0,
  wall[2] ?? 0,
  wall[3] ?? 0,
  wall[4] ?? 0,
];

/** A triangle that lies flat just before the wall and covers its middle height */
function isFrontFace(
  triangle: Position[],
  [x, z, toX, toZ, foot]: ReturnType<typeof wallLine>,
  length: number,
): boolean {
  const [alongX, alongZ] = [(toX - x) / length, (toZ - z) / length];
  const along = triangle.map(([px, , pz]) => (px - x) * alongX + (pz - z) * alongZ);
  const out = triangle.map(([px, , pz]) => (pz - z) * alongX - (px - x) * alongZ);
  const heights = triangle.map(([, py]) => py);
  const [near, far] = [Math.min(...out), Math.max(...out)];
  const isFlat = far - near < FLAT_M && near > -FLAT_M && far < 1.2;
  const isInside = Math.max(...along) > CORNER_M && Math.min(...along) < length - CORNER_M;
  return isFlat && isInside && Math.max(...heights) > foot + PROBE_M && Math.min(...heights) < foot + PROBE_M;
}

/** How far the front face of a triangle of the house stands before the wall */
function depthBefore(wall: MeasuredCityWall, triangles: Position[][]): number {
  const line = wallLine(wall);
  const [x, z, toX, toZ] = line;
  const length = Math.hypot(toX - x, toZ - z) || 1;
  const [alongX, alongZ] = [(toX - x) / length, (toZ - z) / length];
  let depth = 0;
  if (length > 1)
    for (const triangle of triangles)
      if (isFrontFace(triangle, line, length))
        depth = Math.max(
          depth,
          Math.max(...triangle.map(([px, , pz]) => (pz - z) * alongX - (px - x) * alongZ)),
        );
  return depth;
}

/** Walls of a measured house, moved onto its foremost face (also for the Blumenbergplatz) */
export function wallsOfMeasuredHouse(city: MeasuredCity, id: string): MeasuredCityWall[] {
  let [roofAt, wallAt] = [0, city.roofs];
  const walls: MeasuredCityWall[] = [];
  for (const house of city.houses) {
    if (String(house[0]) === id) {
      const triangles = trianglesOf(city, [roofAt, wallAt], house);
      for (const wall of house[6])
        if (!wall[OWNER] || String(wall[OWNER]) === id) {
          const [x, z, toX, toZ] = wallLine(wall);
          const length = Math.hypot(toX - x, toZ - z) || 1;
          const [alongX, alongZ] = [(toX - x) / length, (toZ - z) / length];
          const depth = depthBefore(wall, triangles);
          walls.push([
            x - alongZ * depth,
            z + alongX * depth,
            toX - alongZ * depth,
            toZ + alongX * depth,
            ...wall.slice(4),
          ]);
        }
    }
    roofAt += house[4];
    wallAt += house[5];
  }
  return walls;
}
