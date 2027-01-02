// Jumps to another place, by the large map, the search and the list of known places
import { freeView, openDirection } from '../../../domain/controls/open-view';
import { isInGrid } from '../../../domain/map/walkable-cells';
import type { RoundObstacle, TourStop } from '../../../domain/people/player-rules';
import type { Point } from '../../../shared/geometry';
import { OLD_TOWN_GRID, OldTownCells, toCellPlace } from '../../travel/old-town-cells';
import { game } from '../core/state';
import { parts } from '../parts';

/** Distance of the camera on foot, and how much its room counts compared with the view */
const CAMERA_M = 3.8;
const CAMERA_WEIGHT = 5;
const BODY_M = 0.3;

/** Pause between two steps of the preparation, so that the game goes on smoothly */
const PAUSE_MS = 30;

let cells: OldTownCells | undefined;

function createCells(): OldTownCells {
  const trees: { collisions: readonly RoundObstacle[] } = parts.trees;
  const player: { MONUMENTS: readonly RoundObstacle[]; targets: readonly TourStop[] } = parts.player;
  return new OldTownCells(
    { isHouse: parts.terrain.footprint, round: [...trees.collisions, ...player.MONUMENTS] },
    player.targets.map(([x, z]) => ({ x, z })),
  );
}

/** Finds the walkable places bit by bit, so that the first jump does not have to wait for it. */
function prepareCells(): void {
  cells ??= createCells();
  if (!cells.prepare()) setTimeout(prepareCells, PAUSE_MS);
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
  return cells.get().nearest(target, hasRoomFor) ?? target;
}

/** A known place is free to stand on, so it does not have to wait for all walkable places. */
function arrivalAt(target: Point, isKnownPlace: boolean): Point {
  const cell = toCellPlace(target);
  if (isKnownPlace && !cells?.isReady && hasRoomFor(cell.x, cell.z)) return cell;
  return nearestWalkable(target);
}

function travel(target: Point, isKnownPlace: boolean, then?: () => void): void {
  if (!isInGrid(OLD_TOWN_GRID, target)) {
    parts.citymap.travelFar(target.x, target.z, then);
    return;
  }
  Object.assign(game, arrivalAt(target, isKnownPlace));
  land();
  then?.();
}

/** `then` is called after the arrival, outside of the old town the ground is loaded first. */
export function jumpTo(x: number, z: number, then?: () => void): void {
  travel({ x, z }, false, then);
}

/** Jump to a start place, which is known to be walkable. */
export function jumpToPlace(x: number, z: number, then?: () => void): void {
  travel({ x, z }, true, then);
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
  setTimeout(prepareCells, PAUSE_MS);
}
