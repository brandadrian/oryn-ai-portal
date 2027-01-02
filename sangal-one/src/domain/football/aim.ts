import type { Point } from '../../shared/geometry';
import type { Place3 } from './ball';
import { GOAL } from './goal-frame';

export interface FootballPlayer extends Point {
  /** Where the player looks: 0 away from the goal, half a turn straight at it. */
  direction: number;
  /** Walking speed in metres per second. */
  pace: number;
}

const WIDEST_AIM = GOAL.halfWidth + 1.4;
const STANDING_SHOT = 14;
const SPEED_PER_PACE = 0.9;
const FASTEST_PACE = 7;

/** Aims where the player looks. Who looks elsewhere still shoots at the goal, somewhere. */
export function aimShot(player: FootballPlayer, from: Point, random: () => number): Place3 {
  const forwards = -Math.cos(player.direction);
  const across = from.x + (Math.sin(player.direction) * from.z) / Math.max(0.01, forwards);
  const spread = (random() - 0.5) * 1.2;
  const isLookingAtGoal = forwards > 0.2 && Math.abs(across) < WIDEST_AIM + 1;
  const x = isLookingAtGoal ? across + spread : (random() - 0.5) * 2 * (GOAL.halfWidth - 0.4);
  return { x: Math.max(-WIDEST_AIM, Math.min(WIDEST_AIM, x)), y: 0.15 + random() * 1.95, z: 0 };
}

export const shotSpeed = (pace: number): number =>
  STANDING_SHOT + Math.min(FASTEST_PACE, Math.abs(pace)) * SPEED_PER_PACE;
