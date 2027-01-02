import type { Bystander } from './bystander';
import type { PathWalker } from './walk-path';

/** Values of somebody who stands at (x, z) and has not reacted to anything yet. */
const standingStill = (x: number, z: number) => ({
  X: x,
  Z: z,
  U: x,
  V: z,
  L: 1,
  offset: 0,
  speed: 0,
  lag: 0,
  ox: 0,
  oz: 0,
  still: 0,
  scare: 0,
  hop: 0,
  vy: 0,
  face: 0,
  waits: false,
  turn: false,
  home: null as unknown,
});

/**
 * Stands for a figure in the list of passers-by: vehicles brake for it and the player does not walk
 * through it. X, Z is its place, ox, oz how far vehicles pushed it aside.
 */
export type StandIn = PathWalker & Required<Omit<Bystander, 'inside'>> & { home: unknown };

export function resetStandIn<Target extends object>(target: Target, x: number, z: number): Target & StandIn {
  return Object.assign(target, standingStill(x, z));
}
