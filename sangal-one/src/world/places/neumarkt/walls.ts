import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import type { CityBatch } from '../../building-kit/city-batch';
import { drawPicture, type PictureArea } from '../../building-kit/picture-area';
import { WallFrame } from '../../building-kit/wall-frame';
import type { Material } from 'three';
import type { MeasuredTile } from '../measured-tile';
import type { NeumarktMaterials } from './pictures';

const PODIUM_TILE_WIDTH = 6.4;
const PODIUM_TILE_HEIGHT = 6;
const TOWER_TILE_WIDTH = 12.8;
const TOWER_FLOOR_HEIGHT = 3.35;
const FOUNDATION_DEPTH = 1;
export const LOW_WALL_HEIGHT = 5;
const RIM_HEIGHT = 0.22;
const HIDDEN_WALL = 2;

/** A wall of the survey in metres */
export interface NeumarktWall {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  base: number;
  eaves: number;
  podiumTop: number;
  length: number;
  isOnGround: boolean;
  tile: MeasuredTile;
}

export function readWalls(
  tile: MeasuredTile,
  { houseId, podiumTop }: NeumarktContent['buildings'][number],
): NeumarktWall[] {
  return tile.houses
    .filter((house) => String(house.id) === houseId)
    .flatMap((house) => house.p)
    .map((wall) => {
      const [x1 = 0, z1 = 0, x2 = 0, z2 = 0, base = 0, eaves = 0] = wall
        .slice(0, 6)
        .map((value, index) => value / 100 + (index > 3 ? 0 : index % 2 ? tile.cz : tile.cx));
      return {
        ...{ x1, z1, x2, z2, base, eaves, podiumTop },
        length: Math.hypot(x2 - x1, z2 - z1),
        isOnGround: !((wall[7] ?? 0) & HIDDEN_WALL),
        tile,
      };
    });
}

export const frameOf = (
  batch: CityBatch,
  { x1, z1, x2, z2 }: NeumarktWall,
  base: number,
  eave: number,
): WallFrame => new WallFrame(batch, { from: { x: x1, z: z1 }, to: { x: x2, z: z2 }, base, eave });

function drawWallQuad(
  batch: CityBatch,
  material: Material,
  [{ x1, z1, x2, z2 }, bottom, top]: [NeumarktWall, number, number],
  area: PictureArea,
): void {
  drawPicture(batch, { material, area }, [
    [x1, bottom, z1],
    [x2, bottom, z2],
    [x2, top, z2],
    [x1, top, z1],
  ]);
}

function drawTowerWall(batch: CityBatch, material: Material, wall: NeumarktWall, bottom: number): void {
  const columns = Math.max(1, Math.round((wall.length / TOWER_TILE_WIDTH) * 8));
  const floors = Math.max(1, Math.round((wall.eaves - bottom) / TOWER_FLOOR_HEIGHT));
  drawWallQuad(batch, material, [wall, bottom, wall.eaves], {
    left: 0,
    right: columns / 8,
    bottom: -floors / 2,
    top: 0,
  });
}

function drawPodiumWall(batch: CityBatch, material: Material, wall: NeumarktWall): void {
  const { base, podiumTop, length } = wall;
  const bottom = base - FOUNDATION_DEPTH;
  const columns = Math.max(1, Math.round((length / PODIUM_TILE_WIDTH) * 2)) / 2;
  drawWallQuad(batch, material, [wall, bottom, podiumTop], {
    left: 0,
    right: columns,
    bottom: 1 - (podiumTop - bottom) / PODIUM_TILE_HEIGHT,
    top: 1,
  });
}

export function drawWall(
  batch: CityBatch,
  materials: NeumarktMaterials,
  wall: NeumarktWall,
  lineColor: string,
): void {
  const frame = frameOf(batch, wall, wall.base, wall.eaves);
  if (wall.eaves - wall.base < LOW_WALL_HEIGHT && !wall.isOnGround) {
    drawWallQuad(batch, materials.roofBox, [wall, wall.base, wall.eaves], {
      left: 0,
      right: 1,
      bottom: 0,
      top: 1,
    });
    return;
  }
  if (wall.isOnGround) drawPodiumWall(batch, materials.podium, wall);
  const isTower = wall.eaves > wall.podiumTop + LOW_WALL_HEIGHT;
  if (isTower) drawTowerWall(batch, materials.tower, wall, wall.isOnGround ? wall.podiumTop : wall.base);
  frame.block([0, wall.eaves - wall.base, 0.12], [wall.length + 0.2, RIM_HEIGHT, 0.3], lineColor);
}

/** The level triangles of the survey */
export function drawRoofs(batch: CityBatch, roof: Material, tile: MeasuredTile, houseId: string): void {
  let first = 0;
  for (const house of tile.houses) {
    if (String(house.id) === houseId)
      for (let index = first; index < first + house.r; index++) {
        const [first, second, third] = [0, 3, 6].map((offset): [number, number, number] => {
          const at = index * 9 + offset;
          return [
            tile.cx + (tile.shapes[at] ?? 0) / 50,
            (tile.shapes[at + 1] ?? 0) / 50,
            tile.cz + (tile.shapes[at + 2] ?? 0) / 50,
          ];
        });
        if (first && second && third) batch.triangle(roof, [first, second, third]);
      }
    first += house.r;
  }
}
