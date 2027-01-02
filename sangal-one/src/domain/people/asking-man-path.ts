import { directionTo, distanceBetween, type Point } from '../../shared/geometry';
import type { Random } from '../../shared/random';
import type { StandIn } from './stand-in';
import type { Standing } from './clear-people';
import { isWayOpen, staysOffStreet, WalkNet, type WalkSpace } from './walk-net';

export interface ManSpace extends WalkSpace {
  /** Is a circle of this radius at (x, z) in the picture? */
  isSeen: (x: number, z: number, radius: number) => boolean;
  /** The list of passers-by. The man adds his stand-in while he is around. */
  passers: () => Standing[];
  random: Random;
}

export interface Watcher extends Point {
  /** 0 looks north (-z), a quarter turn looks east (+x). */
  heading: number;
}

const ARRIVAL_TRIES = 60;
const LONGEST_WAY = 90;
const WAY_OUT_TRIES = 40;
/** He keeps this distance to the player and to other people. */
const PLAYER_SPACE = 1.1;
const PASSER_SPACE = 0.8;

/** A place out of sight about 20 metres away, preferably in front of the player. Null if there is none. */
export function findArrival(player: Watcher, space: ManSpace): Point | null {
  const net = new WalkNet(player, space);
  const cells = net.cells.filter((cell) => {
    const distance = distanceBetween(player, net.placeOf(cell));
    return distance > 18 && distance < 27;
  });
  let best: Point | null = null;
  let bestScore = -1;
  for (let i = 0; i < ARRIVAL_TRIES && cells.length > 0; i++) {
    const cell = cells[Math.floor(space.random() * cells.length)] ?? 0;
    const place = net.placeOf(cell);
    const ahead =
      ((place.x - player.x) * Math.sin(player.heading) - (place.z - player.z) * Math.cos(player.heading)) /
      20;
    const score = ahead + space.random() * 0.4 + 2;
    if (
      score <= bestScore ||
      space.clearanceAt(place.x, place.z) < 0.7 ||
      space.isSeen(place.x, place.z, 1) ||
      net.trailFrom(cell).length > LONGEST_WAY
    )
      continue;
    best = place;
    bestScore = score;
  }
  return best;
}

export function findWayTo(player: Point, man: Point, space: WalkSpace): Point[] {
  const net = new WalkNet(player, space);
  const way = net.trailFrom(net.cellAt(man));
  return way.length > 0 ? way : [{ x: player.x, z: player.z }];
}

/** A way that leads out of sight and not past the player. */
export function findWayOut(man: Point, player: Point, space: ManSpace): Point[] {
  const net = new WalkNet(man, space);
  const towardsPlayer = directionTo(man, player);
  let best = 0;
  let bestScore = -9;
  for (let i = 0; i < WAY_OUT_TRIES; i++) {
    const cell = net.cells[Math.floor((0.35 + 0.65 * space.random()) * net.cells.length)] ?? 0;
    const place = net.placeOf(cell);
    const distance = distanceBetween(player, place);
    const isHidden = distance > 15 && !space.isSeen(place.x, place.z, 1);
    const score =
      Math.min(30, distance) / 15 -
      Math.max(0, Math.cos(directionTo(man, place) - towardsPlayer)) * 2 +
      (isHidden ? 2 : 0);
    if (score <= bestScore) continue;
    bestScore = score;
    best = cell;
  }
  return net.trailFrom(best).reverse();
}

/** Drops the points he has passed or can cut off. Returns the next one, null at the end of the way. */
export function nextGoal(way: Point[], man: Point, space: WalkSpace): Point | null {
  const isAt = (point: Point | undefined, radius: number) =>
    point !== undefined && distanceBetween(man, point) < radius;
  while (way.length > 1 && isAt(way[0], 0.5)) way.shift();
  // The farthest point with a free line to it
  for (let i = Math.min(way.length - 1, 16); i > 0; i--) {
    const point = way[i];
    if (!point || !isWayOpen(man, point, space) || !staysOffStreet(man, point, space.isStreet)) continue;
    way.splice(0, i);
    break;
  }
  if (way.length === 1 && isAt(way[0], 0.4)) way.length = 0;
  return way[0] ?? null;
}

/** Pushes a place away from the other people, at most a little per call. */
export function avoidPassers(place: Point, standIn: StandIn, space: ManSpace, seconds: number): Point {
  let { x, z } = place;
  for (const passer of space.passers()) {
    if ((passer as object) === standIn || !passer.group.visible) continue;
    const dx = x - passer.group.position.x;
    const dz = z - passer.group.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= PASSER_SPACE || distance <= 0.01) continue;
    x += (dx / distance) * Math.min(PASSER_SPACE - distance, seconds * 1.5);
    z += (dz / distance) * Math.min(PASSER_SPACE - distance, seconds * 1.5);
  }
  return { x, z };
}

/** Would a step to `next` lead into the player, a wall or a vehicle? Steps that lead away from them are fine. */
export function isStepBlocked(next: Point, man: Point, player: Point, space: WalkSpace): boolean {
  const toPlayer = distanceBetween(player, next);
  if (toPlayer < PLAYER_SPACE && toPlayer < distanceBetween(player, man)) return true;
  const clearance = space.clearanceAt(next.x, next.z);
  if (clearance < 0.22 && clearance < space.clearanceAt(man.x, man.z)) return true;
  return space.vehicles().some((vehicle) => {
    const isNear = Math.abs(vehicle.x - next.x) < 16 && Math.abs(vehicle.z - next.z) < 16;
    const distance = isNear ? space.distanceToVehicle(vehicle, next.x, next.z) : 9;
    return distance < 0.25 && distance < space.distanceToVehicle(vehicle, man.x, man.z);
  });
}
