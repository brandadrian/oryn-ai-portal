// Walls and roofs of all houses of a tile. The walls are divided into quarters, which change their material
import { Color, type Material, type Mesh } from 'three';
import type { HouseUse } from '../../../domain/city/tile';
import { createRandomFor } from '../../../shared/random';
import { pickOne } from '../../building-kit/house-style';
import { addMesh, createGeometry } from '../../rendering/meshes';
import { alongWall, forEachTriangle, roofPicture, type Normal, type Triangle } from '../measured-triangles';
import { COPPER_COLOR, FLAT_ROOF_COLORS, ROOF_COLORS, type DistrictMaterials } from './district-materials';
import type { QuarterLook, QuarterLooks } from './district-style';
import type { HouseView, Quarter, TileView } from './tile-view';

const WALL_COLORS: Readonly<Record<HouseUse, readonly string[]>> = {
  town: [
    '#e6dcc4',
    '#ece4d3',
    '#d9c8a8',
    '#d6b39a',
    '#e2cb9c',
    '#c4ccc0',
    '#dcc6b4',
    '#ece8dc',
    '#c8cfd0',
    '#cbb89c',
  ],
  villa: ['#f0ead9', '#e9dfc6', '#e8d9b5', '#dcd8cc', '#f2efe6', '#dfc9a8', '#d5ddd8', '#e7cdb9'],
  block: ['#e3dfd6', '#d4d0c8', '#dcd3c0', '#c9ccca', '#e6e1d2', '#cfc4b2'],
  modern: ['#eceae4', '#d9d9d5', '#c4c2bc', '#e5dfd2', '#b9b4aa'],
  hall: ['#c3c8ca', '#aeb6ba', '#d2d0c8', '#9fa9ac', '#bcb7ab'],
  farm: ['#8f6a48', '#7c5a3e', '#a07a55', '#e8e0cc'],
  church: ['#e2d6bd', '#d8ccb2'],
  small: ['#cfc8ba', '#a98d6c', '#b9b3a6', '#8f7a60'],
};
/** Uses with painted windows while they are far away */
const WITH_WINDOWS: ReadonlySet<HouseUse> = new Set(['town', 'villa', 'block', 'modern', 'hall']);
const STEPS_PER_M = 50;
const ROOF_PICTURE_M = 2.4;
const WALL_PICTURE_M = { plain: 3.1, shingles: 1.6 };
const FLAT = 0.98;
const STONE_COLOR = new Color('#b9b4aa');

interface ColoredFaces {
  position: number[];
  color: number[];
  uv: number[];
}
const createFaces = (): ColoredFaces => ({ position: [], color: [], uv: [] });

interface Shells {
  tiles: ColoredFaces;
  flat: ColoredFaces;
  plain: ColoredFaces;
  shingles: ColoredFaces;
  /** Garages and other low buildings in the slope */
  masonry: ColoredFaces;
  quarters: [ColoredFaces, ColoredFaces, ColoredFaces, ColoredFaces];
}

function addTriangle(
  faces: ColoredFaces,
  triangle: Triangle,
  { r, g, b }: Color,
  pictureAt: (corner: Triangle[number]) => readonly number[],
): void {
  for (const corner of triangle) {
    faces.position.push(...corner);
    faces.color.push(r, g, b);
    faces.uv.push(...pictureAt(corner));
  }
}

interface HouseColors {
  wall: Color;
  tiles: Color;
  flat: Color;
}

function pickColors({ id, s: use }: HouseView, look: QuarterLook | undefined): HouseColors {
  const random = createRandomFor(id);
  const wall = new Color(pickOne(WALL_COLORS[use], random));
  const tiles = pickOne(ROOF_COLORS, random);
  const flat = pickOne(FLAT_ROOF_COLORS, random);
  const roof = look?.roofColor ? new Color(look.roofColor) : undefined;
  return {
    wall: look?.wallColor ? new Color(look.wallColor) : wall,
    tiles: roof ?? tiles,
    flat: roof ?? flat,
  };
}

/** Stores the middle of a house and its quarter. Returns the height of its lowest corner. */
function locateHouse(tile: TileView, house: HouseView, firstWall: number): number {
  const { shapes, cx, cz } = tile;
  let [sumX, sumZ, lowest] = [0, 0, 1e9];
  for (let i = firstWall * 9; i < (firstWall + house.w) * 9; i += 3) {
    sumX += shapes[i] ?? 0;
    sumZ += shapes[i + 2] ?? 0;
    lowest = Math.min(lowest, (shapes[i + 1] ?? 0) / STEPS_PER_M);
  }
  const corners = house.w * 3 || 1;
  const [x, z] = [cx + sumX / STEPS_PER_M / corners, cz + sumZ / STEPS_PER_M / corners];
  house.x = x;
  house.z = z;
  house.q = (x > cx ? 1 : 0) + (z > cz ? 2 : 0);
  return lowest;
}

type Range = readonly [first: number, count: number];

function addRoof(shells: Shells, tile: TileView, { s: use }: HouseView, range: Range, colors: HouseColors) {
  const lookOf = ([, up]: Normal): [ColoredFaces, Color] => {
    const steepness = Math.abs(up);
    if (steepness > FLAT) return [shells.flat, colors.flat];
    // Steep roofs of a church belong to its tower
    if (use === 'church' && steepness < 0.5) return [shells.flat, COPPER_COLOR];
    return [shells.tiles, colors.tiles];
  };
  forEachTriangle(
    tile.shapes,
    range,
    (triangle, normal) => {
      addTriangle(...withLook(lookOf(normal), triangle), (corner) =>
        roofPicture(corner, normal, ROOF_PICTURE_M),
      );
    },
    { x: tile.cx, z: tile.cz },
  );
}

const withLook = ([faces, color]: [ColoredFaces, Color], triangle: Triangle) =>
  [faces, triangle, color] as const;

function addWalls(
  shells: Shells,
  tile: TileView,
  house: HouseView,
  range: Range,
  { color, lowest, hasShingles }: { color: Color; lowest: number; hasShingles: boolean },
): void {
  const quarter = shells.quarters[house.q ?? 0] ?? shells.plain;
  const painted = WITH_WINDOWS.has(house.s) ? quarter : shells.plain;
  const faces = hasShingles ? shells.shingles : house.s === 'small' ? shells.masonry : painted;
  const size = hasShingles ? WALL_PICTURE_M.shingles : WALL_PICTURE_M.plain;
  forEachTriangle(
    tile.shapes,
    range,
    (triangle, normal) => {
      addTriangle(faces, triangle, faces === shells.masonry ? STONE_COLOR : color, (corner) => [
        alongWall(corner, normal) / size,
        (corner[1] - lowest - 0.3) / size,
      ]);
    },
    { x: tile.cx, z: tile.cz },
  );
}

function addFaces(tile: TileView, faces: ColoredFaces, material: Material): Mesh | null {
  if (!faces.position.length) return null;
  const geometry = createGeometry({ position: faces.position, color: faces.color, uv: faces.uv });
  geometry.computeVertexNormals();
  return addMesh(tile.group, geometry, material);
}

export function addHouseShells(
  tile: TileView,
  tileSize: number,
  materials: DistrictMaterials,
  lookOf: QuarterLooks,
): void {
  const shells: Shells = {
    tiles: createFaces(),
    flat: createFaces(),
    plain: createFaces(),
    shingles: createFaces(),
    masonry: createFaces(),
    quarters: [createFaces(), createFaces(), createFaces(), createFaces()],
  };
  let roof = 0;
  // The triangles of all walls follow after those of all roofs
  let wall = tile.houses.reduce((sum, house) => sum + house.r, 0);
  for (const house of tile.houses) {
    const look = lookOf(house.id);
    const colors = pickColors(house, look);
    house.color = colors.wall;
    const lowest = locateHouse(tile, house, wall);
    if (!look?.isHidden) {
      addRoof(shells, tile, house, [roof, house.r], colors);
      const hasShingles = Boolean(look?.hasShingles);
      addWalls(shells, tile, house, [wall, house.w], { color: colors.wall, lowest, hasShingles });
    }
    roof += house.r;
    wall += house.w;
  }
  addFaces(tile, shells.tiles, materials.roofTiles);
  addFaces(tile, shells.flat, materials.flatRoof);
  addFaces(tile, shells.plain, materials.nearWall);
  addFaces(tile, shells.shingles, materials.shingles);
  addFaces(tile, shells.masonry, materials.masonry);
  const quarterSize = tileSize / 4;
  tile.quarters = shells.quarters.map((faces, index): Quarter => ({
    walls: addFaces(tile, faces, materials.farWall),
    cx: tile.cx + (index & 1 ? quarterSize : -quarterSize),
    cz: tile.cz + (index & 2 ? quarterSize : -quarterSize),
    kit: null,
  }));
}
