import type { OldTownSurvey, SurveyedHouse, SurveyedWall } from './east-tools';

type Corner = readonly [x: number, y: number, z: number];
type Triangle = readonly [Corner, Corner, Corner];
/** Measured triangle with its normal of length 1 */
export type MeasuredTriangle = (corners: [Corner, Corner, Corner], normal: [number, number, number]) => void;

const CORNER_STEPS = [0, 3, 6] as const;

function triangleAt(shapes: ArrayLike<number>, index: number): [Corner, Corner, Corner] {
  const start = index * 9;
  const [first, second, third] = CORNER_STEPS.map((step): Corner => [
    (shapes[start + step] ?? 0) / 50,
    (shapes[start + step + 1] ?? 0) / 50,
    (shapes[start + step + 2] ?? 0) / 50,
  ]);
  return [first ?? [0, 0, 0], second ?? [0, 0, 0], third ?? [0, 0, 0]];
}

/** Calls `each` for every measured triangle of a house whose normal is not too short. */
function eachTriangle(shapes: ArrayLike<number>, from: number, count: number, each: MeasuredTriangle): void {
  for (let i = from; i < from + count; i++) {
    const corners = triangleAt(shapes, i);
    const [first, second, third] = corners;
    const [ex, ey, ez] = [second[0] - first[0], second[1] - first[1], second[2] - first[2]];
    const [fx, fy, fz] = [third[0] - first[0], third[1] - first[1], third[2] - first[2]];
    const normal = [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx];
    const length = Math.hypot(...normal);
    if (length > 1e-4) each(corners, normal.map((value) => value / length) as [number, number, number]);
  }
}

/** Walks through the houses and gives the index of the first roof and wall triangle of each. */
function eachHouse(
  survey: OldTownSurvey,
  visit: (house: SurveyedHouse, roof: number, wall: number) => void,
): void {
  let [roof, wall] = [0, survey.roofs];
  for (const house of survey.houses) {
    visit(house, roof, wall);
    roof += house[4];
    wall += house[5];
  }
}

/** The measured triangles of a house, roofs and walls apart. */
export function eachTriangleOfHouse(
  survey: OldTownSurvey,
  id: string,
  roofs: MeasuredTriangle,
  walls: MeasuredTriangle,
): void {
  eachHouse(survey, (house, roof, wall) => {
    if (house[0] !== id) return;
    eachTriangle(survey.shapes, roof, house[4], roofs);
    eachTriangle(survey.shapes, wall, house[5], walls);
  });
}

/** How far a wall must move out to lie on the front-most measured face above its foot */
function frontOf(wall: SurveyedWall, triangles: readonly Triangle[]): number {
  const length = Math.hypot(wall[2] - wall[0], wall[3] - wall[1]) || 1;
  const [ux, uz] = [(wall[2] - wall[0]) / length, (wall[3] - wall[1]) / length];
  let front = 0;
  if (length <= 1) return front;
  for (const triangle of triangles) {
    const along = triangle.map((corner) => (corner[0] - wall[0]) * ux + (corner[2] - wall[1]) * uz);
    const out = triangle.map((corner) => (corner[2] - wall[1]) * ux - (corner[0] - wall[0]) * uz);
    const heights = triangle.map((corner) => corner[1]);
    const [nearest, farthest] = [Math.min(...out), Math.max(...out)];
    const isFlatFace = farthest - nearest < 0.3 && nearest > -0.3 && farthest < 1.2;
    const isAlong = Math.max(...along) > 0.5 && Math.min(...along) < length - 0.5;
    const crossesFloor = Math.max(...heights) > wall[4] + 4 && Math.min(...heights) < wall[4] + 4;
    if (isFlatFace && isAlong && crossesFloor) front = Math.max(front, farthest);
  }
  return front;
}

/** Walls of a house, moved out onto the front-most measured face. */
export function wallsOfHouse(survey: OldTownSurvey, id: string): SurveyedWall[] {
  const walls: SurveyedWall[] = [];
  eachHouse(survey, (house, roof, wall) => {
    if (house[0] !== id) return;
    const triangles: Triangle[] = [];
    for (const [from, count] of [
      [roof, house[4]],
      [wall, house[5]],
    ] as const)
      for (let i = from; i < from + count; i++) triangles.push(triangleAt(survey.shapes, i));
    for (const line of house[6]) {
      if (line[10] && line[10] !== id) continue;
      const length = Math.hypot(line[2] - line[0], line[3] - line[1]) || 1;
      const [ux, uz] = [(line[2] - line[0]) / length, (line[3] - line[1]) / length];
      const front = frontOf(line, triangles);
      const moved = [line[0] - uz * front, line[1] + ux * front, line[2] - uz * front, line[3] + ux * front];
      walls.push([...moved, ...line.slice(4)] as unknown as SurveyedWall);
    }
  });
  return walls;
}

/** Takes a measured fountain out, because a place draws it by hand. */
export function removeFountain(survey: OldTownSurvey, x: number, z: number, radius = 3): void {
  const index = survey.fountains.findIndex(
    ([fountainX = 0, fountainZ = 0]) => Math.hypot(fountainX - x, fountainZ - z) < radius,
  );
  if (index >= 0) survey.fountains.splice(index, 1);
}
