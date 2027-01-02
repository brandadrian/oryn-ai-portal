import type { Point } from '../../../shared/geometry';
import { createRandomFor, type Random } from '../../../shared/random';

const SEED = 134;

/** Own numbers of a wall, so that the houses keep the look their own numbers give them */
export const createWallRandom = ({ from, to }: { from: Point; to: Point }): Random =>
  createRandomFor(SEED + Math.round(from.x * 10) * 31 + Math.round(to.z * 10) * 7);
