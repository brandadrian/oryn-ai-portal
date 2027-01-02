// Passers-by follow the player out of the old town: they walk to and fro on pavements and footpaths nearby
import type { Random } from '../../shared/random';
import { lineGap, type District } from './district-ground';

/** [x1, z1, x2, z2, half width, kind, name, bridge] */
export type RoadLine = [number, number, number, number, number, string, string, unknown];

/** A walk to and fro between (X, Z) and (U, V), L metres long */
export interface Walk {
  X: number;
  Z: number;
  U: number;
  V: number;
  L: number;
  offset: number;
  speed: number;
  lag?: number;
}

export interface Walker extends Walk {
  /** The walk in the old town, kept while the walker is outside */
  home?: Walk | null;
  ox?: number;
  oz?: number;
  still?: number;
  waits?: boolean;
  turn?: boolean;
  /** Standing people stay where they are */
  heading?: number;
}

export interface CrowdWorld {
  player: { x: number; z: number };
  random: Random;
  /** Time of the city in milliseconds */
  time: () => number;
  isSeen: (x: number, z: number, radius?: number) => boolean;
  isInOldTown: (x: number, z: number) => boolean;
  gapAt: (x: number, z: number) => number;
  /** Loaded tiles within d metres */
  tilesNear: (dist: number) => District[];
  linesOf: (tile: District) => RoadLine[];
  hasSidewalk: (kind: string) => boolean;
  isPath: (kind: string) => boolean;
  isCarRoad: (kind: string) => boolean;
  /** Most walkers outside at the same time */
  crowd: number;
}

/** Where the walker is now */
export function spotOf(world: Pick<CrowdWorld, 'time'>, point: Walk): [number, number] {
  const along =
    (((((world.time() - (point.lag ?? 0)) * 0.001 * point.speed) / point.L + point.offset * 2) % 2) + 2) % 2;
  const item = along > 1 ? 2 - along : along;
  return [point.X + (point.U - point.X) * item, point.Z + (point.V - point.Z) * item];
}

function pick<Item>(items: readonly Item[], random: Random): Item | undefined {
  return items[Math.floor(random() * items.length)];
}

/** A road or path line of a tile near the player, or null */
function pickLine(world: CrowdWorld): { line: RoadLine; all: RoadLine[] } | null {
  const tiles = world.tilesNear(80);
  const tile = tiles.length ? pick(tiles, world.random) : undefined;
  if (!tile) return null;
  const all = world.linesOf(tile);
  const line = all.length ? pick(all, world.random) : undefined;
  return line ? { line, all } : null;
}

/** Nothing in the way: not in the old town, not at a house and not on a road */
function isWalkClear(
  world: CrowdWorld,
  roads: readonly RoadLine[],
  at: (along: number) => [number, number],
  length: number,
): boolean {
  for (let along = 0; along <= length; along += 0.8) {
    const [x, z] = at(along);
    if (
      world.isInOldTown(x, z) ||
      world.gapAt(x, z) < 0.45 ||
      roads.some((road) => lineGap(road, x, z) < road[4] + 0.25)
    )
      return false;
  }
  return true;
}

/** A straight piece of pavement or footpath 20 to 90 m from the player, clear of roads and houses */
function findWalk(world: CrowdWorld): Walk | null {
  const picked = pickLine(world);
  if (!picked) return null;
  const [x1, z1, x2, z2, width, kind, , bridge] = picked.line;
  const isRoad = world.hasSidewalk(kind);
  const lineLength = Math.hypot(x2 - x1, z2 - z1);
  if (bridge || (!isRoad && !world.isPath(kind)) || lineLength < 11) return null;
  // Pavements lie beside the road on a random side, footpaths in their middle
  const offset = isRoad ? (width + 0.9) * (world.random() < 0.5 ? -1 : 1) : world.random() - 0.5;
  const length = Math.min(lineLength - 3, 14 + world.random() * 32);
  const start = 1.5 + world.random() * (lineLength - 3 - length);
  const ux = (x2 - x1) / lineLength;
  const uz = (z2 - z1) / lineLength;
  const at = (along: number): [number, number] => [
    x1 + ux * (start + along) - uz * offset,
    z1 + uz * (start + along) + ux * offset,
  ];
  const [x, z] = at(0);
  const [endX, endZ] = at(length);
  const [middleX, middleZ] = [(x + endX) / 2, (z + endZ) / 2];
  const distance = Math.hypot(middleX - world.player.x, middleZ - world.player.z);
  if (distance < 20 || distance > 90) return null;
  const roadsHere = picked.all.filter(
    (road) => world.isCarRoad(road[5]) && lineGap(road, middleX, middleZ) < length / 2 + 8,
  );
  if (!isWalkClear(world, roadsHere, at, length)) return null;
  return {
    X: x,
    Z: z,
    U: endX,
    V: endZ,
    L: length,
    offset: world.random(),
    speed: 0.25 + world.random() * 0.06,
    lag: 0,
  };
}

/** Sends the walker on a walk outside; `open` right after a jump, when it may appear in sight */
export function stroll(person: Walker, open: boolean, world: CrowdWorld): boolean {
  const walk = findWalk(world);
  if (!walk) return false;
  const [x, z] = spotOf(world, walk);
  const distance = Math.hypot(x - world.player.x, z - world.player.z);
  walk.speed = person.home?.speed ?? person.speed;
  if (open ? distance < 14 : distance < 57 && (distance < 20 || world.isSeen(x, z, 1))) return false;
  person.home ??= {
    X: person.X,
    Z: person.Z,
    U: person.U,
    V: person.V,
    L: person.L,
    offset: person.offset,
    speed: person.speed,
  };
  Object.assign(person, walk, { ox: 0, oz: 0, still: 0, waits: false, turn: false });
  return true;
}

/** Back to the old town once neither the place outside nor the one at home is in sight */
function mayGoHome(person: Walker, home: Walk, arrived: number, world: CrowdWorld): boolean {
  const [x, z] = spotOf(world, person);
  const distance = Math.hypot(x - world.player.x, z - world.player.z);
  const [homeX, homeZ] = spotOf(world, { ...home, lag: 0 });
  const homeDistance = Math.hypot(homeX - world.player.x, homeZ - world.player.z);
  return (
    arrived > 0 ||
    ((distance > 57 || !world.isSeen(x, z, 1)) &&
      (homeDistance > 57 || (homeDistance > 12 && !world.isSeen(homeX, homeZ, 1))))
  );
}

function sendOut(person: Walker, arrived: number, world: CrowdWorld): boolean {
  for (let step = arrived > 0 ? 12 : 3; step > 0; step--) if (stroll(person, arrived > 0, world)) return true;
  return false;
}

export class Crowd {
  private turnNext = 0;

  constructor(private readonly world: CrowdWorld) {}

  /** A few walkers per picture, all of them right after a jump */
  step(everyone: readonly Walker[], isOutside: boolean, arrived: number): void {
    const people = everyone.filter((person) => person.heading === undefined);
    const world = this.world;
    let away = people.filter((person) => person.home).length;
    for (let count = arrived > 0 ? people.length : 5; count > 0; count--) {
      const personP = people[this.turnNext++ % people.length];
      if (!personP) continue;
      const [across, speed] = spotOf(world, personP);
      const dist = Math.hypot(across - world.player.x, speed - world.player.z);
      if (personP.home) {
        if (!isOutside) {
          if (mayGoHome(personP, personP.home, arrived, world))
            Object.assign(personP, personP.home, {
              home: null,
              ox: 0,
              oz: 0,
              lag: 0,
              waits: false,
              turn: false,
            });
        } else if (dist > 105) stroll(personP, arrived > 0, world);
      } else if (isOutside && dist > 110 && away < world.crowd && sendOut(personP, arrived, world)) away++;
    }
  }
}
