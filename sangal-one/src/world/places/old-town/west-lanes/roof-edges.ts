import type { MeasuredCity, MeasuredHouse, MeasuredWall } from '../measured-city';
import { lengthOf, ownerOf } from '../measured-city';

/** Coordinates of the measured shapes are stored in fiftieths of a metre */
const UNITS_PER_M = 50;
const NEAR_WALL_M = 0.35;

/** First roof triangle and number of triangles of each house */
export type RoofTriangles = Map<MeasuredHouse, readonly [first: number, count: number]>;

export function findRoofTriangles(city: MeasuredCity): RoofTriangles {
  const triangles: RoofTriangles = new Map();
  let first = city.roofs;
  for (const house of city.houses) {
    triangles.set(house, [first, house[5]]);
    first += house[5];
  }
  return triangles;
}

/** Corner of a roof triangle along the wall, up and away from it */
type WallCorner = readonly [along: number, up: number, away: number];

/** Upper edge of a wall from the measured roof triangles, as height over the place along the wall from its middle */
export function findTopOfWall(
  city: MeasuredCity,
  triangles: RoofTriangles,
  wall: MeasuredWall,
  house: MeasuredHouse,
): (along: number) => number {
  const length = lengthOf(wall);
  const ux = (wall[2] - wall[0]) / length;
  const uz = (wall[3] - wall[1]) / length;
  const shapes = city.shapes;
  const [first, count] = triangles.get(house) ?? [0, 0];
  const near: WallCorner[][] = [];
  for (let index = first; index < first + count; index++) {
    const corners = [0, 3, 6].map((offset): WallCorner => {
      const at = index * 9 + offset;
      const x = (shapes[at] ?? 0) / UNITS_PER_M - wall[0];
      const z = (shapes[at + 2] ?? 0) / UNITS_PER_M - wall[1];
      return [x * ux + z * uz - length / 2, (shapes[at + 1] ?? 0) / UNITS_PER_M, Math.abs(x * uz - z * ux)];
    });
    if (corners.every((corner) => corner[2] < NEAR_WALL_M)) near.push(corners);
  }
  return (along) => {
    let top = 0;
    for (const corners of near)
      for (let index = 0; index < 3; index++) {
        const [startAlong, startUp] = corners[index] ?? [0, 0];
        const [endAlong, endUp] = corners[(index + 1) % 3] ?? [0, 0];
        if ((startAlong - along) * (endAlong - along) <= 0 && Math.abs(startAlong - endAlong) > 0.01)
          top = Math.max(top, startUp + ((endUp - startUp) * (along - startAlong)) / (endAlong - startAlong));
      }
    return top;
  };
}

/** How far the roof triangles stand before a wall, so that the facade can be put in front of them */
function roofBeforeWall(
  city: MeasuredCity,
  [first, count]: readonly [number, number],
  wall: MeasuredWall,
): number {
  const length = lengthOf(wall);
  const ux = (wall[2] - wall[0]) / length;
  const uz = (wall[3] - wall[1]) / length;
  const shapes = city.shapes;
  let before = -1;
  for (let index = first; index < first + count; index++) {
    let [alongMin, alongMax, awayMin, awayMax, top] = [1e9, -1e9, 1e9, -1e9, -1e9];
    for (let at = index * 9; at < index * 9 + 9; at += 3) {
      const x = (shapes[at] ?? 0) / UNITS_PER_M - wall[0];
      const z = (shapes[at + 2] ?? 0) / UNITS_PER_M - wall[1];
      const along = x * ux + z * uz;
      const away = z * ux - x * uz;
      alongMin = Math.min(alongMin, along);
      alongMax = Math.max(alongMax, along);
      awayMin = Math.min(awayMin, away);
      awayMax = Math.max(awayMax, away);
      top = Math.max(top, (shapes[at + 1] ?? 0) / UNITS_PER_M);
    }
    const isFlatOnWall = awayMax - awayMin < 0.3 && awayMin > -0.3 && awayMax < 0.95;
    if (isFlatOnWall && alongMax > 0.5 && alongMin < length - 0.5 && top > wall[4] + 4)
      before = Math.max(before, awayMax);
  }
  return before;
}

/** Puts the facades of the western lanes just before the measured walls, so that nothing shows through */
export function moveFacadesForward(
  city: MeasuredCity,
  triangles: RoofTriangles,
  walls: readonly (readonly [MeasuredWall, MeasuredHouse])[],
  isWestern: (id: string) => boolean,
): void {
  for (const [wall, house] of walls) {
    const id = ownerOf(wall, house);
    if (!isWestern(id) || (!wall[7] && !wall[8])) continue;
    const length = lengthOf(wall);
    const ux = (wall[2] - wall[0]) / length;
    const uz = (wall[3] - wall[1]) / length;
    if (length < 1) continue;
    const before = roofBeforeWall(city, triangles.get(house) ?? [0, 0], wall);
    const shift = Math.max(0, before + (wall[10] && wall[10] !== house[0] ? 0.04 : 0));
    wall[0] -= uz * shift;
    wall[2] -= uz * shift;
    wall[1] += ux * shift;
    wall[3] += ux * shift;
  }
}
