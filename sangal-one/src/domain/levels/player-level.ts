// On which level somebody is: on the ground, on a bridge or in an underpass. It depends on where they were before
import type { Point } from '../../shared/geometry';
import { heightOn, isInBox, isInHole, LevelMap, STEP_UP_M, type Floor, type LevelCell } from './level-map';

export interface LevelWorld {
  levels: LevelMap;
  groundAt: (x: number, z: number) => number;
  isDriving: () => boolean;
}

/** Something that was moved further than this did not walk there */
const JUMP_M = 4;
/** Lowest step down without falling */
const STEP_DOWN_M = { walking: 0.9, driving: 1.3 };
const HEADROOM_M = 1.9;
/** Everything closer than this is on the same level */
const SAME_LEVEL_M = 2.5;
/** Above everything, to find the topmost surface */
const SKY_M = 1e4;

export class PlayerLevel {
  /** Height of the feet or wheels, null before the first step and after a jump */
  height: number | null = null;
  /** Bridge or underpass below the feet, null on the ground */
  floor: Floor | null = null;
  readonly #world: LevelWorld;
  #last: Point = { x: 1e9, z: 1e9 };

  constructor(world: LevelWorld) {
    this.#world = world;
  }

  /** In a room below the ground. The rest of the city is not drawn then. */
  get isInRoom(): boolean {
    return Boolean(this.floor?.ring);
  }

  get isBelow(): boolean {
    return Boolean(this.floor?.under);
  }

  heightAbove(x: number, z: number): number {
    return this.height ?? this.#world.groundAt(x, z);
  }

  reset(): void {
    this.height = null;
    this.floor = null;
  }

  /** Somebody was brought here and stands at this height. */
  arriveAt(place: Point, height: number): void {
    this.reset();
    this.#last = { x: place.x, z: place.z };
    this.height = height;
  }

  /** Follows somebody to the next place. */
  moveTo(place: Point): number {
    if (Math.hypot(place.x - this.#last.x, place.z - this.#last.z) > JUMP_M) this.reset();
    this.#last = { x: place.x, z: place.z };
    const { height, floor } = this.surfaceAt(place.x, place.z, this.heightAbove(place.x, place.z));
    this.floor = height === null ? null : floor;
    this.height = height ?? this.#world.groundAt(place.x, place.z);
    return this.height;
  }

  surfaceAt(x: number, z: number, from: number, stepUp = STEP_UP_M) {
    return this.#world.levels.findSurface({ x, z }, from, this.#world.groundAt(x, z), stepUp);
  }

  /** Height of the topmost surface, for traffic and people on bridges. */
  topAt(x: number, z: number): number | null {
    return this.surfaceAt(x, z, SKY_M).height;
  }

  /** Is the way blocked on the own level? Null leaves the answer to the houses. */
  isSolid(x: number, z: number): boolean | null {
    const cell = this.#world.levels.cellAt(x, z);
    if (!cell) return this.isBelow ? true : null;
    const ground = this.#world.groundAt(x, z);
    const from = this.height ?? ground;
    const { height, floor } = this.surfaceAt(x, z, from);
    if (height === null || this.#isTooSteep(cell, floor, from, height)) return true;
    if (hitsObstacle(cell, [x, z], { ground, from, height, isOnGround: !floor })) return true;
    if (isTooLow(cell, [x, z], floor, height)) return true;
    return floor ? false : null;
  }

  #isTooSteep(cell: LevelCell, floor: Floor | null, from: number, height: number): boolean {
    const isDriving = this.#world.isDriving();
    const drop = from - height;
    if (floor) return Boolean(floor.under) && (isDriving || drop > STEP_DOWN_M.walking);
    const isAtEdge = this.floor !== null || (drop > 1.5 && cell.holes.length > 0);
    if (isAtEdge && drop > (isDriving ? STEP_DOWN_M.driving : STEP_DOWN_M.walking)) return true;
    return this.isBelow && height > from + STEP_UP_M;
  }

  isSameLevel(x: number, z: number): boolean {
    return !this.floor || Math.abs(this.#world.groundAt(x, z) - (this.height ?? 0)) < SAME_LEVEL_M;
  }
}

interface Step {
  ground: number;
  from: number;
  height: number;
  isOnGround: boolean;
}

/** Walls at the openings, furniture and piers. */
function hitsObstacle(cell: LevelCell, [x, z]: readonly [number, number], step: Step): boolean {
  const { ground, from, height } = step;
  const isAtGround = from > ground - 0.8 && from < ground + 2;
  return (
    (isAtGround && cell.walls.some((wall) => isInBox(wall, x, z))) ||
    cell.props.some((prop) => Math.abs(from - prop.y) < 1.2 && isInBox(prop, x, z)) ||
    (step.isOnGround && cell.posts.some((post) => height < post.top - 1 && isInBox(post, x, z)))
  );
}

/** Is a bridge above so low that nobody fits below it? */
const isTooLow = (
  cell: LevelCell,
  [x, z]: readonly [number, number],
  floor: Floor | null,
  height: number,
): boolean =>
  cell.strips.some((bridge) => {
    if (bridge === floor || bridge.under) return false;
    const above = heightOn(bridge, x, z);
    return above !== null && above > height + STEP_UP_M && above - (bridge.thick ?? 0) - height < HEADROOM_M;
  });

/** What the camera may pass through is different: it looks over railings, but not through walls below the ground. */
export class CameraLevel {
  readonly #player: PlayerLevel;
  readonly #world: LevelWorld;

  constructor(player: PlayerLevel, world: LevelWorld) {
    this.#player = player;
    this.#world = world;
  }

  /** True or false where the level decides, otherwise which houses are in the way. */
  isSolid(x: number, z: number): boolean | 'city' | 'districts' {
    const { floor, height } = this.#player;
    if (!floor) return 'city';
    const ground = this.#world.groundAt(x, z);
    const feet = height ?? 0;
    if (!floor.under) return feet - ground > 6 ? false : 'districts';
    const isInside = this.#surfacesBelow(x, z).some((surface) => Math.abs(surface - feet) < 2.8);
    if (isInside) return false;
    return feet < ground - 1.4 || 'city';
  }

  /** Moves the camera above the floor and below the ceiling. `feet` is the height of the player. */
  heightAt(x: number, z: number, wanted: number, feet: number): number {
    const cell = this.#world.levels.cellAt(x, z);
    const room = cell && this.#player.isBelow ? this.#nearestBelow(x, z, feet) : null;
    if (cell && room !== null) {
      const lowest = room + 0.6;
      if (this.#isOpenAbove(cell, x, z)) return Math.max(wanted, lowest);
      return Math.max(lowest, Math.min(wanted, room + 1.85));
    }
    if (!cell) return Math.max(wanted, this.#world.groundAt(x, z) + 0.6);
    const { height, floor } = this.#player.surfaceAt(x, z, feet + 1.5, 1.3);
    const lowest = (height ?? feet) + 0.6;
    const above = Math.max(wanted, lowest);
    if (floor?.under && !isInHole(cell, x, z)) return Math.min(above, (height ?? feet) + 2.3);
    return belowBridges(cell, [x, z], { height: above, lowest, feet, floor });
  }

  #isOpenAbove(cell: LevelCell, x: number, z: number): boolean {
    return isInHole(cell, x, z) && !this.#player.floor?.roofed;
  }

  #surfacesBelow(x: number, z: number): number[] {
    const floors = this.#world.levels.cellAt(x, z)?.strips ?? [];
    return floors.flatMap((floor) => (floor.under ? (heightOn(floor, x, z) ?? []) : []));
  }

  #nearestBelow(x: number, z: number, feet: number): number | null {
    let nearest: number | null = null;
    let distance = 9;
    for (const surface of this.#surfacesBelow(x, z))
      if (Math.abs(surface - feet) < distance) [nearest, distance] = [surface, Math.abs(surface - feet)];
    return nearest;
  }
}

/** Keeps the camera below the bridges over the head of the player. */
function belowBridges(
  cell: LevelCell,
  [x, z]: readonly [number, number],
  { height, lowest, feet, floor }: { height: number; lowest: number; feet: number; floor: Floor | null },
): number {
  let highest = height;
  for (const bridge of cell.strips) {
    if (bridge.under || bridge === floor) continue;
    const above = heightOn(bridge, x, z);
    if (above !== null && above > feet + HEADROOM_M)
      highest = Math.min(highest, Math.max(lowest, above - (bridge.thick ?? 0) - 0.2));
  }
  return highest;
}
