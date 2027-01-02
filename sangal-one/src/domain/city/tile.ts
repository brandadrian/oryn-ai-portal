// One tile of the districts, 200 x 200 m. The short names are those of the tile files, docs/districts.md explains them
import { heightInGrid } from './height-grid';
import { nearestInOldTown } from './old-town-area';

export type HouseUse = 'town' | 'villa' | 'block' | 'modern' | 'hall' | 'farm' | 'church' | 'small';
/** x1, z1, x2, z2, base, eaves, ridge, flags (1 faces a street, 2 stands on a lower part) */
export type TileWall = readonly [number, number, number, number, number, number, number, number];
/** Flat list x, z, x, z in centimetres from the middle of the tile */
export type FlatLine = readonly number[];

export interface TileHouse {
  id: string;
  /** What kind of house it is */
  s: HouseUse;
  /** Number of roof and wall triangles */
  r: number;
  w: number;
  p: TileWall[];
  /** Footprints */
  f: FlatLine[];
  shops?: string[] | null;
  /** Middle of its walls and the quarter of the tile it stands in, known after drawing */
  x?: number;
  z?: number;
  q?: number;
}

export type TileRoad = readonly [
  name: string,
  kind: string,
  isBridge: number,
  isOneWay: number,
  line: FlatLine,
];
export type TileRail = readonly [isBridge: number, line: FlatLine];

/** Content of a tile file */
export interface TileContent {
  houses: TileHouse[];
  /** Footprints of old-town houses that reach into the tile */
  over: FlatLine[];
  roads: TileRoad[];
  rails: TileRail[];
  streams: (readonly [width: number, line: FlatLine])[];
  areas: (readonly [kind: string, rings: FlatLine[]])[];
  trees: (readonly [x: number, z: number, height: number, crownRadius: number])[];
}

export interface TilePlace {
  key: string;
  i: number;
  j: number;
  /** North-west corner */
  x0: number;
  z0: number;
  /** Middle */
  cx: number;
  cz: number;
  /** Is missing until the file is read */
  ground?: Int16Array;
  ready?: Promise<unknown>;
}

/** Bounds and outline of an obstacle */
export type Solid = [minX: number, maxX: number, minZ: number, maxZ: number, outline: ArrayLike<number>];
/** Round obstacle */
export type Trunk = [x: number, z: number, radius: number];

export interface CityTile extends TilePlace, TileContent {
  ground: Int16Array;
  /** Triangles of all houses in steps of 2 cm */
  shapes: Int16Array;
  solids: Solid[];
  trunks: Trunk[];
}

/** Size of a tile and of its grid of heights */
export interface TileGrid {
  tile: number;
  step: number;
  pointsPerSide: number;
}

const CM = 100;

export const isLoaded = <Tile extends CityTile>(tile: TilePlace | Tile | undefined): tile is Tile =>
  tile?.ground !== undefined;

export function heightInTile(
  tile: TilePlace,
  { step, pointsPerSide }: TileGrid,
  x: number,
  z: number,
): number {
  const grid = {
    heights: tile.ground ?? [],
    columns: pointsPerSide,
    rows: pointsPerSide,
    step,
    x0: tile.x0,
    z0: tile.z0,
  };
  return heightInGrid(grid, x, z) / CM;
}

/** Metres to the edge of a tile, 0 inside. */
export function distanceToTile({ cx, cz }: Pick<TilePlace, 'cx' | 'cz'>, size: number, x: number, z: number) {
  const half = size / 2;
  return Math.hypot(Math.max(0, Math.abs(x - cx) - half), Math.max(0, Math.abs(z - cz) - half));
}

/** Radius of a trunk, for obstacles. */
const trunkRadius = (heightCm: number) => (0.16 + heightCm * 0.00017) * 0.8;

function toSolid({ cx, cz }: TilePlace, line: FlatLine): Solid {
  const outline = new Float32Array(line.length);
  let [minX, maxX, minZ, maxZ] = [1e9, -1e9, 1e9, -1e9];
  for (let i = 0; i < line.length; i += 2) {
    const x = (outline[i] = cx + (line[i] ?? 0) / CM);
    const z = (outline[i + 1] = cz + (line[i + 1] ?? 0) / CM);
    [minX, maxX, minZ, maxZ] = [Math.min(minX, x), Math.max(maxX, x), Math.min(minZ, z), Math.max(maxZ, z)];
  }
  return [minX, maxX, minZ, maxZ, outline];
}

/** Fills a tile from its file. `oldTownGroundAt` is the finer ground of the old town. */
export function readTileFile(
  place: TilePlace,
  buffer: ArrayBuffer,
  grid: TileGrid,
  oldTownGroundAt: (x: number, z: number) => number,
): CityTile {
  const textLength = new DataView(buffer).getUint32(0, true);
  const text = new TextDecoder().decode(new Uint8Array(buffer, 4, textLength));
  const content = JSON.parse(text) as TileContent;
  const heightCount = grid.pointsPerSide ** 2;
  const tile = Object.assign(place, content, {
    ground: new Int16Array(buffer, 4 + textLength, heightCount),
    shapes: new Int16Array(buffer, 4 + textLength + heightCount * 2),
    solids: [...content.houses.flatMap((house) => house.f), ...content.over].map((line) =>
      toSolid(place, line),
    ),
    trunks: content.trees.map(([x, z, height]): Trunk => [
      place.cx + x / CM,
      place.cz + z / CM,
      trunkRadius(height),
    ]),
  });
  fitToOldTown(tile, grid, oldTownGroundAt);
  return tile;
}

const FITTING_M = 30;

/** Brings the heights near the old town to those of its finer grid, so that no step is left between them. */
function fitToOldTown(tile: CityTile, grid: TileGrid, oldTownGroundAt: (x: number, z: number) => number) {
  const { x0, z0, ground } = tile;
  if (x0 > 260 || x0 + 200 < -380 || z0 > 290 || z0 + 200 < -450) return;
  const changes: [index: number, change: number][] = [];
  for (let index = 0; index < grid.pointsPerSide ** 2; index++) {
    const x = x0 + (index % grid.pointsPerSide) * grid.step;
    const z = z0 + Math.floor(index / grid.pointsPerSide) * grid.step;
    const [edgeX, edgeZ] = nearestInOldTown(x, z);
    const distance = Math.hypot(x - edgeX, z - edgeZ);
    if (distance >= FITTING_M) continue;
    const difference = oldTownGroundAt(edgeX, edgeZ) - heightInTile(tile, grid, edgeX, edgeZ);
    changes.push([index, difference * (1 - distance / FITTING_M) * CM]);
  }
  for (const [index, change] of changes) ground[index] = (ground[index] ?? 0) + change;
}
