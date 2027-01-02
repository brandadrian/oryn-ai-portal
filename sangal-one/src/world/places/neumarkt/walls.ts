import type { NeumarktContent } from '../../../content/schemas/neumarkt';
import type { CityBatch } from '../../building-kit/city-batch';
import { WallFrame } from '../../building-kit/wall-frame';
import type { MeasuredTile } from '../measured-tile';

/** Lower walls on a roof belong to machine rooms */
const LOW_WALL_HEIGHT = 5;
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

type Corrections = NonNullable<NeumarktContent['buildings'][number]['corrections']>;

export function readWalls(
  tile: MeasuredTile,
  { houseId, podiumTop, corrections = [] }: NeumarktContent['buildings'][number],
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
    })
    .flatMap((wall) => correct(wall, corrections));
}

const SAME_PLACE_M = 0.3;

function correct(wall: NeumarktWall, corrections: Corrections): NeumarktWall[] {
  const correction = corrections.find(
    ({ from, to }) =>
      Math.hypot(wall.x1 - from[0], wall.z1 - from[1]) < SAME_PLACE_M &&
      Math.hypot(wall.x2 - to[0], wall.z2 - to[1]) < SAME_PLACE_M,
  );
  if (!correction) return [wall];
  return correction.walls.map(([x1, z1, x2, z2]) => ({
    ...wall,
    ...{ x1, z1, x2, z2 },
    length: Math.hypot(x2 - x1, z2 - z1),
  }));
}

export const frameOf = (
  batch: CityBatch,
  { x1, z1, x2, z2 }: NeumarktWall,
  base: number,
  eave: number,
): WallFrame => new WallFrame(batch, { from: { x: x1, z: z1 }, to: { x: x2, z: z2 }, base, eave });

/** Wall of a machine room on the roof */
export const isRoofBox = (wall: NeumarktWall): boolean =>
  !wall.isOnGround && wall.eaves - wall.base < LOW_WALL_HEIGHT;

export const isTower = (wall: NeumarktWall): boolean => wall.eaves > wall.podiumTop + LOW_WALL_HEIGHT;
