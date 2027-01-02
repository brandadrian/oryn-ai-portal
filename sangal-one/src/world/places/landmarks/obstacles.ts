import type { Solid } from '../../../domain/city/tile';
import type { Stage } from '../../../domain/city/water';
import type { Districts } from '../place-kit/district-tile';
import { tileKeyAt } from '../place-kit/place-surface';

/** Where people can stand above the ground, and where nobody can walk */
export interface Obstacles {
  stages: readonly Stage[];
  solids: readonly Solid[];
}

type Spot = readonly [x: number, z: number];

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** Solid of a flat list of corners: x, z, x, z and so on */
export function solidOf(corners: readonly Spot[]): Solid {
  const xs = corners.map(([x]) => x);
  const zs = corners.map(([, z]) => z);
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), corners.flat()];
}

const keysOfStage = ({ frame, halfLength, halfWidth }: Stage): string[] =>
  CORNERS.map(([along, across]) => {
    const { x, z } = frame.pointAt(along * halfLength, across * halfWidth);
    return tileKeyAt(x, z);
  });

const keysOfSolid = ([minX, maxX, minZ, maxZ]: Solid): string[] => [
  tileKeyAt(minX, minZ),
  tileKeyAt(maxX, minZ),
  tileKeyAt(minX, maxZ),
  tileKeyAt(maxX, maxZ),
];

/** Sorts the obstacles to every tile that they touch, because the game only asks the tile below the feet */
export function obstaclesPerTile({ stages, solids }: Obstacles): Map<string, Obstacles> {
  const keys = new Set([...stages.flatMap(keysOfStage), ...solids.flatMap(keysOfSolid)]);
  const entries = [...keys].map((key): [string, Obstacles] => [
    key,
    {
      stages: stages.filter((stage) => keysOfStage(stage).includes(key)),
      solids: solids.filter((solid) => keysOfSolid(solid).includes(key)),
    },
  ]);
  return new Map(entries);
}

/** Adds them to each tile whenever it is built. A landmark may be drawn with the tile next to them. */
export function addObstacles(districts: Pick<Districts, 'onTile'>, obstacles: Obstacles): void {
  for (const [key, { stages, solids }] of obstaclesPerTile(obstacles))
    districts.onTile(key, (tile) => {
      (tile.decks ??= []).push(...stages);
      tile.solids.push(...solids);
    });
}
