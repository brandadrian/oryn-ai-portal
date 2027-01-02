// One time step of a vehicle in traffic: speed, crossings, passing, honking, reversing and moving on
import { meetsVehicle } from './fleet';
import { lookAhead, type Obstacle } from './look-ahead';
import { enterTraffic, extendPath, mayCross, poseOnLine, sideways } from './path';
import { isCarSeen } from './sight';
import { rectDistance, rectsMeet } from './vehicle';
import { AHEAD, type Ai, type TrafficVehicle, type TrafficWorld } from './traffic-world';

/** Seconds of waiting before the first horn, shortest pause until the next, and how much longer it may be */
const PLAYER_HONK = [2, 4, 2] as const;
const PASSER_HONK = [3, 5, 6] as const;

interface Step {
  ve: TrafficVehicle;
  ai: Ai;
  world: TrafficWorld;
  dt: number;
  brake: number;
  reach: number;
  want: number;
}

/** Lowers the wanted speed so that the vehicle can stop within d metres */
const limitTo = (step: Step, dist: number, brake = step.brake * 0.6) => {
  step.want = Math.min(step.want, Math.sqrt(2 * brake * Math.max(0, dist)));
};

/** Speed on this segment and before the next ones, and right of way at crossings. Returns the path length left. */
function planSpeed(step: Step): number {
  const { ve, ai, world } = step;
  const type = ve.type;
  let start = -ai.s;
  ai.path.forEach((seg, i) => {
    const dist = start - type.hl;
    if (start + seg.len > -type.hl) {
      if (dist <= 0) step.want = Math.min(step.want, seg.lim * ai.cruise);
      else step.want = Math.min(step.want, Math.sqrt(seg.lim * seg.lim + 2 * step.brake * 0.5 * dist));
    }
    if (!seg.lane && i && start + seg.len > 0 && !ai.hold.includes(seg) && dist < step.reach + 4) {
      if (dist <= (ve.v * ve.v) / 2 / step.brake + 5 && mayCross(ve, seg, world.fleet)) {
        ai.hold.push(seg);
        seg.spot?.busy.push(ve);
      } else limitTo(step, dist - 0.4);
    }
    start += seg.len;
  });
  return start;
}

interface Blocking {
  free: number;
  foe: Obstacle;
  isPerson: boolean;
  blockedBy: boolean;
  /** Half width and length of the obstacle */
  w: number;
  l: number;
}

const vehicleIn = (foe: Obstacle): TrafficVehicle | null =>
  typeof foe === 'object' && foe && 'type' in foe ? foe : null;

const isPersonIn = (foe: Obstacle): boolean =>
  foe === 'player' || !!(foe && typeof foe === 'object' && 'limbs' in foe && foe.limbs);

/** When the back nearly touched the player while turning, the player counts as obstacle */
function withRubbing(step: Step, ahead: { free: number; hit: Obstacle }): { free: number; hit: Obstacle } {
  const { ai } = step;
  if (ai.rub <= 0) return ahead;
  ai.rub -= step.dt;
  return ahead.free > 3 ? { free: 3, hit: 'player' } : ahead;
}

function findBlocking(step: Step): Blocking {
  const { free, hit: foe } = withRubbing(step, lookAhead(step.ve, step.reach, step.world));
  const other = vehicleIn(foe);
  const isPerson = isPersonIn(foe);
  const standing = !isPerson && other && !other.ai && Math.abs(other.v) < 0.2 ? other : null;
  const size = isPerson ? { w: 0.5, l: 1 } : { w: standing?.type.hw ?? 0, l: standing?.type.len ?? 0 };
  return { free, foe, isPerson, blockedBy: isPerson || !!standing, ...size };
}

/** Is somebody coming the other way or already passing? Then wait */
function isMeeting(ve: TrafficVehicle, fleet: readonly TrafficVehicle[]): boolean {
  const side = Math.sin(ve.a);
  const cell = Math.cos(ve.a);
  return fleet.some((car) => {
    if (car === ve || !car.ai || Math.hypot(car.x - ve.x, car.z - ve.z) > 38) return false;
    const share = (car.x - ve.x) * side - (car.z - ve.z) * cell;
    return (
      share > 0 && side * Math.sin(car.a) + cell * Math.cos(car.a) < -0.3 && (car.v > 0.4 || car.ai.to !== 0)
    );
  });
}

function startPassing(step: Step, goal: number): void {
  const { ai, ve } = step;
  ai.from = sideways(ai.s, ai.from, ai.to, ai.at);
  ai.to = goal;
  ai.at = ai.s + ve.type.hl - 0.3;
  ai.wait = 0;
}

/** The player on foot, or the vehicle they sit or sat in */
const isPlayerIn = (step: Step, foe: Obstacle): boolean =>
  foe === 'player' || (!!step.world.player.ride && foe === step.world.player.ride);

/** A standing obstacle: pass it on the left if there is room */
function tryPassing(step: Step, other: Blocking): void {
  const { ve, ai, world } = step;
  const type = ve.type;
  ai.wait += step.dt;
  // Whoever may move out of the way gets time, and a horn, before the vehicle drives around
  if (ai.wait <= (other.isPerson || isPlayerIn(step, other.foe) ? 3.5 : 1.5)) return;
  ai.wait = 0;
  const next = sideways(ai.s, ai.from, ai.to, ai.at);
  const entry = other.w + type.hw;
  const player = world.player;
  const isLeft =
    other.foe === 'player' && (player.x - ve.x) * Math.cos(ve.a) + (player.z - ve.z) * Math.sin(ve.a) < -0.3;
  if (isMeeting(ve, world.fleet)) return;
  const goals = isLeft
    ? [next - entry - 0.4, next - entry * 0.6, next + entry + 0.8, next + entry + 2]
    : [next + entry + 0.8, next + entry + 1.5, next - entry - 0.7, next + entry + 2.4];
  for (const group of goals) {
    const far = Math.min(AHEAD - type.hl, other.free + other.l + 9);
    if (
      Math.abs(group) < 6.5 &&
      lookAhead(ve, far, world, group).free > Math.min(far - 0.1, other.free + other.l + 4)
    ) {
      startPassing(step, group);
      return;
    }
  }
}

function pass(step: Step, other: Blocking): void {
  const { ve, ai, world } = step;
  const type = ve.type;
  if (other.blockedBy && other.free < 7 && ve.v < 1) tryPassing(step, other);
  else if (ai.to && ai.s + type.hl > ai.at + Math.abs(ai.to - ai.from) / 0.6) {
    // Back to the lane when there is room
    ai.wait += step.dt;
    if (ai.wait > 0.5) {
      ai.wait = 0.2;
      const far = Math.min(AHEAD - type.hl, type.len + 10);
      if (lookAhead(ve, far, world, 0).free >= far - 0.1) startPassing(step, 0);
    }
  } else ai.wait = 0;
}

/** A standing vehicle honks at whoever is in its way: at the player sooner and more often */
function honkAt(step: Step, other: Blocking): void {
  const { ve, ai, world, dt } = step;
  ai.stuck += dt;
  ai.honk -= dt;
  const isPlayer = isPlayerIn(step, other.foe);
  if (!isPlayer && !other.isPerson) return;
  const [after, pause, spread] = isPlayer ? PLAYER_HONK : PASSER_HONK;
  if (ai.stuck > after && ai.honk < 0 && other.free < 4) {
    // A cyclist rings only once until it is on its way again
    ai.honk = ve.type.pedals ? Infinity : pause + world.random() * spread;
    world.honk(ve);
  }
}

/** On its way again: the patience comes back, and a cyclist may ring anew */
function unstick({ ve, ai, dt }: Step): void {
  ai.stuck = Math.max(0, ai.stuck - dt * 3);
  if (ve.v > 1 && ai.honk === Infinity) ai.honk = 0;
}

/** Honks when somebody stands in the way for long; returns true if the vehicle was put elsewhere */
function honkOrGiveUp(step: Step, other: Blocking): boolean {
  const { ve, ai, world } = step;
  if (ve.v < 0.3) honkAt(step, other);
  else unstick(step);
  const hidden = () =>
    !isCarSeen(world.isSeen, ve.x, ve.z, ve.a, ve.type.hl) ||
    (ai.stuck > 24 && Math.hypot(ve.x - world.player.x, ve.z - world.player.z) > 40);
  return ai.stuck > 12 && hidden() && enterTraffic(ve, false, world);
}

/** Drove too close: reverse a little and try again */
function reverse(step: Step): void {
  const { ve, ai, world } = step;
  const type = ve.type;
  const side = ai.s - step.dt * 1.1;
  ai.back -= step.dt * 1.1;
  ai.wait = 0;
  if (side < type.hl + 0.3) {
    ai.back = 0;
    return;
  }
  const pose = poseOnLine(ai, side + type.wb / 2, side - type.wb / 2);
  const player = world.player;
  if (
    meetsVehicle(world.fleet, ve, pose, 0.2) ||
    world.gapAt(pose.x, pose.z) < type.hw ||
    (!player.drive &&
      rectDistance({ ...pose, type }, player.x, player.z) <
        Math.min(0.4, rectDistance(ve, player.x, player.z))) ||
    !world.clearPeople(ve, pose.x, pose.z, pose.a)
  )
    ai.back = 0;
  else {
    Object.assign(ve, pose);
    ai.s = side;
  }
}

/** A stuck vehicle stands nose to nose with this one */
function isFaced(step: Step, other: Blocking): boolean {
  const foe = typeof other.foe === 'object' && other.foe && 'ai' in other.foe ? other.foe : null;
  return !!foe?.ai && foe.ai.stuck > 5 && !step.ai.to && Math.cos(foe.a - step.ve.a) < -0.3;
}

function shouldReverse(step: Step, other: Blocking): boolean {
  const { ve, ai } = step;
  return (
    (other.blockedBy || isFaced(step, other) || (other.free > 2 && step.want > 1)) &&
    !ve.v &&
    ai.stuck > 6 &&
    ai.back <= 0 &&
    ai.stuck % 5 < step.dt
  );
}

/** Never into another vehicle, a person or the player */
function moveOn(step: Step): void {
  const { ve, ai, world } = step;
  const type = ve.type;
  const side = ai.s + ve.v * step.dt;
  const pose = poseOnLine(ai, side + type.wb / 2, Math.max(0, side - type.wb / 2));
  if ((ai.from || ai.to) && world.gapAt(pose.x, pose.z) < type.hw) {
    ve.v = 0;
    return;
  }
  const player = world.player;
  if (!player.drive) {
    const me = (ve.probe ??= { type } as TrafficVehicle);
    Object.assign(me, pose);
    if (rectDistance(me, player.x, player.z) < Math.min(0.25, rectDistance(ve, player.x, player.z))) {
      ve.v = 0;
      ai.rub = 5;
      return;
    }
  }
  const car = meetsVehicle(world.fleet, ve, pose, 0.06);
  if (
    (car && !rectsMeet({ x: ve.x, z: ve.z, a: ve.a, hl: type.hl, hw: type.hw }, car, 0.05)) ||
    !world.clearPeople(ve, pose.x, pose.z, pose.a)
  ) {
    ve.v = 0;
    return;
  }
  Object.assign(ve, pose);
  ai.s = side;
  dropPassed(ve, ai);
  extendPath(ve, world);
}

/** Drops segments behind the back and frees the crossings there */
function dropPassed(ve: TrafficVehicle, ai: Ai): void {
  while (ai.path.length > 1 && ai.s - ve.type.rear - 0.5 > (ai.path[0]?.len ?? 0)) {
    const seg = ai.path.shift();
    if (!seg) return;
    ai.s -= seg.len;
    ai.at -= seg.len;
    const step = ai.hold.indexOf(seg);
    if (step >= 0) {
      ai.hold.splice(step, 1);
      seg.spot?.busy.splice(seg.spot.busy.indexOf(ve), 1);
    }
  }
}

function createStep(ve: TrafficVehicle, ai: Ai, dt: number, world: TrafficWorld): Step {
  const type = ve.type;
  const brake = type.key === 'bus' ? 4 : 5.5;
  return {
    ve,
    ai,
    world,
    dt,
    brake,
    reach: Math.min(AHEAD - type.hl, ((ve.v * ve.v) / 2 / brake) * 1.5 + 6),
    want: (type.cruise ?? 9) * ai.cruise,
  };
}

/** At the end of the path the vehicle leaves traffic; returns true if it did */
function leavesAtEnd(step: Step, left: number): boolean {
  const { ve, ai, world } = step;
  if (!ai.path.at(-1)?.exit || left >= ve.type.hl + 1.5) return false;
  if (!enterTraffic(ve, false, world)) limitTo(step, left - ve.type.hl);
  return ve.ai !== ai;
}

function accelerate(step: Step, blocking: Blocking): void {
  const { ve, dt, brake } = step;
  ve.v += Math.max(
    -dt * (blocking.free < 2 ? 14 : brake * 1.4),
    Math.min(dt * Math.min(3, ve.type.acc * 0.45), step.want - ve.v),
  );
  if (ve.v < 0.02) ve.v = 0;
}

export function driveTraffic(ve: TrafficVehicle, dt: number, world: TrafficWorld): void {
  const ai = ve.ai;
  if (!ai) return;
  const step = createStep(ve, ai, dt, world);
  const left = planSpeed(step);
  if (ve.type.bit === 4)
    world.busStops(
      ve,
      (dist, brake) => {
        limitTo(step, dist, brake);
      },
      dt,
    );
  if (leavesAtEnd(step, left)) return;
  const blocking = findBlocking(step);
  if (blocking.free < step.reach) limitTo(step, blocking.free - (blocking.blockedBy && !ai.to ? 3.4 : 1.3));
  pass(step, blocking);
  accelerate(step, blocking);
  if (honkOrGiveUp(step, blocking)) return;
  if (shouldReverse(step, blocking)) ai.back = 3;
  if (ai.back > 0) {
    reverse(step);
    return;
  }
  if (ve.v) moveOn(step);
}
