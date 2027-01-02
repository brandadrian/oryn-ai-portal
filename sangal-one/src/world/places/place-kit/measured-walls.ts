import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { ColoredFaces, Uv } from './colored-faces';
import type { DistrictHouse, DistrictTile } from './district-tile';
import { PlaceWall } from './place-wall';

const STREET_MARK = 1;
const RAISED_MARK = 2;
const CM = 100;

/** The walls of a measured house. Its own walls become plain, the place puts its details on them. */
export function measuredWallsOf(tile: DistrictTile, id: string): PlaceWall[] {
  const house = tile.houses.find((one) => String(one.id) === id);
  if (!house) return [];
  house.s = 'small';
  return house.p.map((wall) => {
    const value = (index: number): number => {
      const raw = wall[index] ?? 0;
      return index < 4 ? raw / CM + (index % 2 ? tile.cz : tile.cx) : raw / CM;
    };
    const marks = wall[7] ?? 0;
    return new PlaceWall({
      from: { x: value(0), z: value(1) },
      to: { x: value(2), z: value(3) },
      base: value(4),
      eave: value(5),
      ridge: value(6),
      isStreet: !!(marks & STREET_MARK),
      isRaised: !!(marks & RAISED_MARK),
    });
  });
}

/** Material, colour and metres per picture of a roof face, or nothing to leave it as measured */
export type RoofLook = readonly [material: Material, color: number, pictureM?: number] | null;
/** Chooses the look by the direction of the face (length 1, upwards), its height and its middle */
export type ChooseRoof = (normal: Position, height: number, x: number, z: number) => RoofLook;

const SHAPE_SCALE = 50;
const LIFT_M = 0.07;
const DEFAULT_PICTURE_M = 2.4;
const FLAT = 1e-3;

/** Draws the roof of a measured house again a little above it, with own materials. */
export function drawMeasuredRoof(
  tile: DistrictTile,
  house: string | DistrictHouse,
  faces: ColoredFaces,
  choose: ChooseRoof,
): void {
  let start = 0;
  for (const one of tile.houses) {
    if (String(one.id) !== house && one !== house) {
      start += one.r;
      continue;
    }
    for (let i = start * 9; i < (start + one.r) * 9; i += 9) drawRoofFace(tile, i, faces, choose);
    return;
  }
}

function cornerOf(tile: DistrictTile, index: number): Position {
  const value = (offset: number): number => tile.shapes[index + offset] ?? 0;
  return [tile.cx + value(0) / SHAPE_SCALE, value(1) / SHAPE_SCALE, tile.cz + value(2) / SHAPE_SCALE];
}

type Triangle = [Position, Position, Position];

const minus = (to: Position, from: Position): Position => [to[0] - from[0], to[1] - from[1], to[2] - from[2]];

/** Direction of the face with length 1, upwards, or nothing for a face without area */
function upwardNormal([first, second, third]: Triangle): Position | null {
  const [e0, e1, e2] = minus(second, first);
  const [f0, f1, f2] = minus(third, first);
  const normal: Position = [e1 * f2 - e2 * f1, e2 * f0 - e0 * f2, e0 * f1 - e1 * f0];
  const length = Math.hypot(...normal);
  if (length < FLAT) return null;
  const sign = normal[1] < 0 ? -1 : 1;
  return normal.map((value) => (value / length) * sign) as Position;
}

function drawRoofFace(tile: DistrictTile, index: number, faces: ColoredFaces, choose: ChooseRoof): void {
  const corners = [0, 3, 6].map((offset) => cornerOf(tile, index + offset)) as Triangle;
  const normal = upwardNormal(corners);
  if (!normal) return;
  const [first, second, third] = corners;
  const flatLength = Math.hypot(normal[0], normal[2]);
  const height = (first[1] + second[1] + third[1]) / 3;
  const middleX = (first[0] + second[0] + third[0]) / 3;
  const look = choose(normal, height, middleX, (first[2] + second[2] + third[2]) / 3);
  if (!look) return;
  const ux = flatLength > 0.02 ? -normal[2] / flatLength : 1;
  const uz = flatLength > 0.02 ? normal[0] / flatLength : 0;
  const pictureM = look[2] ?? DEFAULT_PICTURE_M;
  const uvOf = ([x, y, z]: Position): Uv => [
    (x * ux + z * uz) / pictureM,
    (flatLength < 0.2 ? x * uz - z * ux : y / Math.max(flatLength, 0.3)) / pictureM,
  ];
  const lifted = corners.map(([x, y, z]): Position => [
    x + normal[0] * LIFT_M,
    y + normal[1] * LIFT_M,
    z + normal[2] * LIFT_M,
  ]) as Triangle;
  faces.triangle(look[0], look[1], lifted, lifted.map(uvOf) as [Uv, Uv, Uv]);
}
