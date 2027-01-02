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
}

export interface CrowdWorld {
  player: { x: number; z: number };
  random: Random;
  /** Time of the city in milliseconds */
  time: () => number;
  isSeen: (x: number, z: number, r?: number) => boolean;
  isInOldTown: (x: number, z: number) => boolean;
  gapAt: (x: number, z: number) => number;
  /** Loaded tiles within d metres */
  tilesNear: (d: number) => District[];
  linesOf: (tile: District) => RoadLine[];
  hasSidewalk: (kind: string) => boolean;
  isPath: (kind: string) => boolean;
  isCarRoad: (kind: string) => boolean;
  /** Most walkers outside at the same time */
  crowd: number;
}

/** Where the walker is now */
export function spotOf(world: Pick<CrowdWorld, 'time'>, p: Walk): [number, number] {
  const t = (((((world.time() - (p.lag ?? 0)) * 0.001 * p.speed) / p.L + p.offset * 2) % 2) + 2) % 2;
  const m = t > 1 ? 2 - t : t;
  return [p.X + (p.U - p.X) * m, p.Z + (p.V - p.Z) * m];
}

function pick<Item>(items: readonly Item[], random: Random): Item | undefined {
  return items[Math.floor(random() * items.length)];
}

/** A straight piece of pavement or footpath 20 to 90 m from the player, clear of roads and houses */
function findWalk(world: CrowdWorld): Walk | null {
  const tiles = world.tilesNear(80);
  if (!tiles.length) return null;
  const all = world.linesOf(pick(tiles, world.random) as District);
  if (!all.length) return null;
  const [a, b, c, d, w, kind, , bridge] = pick(all, world.random) as RoadLine;
  const isRoad = world.hasSidewalk(kind);
  const l = Math.hypot(c - a, d - b);
  if (bridge || (!isRoad && !world.isPath(kind)) || l < 11) return null;
  const o = isRoad ? (w + 0.9) * (world.random() < 0.5 ? -1 : 1) : world.random() - 0.5;
  const len = Math.min(l - 3, 14 + world.random() * 32);
  const s = 1.5 + world.random() * (l - 3 - len);
  const ux = (c - a) / l;
  const uz = (d - b) / l;
  const at = (q: number): [number, number] => [a + ux * q - uz * o, b + uz * q + ux * o];
  const [x, z] = at(s);
  const [u, v] = at(s + len);
  const distance = Math.hypot((x + u) / 2 - world.player.x, (z + v) / 2 - world.player.z);
  if (distance < 20 || distance > 90) return null;
  const roadsHere = all.filter(
    (e) => world.isCarRoad(e[5]) && lineGap(e[0], e[1], e[2], e[3], (x + u) / 2, (z + v) / 2) < len / 2 + 8,
  );
  for (let q = 0; q <= len; q += 0.8) {
    const [px, pz] = at(s + q);
    if (
      world.isInOldTown(px, pz) ||
      world.gapAt(px, pz) < 0.45 ||
      roadsHere.some((e) => lineGap(e[0], e[1], e[2], e[3], px, pz) < e[4] + 0.25)
    )
      return null;
  }
  return {
    X: x,
    Z: z,
    U: u,
    V: v,
    L: len,
    offset: world.random(),
    speed: 0.25 + world.random() * 0.06,
    lag: 0,
  };
}

/** Sends the walker on a walk outside; `open` right after a jump, when it may appear in sight */
export function stroll(p: Walker, open: boolean, world: CrowdWorld): boolean {
  const n = findWalk(world);
  if (!n) return false;
  const [u, v] = spotOf(world, n);
  const m = Math.hypot(u - world.player.x, v - world.player.z);
  n.speed = p.home?.speed || p.speed;
  if (open ? m < 14 : m < 57 && (m < 20 || world.isSeen(u, v, 1))) return false;
  p.home ??= { X: p.X, Z: p.Z, U: p.U, V: p.V, L: p.L, offset: p.offset, speed: p.speed };
  Object.assign(p, n, { ox: 0, oz: 0, still: 0, waits: false, turn: false });
  return true;
}

/** Back to the old town once neither the place outside nor the one at home is in sight */
function mayGoHome(p: Walker, home: Walk, arrived: number, world: CrowdWorld): boolean {
  const [u, v] = spotOf(world, p);
  const d = Math.hypot(u - world.player.x, v - world.player.z);
  const [h, k] = spotOf(world, { ...home, lag: 0 });
  const m = Math.hypot(h - world.player.x, k - world.player.z);
  return (
    arrived > 0 || ((d > 57 || !world.isSeen(u, v, 1)) && (m > 57 || (m > 12 && !world.isSeen(h, k, 1))))
  );
}

function sendOut(p: Walker, arrived: number, world: CrowdWorld): boolean {
  for (let k = arrived > 0 ? 12 : 3; k > 0; k--) if (stroll(p, arrived > 0, world)) return true;
  return false;
}

export class Crowd {
  private turnNext = 0;

  constructor(private readonly world: CrowdWorld) {}

  /** A few walkers per picture, all of them right after a jump */
  step(people: readonly Walker[], isOutside: boolean, arrived: number): void {
    const world = this.world;
    let away = people.filter((p) => p.home).length;
    for (let n = arrived > 0 ? people.length : 5; n > 0; n--) {
      const p = people[this.turnNext++ % people.length];
      if (!p) continue;
      const [u, v] = spotOf(world, p);
      const d = Math.hypot(u - world.player.x, v - world.player.z);
      if (p.home) {
        if (!isOutside) {
          if (mayGoHome(p, p.home, arrived, world))
            Object.assign(p, p.home, { home: null, ox: 0, oz: 0, lag: 0, waits: false, turn: false });
        } else if (d > 105) stroll(p, arrived > 0, world);
      } else if (isOutside && d > 110 && away < world.crowd && sendOut(p, arrived, world)) away++;
    }
  }
}
