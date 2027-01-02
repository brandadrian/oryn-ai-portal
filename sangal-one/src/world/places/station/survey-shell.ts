import type { Material } from 'three';
import type { Position } from '../../../shared/geometry';
import type { StationSite, StationTile } from './station-site';
import type { StationWall } from './wall-plane';

type Corners = [Position, Position, Position];

/** Materials for the measured triangles of one house */
export interface ShellLook {
  wall: Material | ((corners: Corners) => Material);
  roof: Material | ((corners: Corners, isLevel: boolean) => Material);
  /** For level roofs when roof is one material */
  flat: Material;
  /** Place in the picture of a corner of a wall: its distance along the wall and its height, or the corner itself */
  wallPicture?: (along: number, y: number, corners: Corners, corner: Position) => [number, number];
}

const FIFTIETHS = 50;
const LEVEL = 0.96;

function cornersOf(tile: StationTile, index: number): Corners {
  const at = (offset: number): Position => [
    tile.cx + (tile.shapes[index * 9 + offset] ?? 0) / FIFTIETHS,
    (tile.shapes[index * 9 + offset + 1] ?? 0) / FIFTIETHS,
    tile.cz + (tile.shapes[index * 9 + offset + 2] ?? 0) / FIFTIETHS,
  ];
  return [at(0), at(3), at(6)];
}

function normalOf([first, second, third]: Corners): Position {
  const edge = [second[0] - first[0], second[1] - first[1], second[2] - first[2]] as const;
  const other = [third[0] - first[0], third[1] - first[1], third[2] - first[2]] as const;
  return [
    edge[1] * other[2] - edge[2] * other[1],
    edge[2] * other[0] - edge[0] * other[2],
    edge[0] * other[1] - edge[1] * other[0],
  ];
}

const pick = <Args extends unknown[]>(
  look: Material | ((...args: Args) => Material),
  ...args: Args
): Material => (typeof look === 'function' ? look(...args) : look);

/** Draws one measured triangle with the material of the look */
function drawTriangle(site: StationSite, look: ShellLook, corners: Corners, isRoof: boolean): void {
  const normal = normalOf(corners);
  const size = Math.hypot(...normal);
  const flat = Math.hypot(normal[0], normal[2]);
  if (size < 1e-4) return;
  const isLevel = Math.abs(normal[1]) / size > LEVEL;
  const roof = isLevel && typeof look.roof !== 'function' ? look.flat : look.roof;
  const material = isRoof ? pick(roof, corners, isLevel) : pick(look.wall, corners);
  const ux = flat ? -normal[2] / flat : 1;
  const uz = flat ? normal[0] / flat : 0;
  const wallPicture = look.wallPicture ?? ((along: number, y: number) => [along / 4, y / 4]);
  const uvs = corners.flatMap(([x, y, z]) => {
    const along = x * ux + z * uz;
    if (!isRoof) return wallPicture(along, y, corners, [x, y, z]);
    return [along / 2.4, isLevel ? (x * uz - z * ux) / 2.4 : y / 2];
  });
  site.triangle(material, corners, uvs);
}

/** Roof and wall triangles of a measured house, drawn with own materials */
export function drawShell(site: StationSite, id: string, look: ShellLook): void {
  const { tile } = site;
  let roofIndex = 0;
  let wallIndex = tile.houses.reduce((sum, house) => sum + house.r, 0);
  for (const house of tile.houses) {
    if (house.id === id)
      for (const [first, count, isRoof] of [
        [roofIndex, house.r, true],
        [wallIndex, house.w, false],
      ] as const)
        for (let index = first; index < first + count; index++)
          drawTriangle(site, look, cornersOf(tile, index), isRoof);
    roofIndex += house.r;
    wallIndex += house.w;
  }
}

/** Measured walls of a house in metres */
export const wallsOf = (tile: StationTile, id: string): StationWall[] =>
  tile.houses
    .filter((house) => house.id === id)
    .flatMap((house) => house.p)
    .map((wall) => {
      const [x = 0, z = 0, toX = 0, toZ = 0] = wall.map(
        (value, index) => value / 100 + (index % 2 ? tile.cz : tile.cx),
      );
      return {
        x,
        z,
        toX,
        toZ,
        length: Math.hypot(toX - x, toZ - z),
        base: wall[4] / 100,
        eave: wall[5] / 100,
        flags: wall[7],
        turn: Math.atan2(z - toZ, toX - x),
      };
    });
