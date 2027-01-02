// SANGAL ONE · Where the player starts, what is in the way and the small map
import { parts } from '../parts';
import {
  obstaclesFrom,
  tourStopsFrom,
  type RoundObstacle,
  type TourStop,
} from '../../../domain/people/player-rules';
import { drawSmallMap } from '../../../ui/map/small-map';
import { content } from '../core/loaded-data';
import { game } from '../core/state';

interface RentalScooters {
  drawOnMap: (context: CanvasRenderingContext2D) => void;
}

const MAP_REACH_M = 80;
/** Half the width of a vehicle and of a person */
const HALF_WIDTH_M = { driving: 0.9, walking: 0.27 };

// Filled in setup() from the content of the year, other parts keep these lists
export const targets: TourStop[] = [];
export const MONUMENTS: RoundObstacle[] = [];

/** Height of the feet: on bridges and in underpasses it is not the one of the ground. */
export const standY = (): number => parts.decks.feet();

export const hit = (x: number, z: number): boolean => parts.districts.outside(x, z) || solid(x, z);

export function solid(x: number, z: number): boolean {
  const onLevel = parts.decks.levelSolid(x, z);
  if (onLevel !== null) return onLevel;
  if (MONUMENTS.some(([postX, postZ, radius]) => Math.hypot(x - postX, z - postZ) < radius)) return true;
  return parts.districts.inCore(x, z) ? parts.terrain.footprint(x, z) : game.districtSolid(x, z);
}

/** A tree or post only blocks the way towards it, so that nobody gets stuck. */
const meetsPost = (x: number, z: number, halfWidth: number): boolean =>
  (parts.trees.collisions as readonly RoundObstacle[]).some(([postX, postZ, radius]) => {
    const distance = Math.hypot(postX - x, postZ - z);
    return (
      distance < radius + halfWidth &&
      distance < Math.hypot(postX - game.x, postZ - game.z) &&
      parts.decks.sameLevel(postX, postZ)
    );
  });

export function blocked(x: number, z: number): boolean {
  const halfWidth = game.drive ? HALF_WIDTH_M.driving : HALF_WIDTH_M.walking;
  if (meetsPost(x, z, halfWidth)) return true;
  if (!game.drive && parts.vehicles.vehicleHit(x, z, halfWidth)) return true;
  const sides = [-halfWidth, halfWidth];
  return sides.some((right) => sides.some((front) => hit(x + right, z + front))) || hit(x, z);
}

function nextGoal(): { x: number; z: number } | null {
  const { target } = parts.missions.missions;
  if (target) return target;
  const stop = game.exploring ? undefined : targets[game.idx];
  return stop ? { x: stop[0], z: stop[1] } : null;
}

export function drawMap(canvas: HTMLCanvasElement, isLarge: boolean): void {
  if (isLarge) {
    parts.citymap.drawCityMap(canvas);
    return;
  }
  const { x, z } = game;
  drawSmallMap(canvas, {
    player: { x, z, angle: game.a },
    goal: nextGoal(),
    car: game.drive ? null : { x: game.cx, z: game.cz },
    drawStreets: (context) => {
      const [west, east, north, south] = [x - MAP_REACH_M, x + MAP_REACH_M, z - MAP_REACH_M, z + MAP_REACH_M];
      parts.citymap.mapPieces(context, west, east, north, south, 1);
    },
    drawScooters: (context) => {
      (parts.scooters.rentalScooters as RentalScooters).drawOnMap(context);
    },
  });
}

export function setup(): void {
  targets.push(...tourStopsFrom(content.people.tourStops));
  MONUMENTS.push(...obstaclesFrom(content.people.monuments));
  Object.assign(game, { x: -151, z: -153, a: 1.06, pitch: 0.065, v: 0, drive: false, keys: {} });
  // The own car stands next to the player
  Object.assign(game, { cx: -155, cz: -154, ca: 1.45 });
  Object.assign(game, { idx: 5, sx: 999, sz: 999 });
}
