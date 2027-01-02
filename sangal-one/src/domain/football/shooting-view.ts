import type { Point } from '../../shared/geometry';
import { BALL_RADIUS } from './ball';
import { GOAL } from './goal-frame';

/** A place in the plane of the goal, `x` along the line from its middle and `y` above the grass. */
export interface GoalPlace {
  x: number;
  y: number;
}

/** A point of the picture, -1 to 1 to the right and upwards. */
export interface PicturePoint {
  right: number;
  up: number;
}

/** A camera that looks straight at the goal line, in metres from the middle of the goal. */
export interface ShootingView extends Point {
  y: number;
  /** Downwards is negative, in radians */
  pitch: number;
  /** Tangent of half the picture angle, upwards and to the side */
  halfHeight: number;
  halfWidth: number;
}

const BEHIND_BALL_M = 4.5;
const CAMERA_HEIGHT_M = 1.7;
const PITCH = -0.07;
/** In this angle the ball in front of the camera is still in the picture. */
const SMALLEST_HALF_HEIGHT = 0.36;
const ROOM_BESIDE_GOAL_M = 0.9;
/** So near to the post a shot may still touch it. */
const EDGE_M = 0.1;

/** From behind the ball, so wide that the whole goal fits into the picture. `aspect` is its width by its height. */
export function shootingView(ball: Point, aspect: number): ShootingView {
  const z = ball.z + BEHIND_BALL_M;
  const halfWidth = Math.max(SMALLEST_HALF_HEIGHT * aspect, (GOAL.halfWidth + ROOM_BESIDE_GOAL_M) / z);
  return { x: ball.x, y: CAMERA_HEIGHT_M, z, pitch: PITCH, halfWidth, halfHeight: halfWidth / aspect };
}

/** The nearest place inside the frame. */
export const nearestInGoal = ({ x, y }: GoalPlace): GoalPlace => ({
  x: Math.max(EDGE_M - GOAL.halfWidth, Math.min(GOAL.halfWidth - EDGE_M, x)),
  y: Math.max(BALL_RADIUS, Math.min(GOAL.height - EDGE_M, y)),
});

/** The place in the goal that lies behind a point of the picture. */
export function placeInGoal(view: ShootingView, { right, up }: PicturePoint): GoalPlace {
  const rise = up * view.halfHeight;
  const forwards = Math.cos(view.pitch) - rise * Math.sin(view.pitch);
  const upwards = rise * Math.cos(view.pitch) + Math.sin(view.pitch);
  const reach = view.z / Math.max(0.01, forwards);
  return nearestInGoal({ x: view.x + right * view.halfWidth * reach, y: view.y + upwards * reach });
}
