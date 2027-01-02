import type { Point } from '../../shared/geometry';

export interface Walker extends Point {
  /** Direction, 0 is north */
  a: number;
  /** Metres per second */
  v: number;
  pitch: number;
}

export interface WalkInput {
  /** -1, 0 or 1 */
  move: number;
  turn: number;
  look: number;
  isRunning: boolean;
  /** Joystick on the screen: to the right and down, between -1 and 1 */
  stick: readonly [x: number, y: number];
}

const SPEED = { walking: 3.6, running: 7 };
const TURN_SPEED = 1.78;
const STICK_TURN_SPEED = 1.1;
const PITCH = { lowest: -1, highest: 1.45 };
/** Nobody walks through other people */
const PERSON_M = 0.73;

/** Changes direction and speed. Returns how far the steps go to the side of the direction of view. */
export function steerWalker(walker: Walker, input: WalkInput, dt: number): number {
  const pace = input.isRunning ? SPEED.running : SPEED.walking;
  const push = Math.min(1, Math.hypot(...input.stick));
  let side = 0;
  if (push) {
    // Goes where the joystick points, the camera turns slowly after it
    side = Math.atan2(input.stick[0], -input.stick[1]);
    walker.a += Math.sin(side) * push * dt * STICK_TURN_SPEED;
    walker.v = push * pace;
  } else {
    walker.a += input.turn * dt * TURN_SPEED;
    walker.v = input.move * pace;
  }
  walker.pitch = Math.max(PITCH.lowest, Math.min(PITCH.highest, walker.pitch + dt * input.look));
  return side;
}

const isInTheWay = (person: Point, from: Point, to: Point): boolean => {
  const distance = Math.hypot(to.x - person.x, to.z - person.z);
  return distance < PERSON_M && distance < Math.hypot(from.x - person.x, from.z - person.z);
};

/** Goes on as far as possible. Along a wall the walker slides. */
export function walkOn(
  walker: Walker,
  side: number,
  dt: number,
  people: Iterable<Point>,
  isBlocked: (x: number, z: number) => boolean,
): void {
  const to = {
    x: walker.x + Math.sin(walker.a + side) * walker.v * dt,
    z: walker.z - Math.cos(walker.a + side) * walker.v * dt,
  };
  for (const person of people)
    if (isInTheWay(person, walker, to)) Object.assign(to, { x: walker.x, z: walker.z });
  if (!isBlocked(to.x, walker.z)) walker.x = to.x;
  if (!isBlocked(walker.x, to.z)) walker.z = to.z;
}
