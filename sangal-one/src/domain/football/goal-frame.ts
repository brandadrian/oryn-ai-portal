import { BALL_RADIUS, type Ball, type Place3 } from './ball';

/** Full-size goal. Its line lies on z = 0 around x = 0, the field is in front of it at z > 0. */
export const GOAL = { halfWidth: 3.66, height: 2.44, depth: 1.9, backHeight: 1.8, postRadius: 0.06 } as const;

const POST_BOUNCE = 0.6;
const NET_BOUNCE = 0.02;

/** Height of the sloping net roof at depth z. */
const roofAt = (z: number): number =>
  GOAL.height + ((GOAL.height - GOAL.backHeight) * Math.max(z, -GOAL.depth)) / GOAL.depth;

export const isInsideGoal = ({ x, y, z }: Place3): boolean =>
  z < 0 && z > -GOAL.depth && Math.abs(x) < GOAL.halfWidth && y < roofAt(z);

/** Turns the ball back if it moves towards a round pole. `across` and `along` point from the pole to the ball. */
function bounceOffPole(across: number, along: number, speed: readonly [number, number]) {
  const distance = Math.hypot(across, along);
  if (distance > GOAL.postRadius + BALL_RADIUS || distance === 0) return null;
  const normal = [across / distance, along / distance] as const;
  const towards = speed[0] * normal[0] + speed[1] * normal[1];
  if (towards >= 0) return null;
  const push = (1 + POST_BOUNCE) * towards;
  return [speed[0] - push * normal[0], speed[1] - push * normal[1]] as const;
}

function hitPost({ place, velocity }: Ball): boolean {
  if (place.y > GOAL.height) return false;
  const post = place.x < 0 ? -GOAL.halfWidth : GOAL.halfWidth;
  const turned = bounceOffPole(place.x - post, place.z, [velocity.x, velocity.z]);
  if (turned) [velocity.x, velocity.z] = turned;
  return turned !== null;
}

function hitBar({ place, velocity }: Ball): boolean {
  if (Math.abs(place.x) > GOAL.halfWidth) return false;
  const bar = GOAL.height + GOAL.postRadius;
  const turned = bounceOffPole(place.y - bar, place.z, [velocity.y, velocity.z]);
  if (turned) [velocity.y, velocity.z] = turned;
  return turned !== null;
}

function stopInNet(ball: Ball, before: Place3): void {
  ball.place = { ...before };
  const { x, y, z } = ball.velocity;
  ball.velocity = { x: -x * NET_BOUNCE, y: Math.min(y * NET_BOUNCE, 0), z: -z * NET_BOUNCE };
}

export type GoalContact = 'goal' | 'wood' | null;

/** Lets the ball bounce off posts and net and tells whether it went in. Call it after every step of the ball. */
export function touchGoal(ball: Ball, before: Place3): GoalContact {
  if (hitPost(ball) || hitBar(ball)) {
    ball.place = { ...before };
    return 'wood';
  }
  const wasInside = isInsideGoal(before);
  const isInside = isInsideGoal(ball.place);
  if (wasInside === isInside) return null;
  if (isInside && before.z >= 0) return 'goal';
  if (wasInside && ball.place.z >= 0) return null;
  stopInNet(ball, before);
  return null;
}

/** Round obstacles along posts and nets, so that nobody walks through the goal. */
export function goalObstacles(): { x: number; z: number; radius: number }[] {
  const obstacles: { x: number; z: number; radius: number }[] = [];
  const gaps = 12;
  for (let i = 0; i <= gaps; i++) {
    obstacles.push({ x: ((2 * i) / gaps - 1) * GOAL.halfWidth, z: -GOAL.depth, radius: 0.15 });
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      obstacles.push({ x: side * GOAL.halfWidth, z: (-i * GOAL.depth) / 3, radius: 0.12 });
    }
  }
  return obstacles;
}
