// The player at the wheel: speed along and across the vehicle, steering turns the nose faster than the swing
import type { VehicleType } from './vehicle';

export interface DriverState {
  x: number;
  z: number;
  a: number;
  /** Speed forwards and sideways in metres per second */
  v: number;
  slide: number;
  /** Steering from -1 to 1, follows the wanted steering at the speed of the vehicle type */
  steerNow: number;
}

export interface Controls {
  /** 1 forwards, -1 backwards */
  move: number;
  turn: number;
  isBraking: boolean;
}

export interface DrivingWorld {
  /** Does the vehicle fit there, without touching houses, trees or other vehicles? */
  isFree: (x: number, z: number, angle: number) => boolean;
  /** Pushes people aside, false if somebody is in the way */
  clearPeople: (x: number, z: number, angle: number) => boolean;
  bump: (speed: number) => void;
}

type Handling = Pick<
  VehicleType,
  'quick' | 'acc' | 'brake' | 'top' | 'turn' | 'bite' | 'grip' | 'maxReverse'
>;

/** Changes speed, slide and steering for one time step and returns the turn of the nose. */
export function steer(
  state: DriverState,
  type: Handling,
  dt: number,
  { move, turn, isBraking }: Controls,
): number {
  state.steerNow += Math.max(-dt * type.quick, Math.min(dt * type.quick, turn - state.steerNow));
  state.v += move * dt * type.acc * (move < 0 && state.v < 0.5 ? 0.55 : 1);
  state.v *= Math.exp(-dt * (isBraking ? type.brake : move ? type.acc / type.top : 1.7));
  if (!move && Math.abs(state.v) < 0.05) state.v = 0;
  if (type.maxReverse) state.v = Math.max(state.v, -type.maxReverse);
  const dist =
    state.steerNow * dt * type.turn * Math.min(1, Math.abs(state.v) * type.bite) * Math.sign(state.v);
  const forwards = state.v * Math.cos(dist) + state.slide * Math.sin(dist);
  state.slide =
    (state.slide * Math.cos(dist) - state.v * Math.sin(dist)) *
    Math.exp(-dt * type.grip * (isBraking ? 0.55 : 1));
  state.v = forwards;
  return dist;
}

interface Pose {
  x: number;
  z: number;
  a: number;
}

/** At a wall while steering, move a little to the side; otherwise slide along the wall. */
function findFreePose(
  state: DriverState,
  wanted: Pose,
  dist: number,
  dt: number,
  world: DrivingWorld,
): Pose | null {
  const sin = Math.sin(wanted.a);
  const cos = Math.cos(wanted.a);
  for (const next of [0.08, -0.08, 0.2, -0.2])
    if (dist && world.isFree(wanted.x + cos * next, wanted.z + sin * next, wanted.a))
      return { ...wanted, x: wanted.x + cos * next, z: wanted.z + sin * next };
  const tries: [number, number, number][] = [
    [wanted.x, wanted.z, state.a],
    [wanted.x, state.z, wanted.a],
    [state.x, wanted.z, wanted.a],
    [wanted.x, state.z, state.a],
    [state.x, wanted.z, state.a],
  ];
  for (const [x, z, angle] of tries)
    if (world.isFree(x, z, angle)) {
      state.v *= Math.exp(-dt * 2.5);
      if (Math.hypot(x - state.x, z - state.z) < Math.abs(state.v) * dt * 0.25) state.v *= Math.exp(-dt * 9);
      return { x, z, a: angle };
    }
  return null;
}

/** One time step at the wheel. Moves the state unless walls, vehicles or people stop it. */
export function drive(
  state: DriverState,
  type: Handling,
  dt: number,
  controls: Controls,
  world: DrivingWorld,
): void {
  const dist = steer(state, type, dt, controls);
  if (!dt) return;
  const angle = state.a + dist;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const wanted = {
    x: state.x + (sin * state.v + cos * state.slide) * dt,
    z: state.z + (sin * state.slide - cos * state.v) * dt,
    a: angle,
  };
  let pose: Pose | null = world.isFree(wanted.x, wanted.z, angle)
    ? wanted
    : findFreePose(state, wanted, dist, dt, world);
  if (!pose) {
    if (Math.abs(state.v) > 2) world.bump(Math.abs(state.v));
    state.v *= -0.12;
    state.slide = 0;
  }
  if (pose && !world.clearPeople(pose.x, pose.z, pose.a)) {
    pose = null;
    state.v = state.slide = 0;
  }
  if (pose) {
    state.x = pose.x;
    state.z = pose.z;
    state.a = pose.a;
  }
}
