import type { RoundObstacle } from '../../domain/people/player-rules';
import { addObstacles } from '../../domain/people/pipo-place';
import type { GapGrid } from '../../domain/traffic/gap-field';
import type { Point } from '../../shared/geometry';

interface TileWithObstacles {
  key: string;
  trunks: RoundObstacle[];
}

/** The lists in which the game keeps its obstacles. */
export interface ObstacleLists {
  /** What the player cannot walk through. */
  forPlayer: RoundObstacle[];
  /** Free distances of the old town for the vehicles. */
  grid: GapGrid;
  isInOldTown: (x: number, z: number) => boolean;
  tileKey: (x: number, z: number) => string;
  /** Called for each tile outside the old town, `phase` 1 when its houses are there. */
  whenTileIsBuilt: { push: (hook: (tile: TileWithObstacles, phase: number) => void) => unknown };
}

const PIPO_RADIUS = 0.36;
const STOOL_RADIUS = 0.22;
/** Vehicles keep a little more distance. */
const PIPO_RADIUS_FOR_VEHICLES = 0.5;
const STOOL_RADIUS_FOR_VEHICLES = 0.3;

/** Keeps the player and vehicles away from Pipo and his stool. Returns how to open his place and close it again. */
export function blockPlace(lists: ObstacleLists, { x, z }: Point, stool: Point): (isOpen: boolean) => void {
  const post: RoundObstacle = [x, z, PIPO_RADIUS];
  lists.forPlayer.push(post, [stool.x, stool.z, STOOL_RADIUS]);
  if (lists.isInOldTown(x, z))
    addObstacles(lists.grid, { x, z }, [
      { x, z, radius: PIPO_RADIUS_FOR_VEHICLES },
      { ...stool, radius: STOOL_RADIUS_FOR_VEHICLES },
    ]);
  else
    lists.whenTileIsBuilt.push((tile, phase) => {
      if (phase && tile.key === lists.tileKey(x, z))
        tile.trunks.push([x, z, PIPO_RADIUS_FOR_VEHICLES], [stool.x, stool.z, STOOL_RADIUS_FOR_VEHICLES]);
    });
  return (isOpen) => {
    post[2] = isOpen ? 0 : PIPO_RADIUS;
  };
}
