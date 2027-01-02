import type { Point } from '../../shared/geometry';
import type { Place3 } from './ball';
import { GOAL } from './goal-frame';

export interface FootballPlayer extends Point {
  /** Where the player looks: 0 away from the goal, half a turn straight at it. */
  direction: number;
  /** Walking speed in metres per second. */
  pace: number;
}

/** The ball still touches the post there. */
const WIDEST_AIM = GOAL.halfWidth + 0.04;
/** Who looks this far beside the goal still means the goal. */
const GENEROUS_M = 1.2;
const SPREAD_M = 3.4;
const FREE_SHOT_M = 14;
const STANDING_SHOT = 14;
const SPEED_PER_PACE = 0.9;
const FASTEST_PACE = 7;

/** The shot goes where the player looks. Who looks at the goal hits the goal, the post or the goalkeeper. */
export function aimShot(player: FootballPlayer, from: Point, random: () => number): Place3 {
  const forwards = -Math.cos(player.direction);
  const sideways = Math.sin(player.direction);
  const across = player.x + (sideways * player.z) / Math.max(0.01, forwards);
  const isLookingAtGoal = forwards > 0.2 && Math.abs(across) < GOAL.halfWidth + GENEROUS_M;
  if (!isLookingAtGoal) {
    return { x: from.x + sideways * FREE_SHOT_M, y: 0.2 + random(), z: from.z - forwards * FREE_SHOT_M };
  }
  const x = across + (random() - 0.5) * SPREAD_M;
  return { x: Math.max(-WIDEST_AIM, Math.min(WIDEST_AIM, x)), y: 0.15 + random() * 1.95, z: 0 };
}

export const shotSpeed = (pace: number): number =>
  STANDING_SHOT + Math.min(FASTEST_PACE, Math.abs(pace)) * SPEED_PER_PACE;
