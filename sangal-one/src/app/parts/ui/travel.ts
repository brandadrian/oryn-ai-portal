// Jumps to another place, by the large map, the search and the list of known places
import { freeView, openDirection } from '../../../domain/controls/open-view';
import { isInGrid, type WalkableCells } from '../../../domain/map/walkable-cells';
import type { RoundObstacle, TourStop } from '../../../domain/people/player-rules';
import type { Point } from '../../../shared/geometry';
import { createOldTownCells, OLD_TOWN_GRID } from '../../travel/old-town-cells';
import { game } from '../core/state';
import { parts } from '../parts';

/** Distance of the camera on foot, and how much its room counts compared with the view */
const CAMERA_M = 3.8;
const CAMERA_WEIGHT = 5;
const BODY_M = 0.3;

/** Made at the first jump within the old town */
let cells: WalkableCells | undefined;

function createCells(): WalkableCells {
  const trees: { collisions: readonly RoundObstacle[] } = parts.trees;
  const player: { MONUMENTS: readonly RoundObstacle[]; targets: readonly TourStop[] } = parts.player;
  return createOldTownCells(
    { isHouse: parts.terrain.footprint, round: [...trees.collisions, ...player.MONUMENTS] },
    player.targets.map(([x, z]) => ({ x, z })),
  );
}

/** Has somebody room to stand here? Only asks for houses and the edge of the city. */
export const hasRoomFor = (x: number, z: number): boolean => {
  const player: { hit: (x: number, z: number) => boolean } = parts.player;
  return ![-BODY_M, BODY_M].some(
    (side) => player.hit(x + side, z - BODY_M) || player.hit(x + side, z + BODY_M),
  );
};

function nearestWalkable(target: Point): Point {
  cells ??= createCells();
  return cells.nearest(target, hasRoomFor) ?? target;
}

/** `then` is called after the arrival, outside of the old town the ground is loaded first. */
export function jumpTo(x: number, z: number, then?: () => void): void {
  if (!isInGrid(OLD_TOWN_GRID, { x, z })) {
    parts.citymap.travelFar(x, z, then);
    return;
  }
  Object.assign(game, nearestWalkable({ x, z }));
  land();
  then?.();
}

/** The player has just arrived here: on foot, at rest and not in front of a wall. */
export function land(): void {
  parts.decks.levelReset();
  parts.menuHost.largeMap().hidden = true;
  Object.assign(game, { drive: false, v: 0, keys: {}, lastUI: -999, pitch: 0.065, sx: 999 });
  const isSolidAhead = (yaw: number) => (distance: number) =>
    parts.player.solid(game.x + Math.sin(yaw) * distance, game.z - Math.cos(yaw) * distance);
  game.a = openDirection(
    game.a,
    (yaw) => freeView(isSolidAhead(yaw)) + CAMERA_WEIGHT * parts.camera.freeDistance(yaw, CAMERA_M),
  );
}

export function setup(): void {
  cells = undefined;
}
