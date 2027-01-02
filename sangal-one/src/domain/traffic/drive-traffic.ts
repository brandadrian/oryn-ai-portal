// One time step of a vehicle in traffic: speed, crossings, passing, honking, reversing and moving on
import { meetsVehicle } from './fleet';
import { lookAhead, type Obstacle } from './look-ahead';
import { enterTraffic, extendPath, mayCross, poseOnLine, sideways } from './path';
import { isCarSeen } from './sight';
import { rectDistance, rectsMeet } from './vehicle';
import { AHEAD, type Ai, type TrafficVehicle, type TrafficWorld } from './traffic-world';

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
const limitTo = (step: Step, d: number, b = step.brake * 0.6) => {
  step.want = Math.min(step.want, Math.sqrt(2 * b * Math.max(0, d)));
};

/** Speed on this segment and before the next ones, and right of way at crossings. Returns the path length left. */
function planSpeed(step: Step): number {
  const { ve, ai, world } = step;
  const t = ve.type;
  let start = -ai.s;
  ai.path.forEach((s, i) => {
    const d = start - t.hl;
    if (start + s.len > -t.hl) {
      if (d <= 0) step.want = Math.min(step.want, s.lim * ai.cruise);
      else step.want = Math.min(step.want, Math.sqrt(s.lim * s.lim + 2 * step.brake * 0.5 * d));
    }
    if (!s.lane && i && start + s.len > 0 && !ai.hold.includes(s) && d < step.reach + 4) {
      if (d <= (ve.v * ve.v) / 2 / step.brake + 5 && mayCross(ve, s, world.fleet)) {
        ai.hold.push(s);
        s.spot?.busy.push(ve);
      } else limitTo(step, d - 0.4);
    }
    start += s.len;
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

function findBlocking(step: Step): Blocking {
  const { ve, ai, world } = step;
  let { free, hit: foe } = lookAhead(ve, step.reach, world);
  // When the back nearly touched the player while turning, the player counts as obstacle
  if (ai.rub > 0) {
    ai.rub -= step.dt;
    if (free > 3) {
      free = Math.min(free, 3);
      foe = 'player';
    }
  }
  const other = typeof foe === 'object' && foe && 'type' in foe ? foe : null;
  const isPerson = foe === 'player' || !!(foe && typeof foe === 'object' && 'limbs' in foe && foe.limbs);
  const blockedBy = isPerson || !!(other && !other.ai && Math.abs(other.v) < 0.2);
  return {
    free,
    foe,
    isPerson,
    blockedBy,
    w: isPerson ? 0.5 : blockedBy && other ? other.type.hw : 0,
    l: isPerson ? 1 : blockedBy && other ? other.type.len : 0,
  };
}

/** Is somebody coming the other way or already passing? Then wait */
function isMeeting(ve: TrafficVehicle, fleet: readonly TrafficVehicle[]): boolean {
  const s = Math.sin(ve.a);
  const c = Math.cos(ve.a);
  return fleet.some((o) => {
    if (o === ve || !o.ai || Math.hypot(o.x - ve.x, o.z - ve.z) > 38) return false;
    const f = (o.x - ve.x) * s - (o.z - ve.z) * c;
    return f > 0 && s * Math.sin(o.a) + c * Math.cos(o.a) < -0.3 && (o.v > 0.4 || o.ai.to !== 0);
  });
}

function startPassing(step: Step, goal: number): void {
  const { ai, ve } = step;
  ai.from = sideways(ai.s, ai.from, ai.to, ai.at);
  ai.to = goal;
  ai.at = ai.s + ve.type.hl - 0.3;
  ai.wait = 0;
}

/** A standing obstacle: pass it on the left if there is room */
function tryPassing(step: Step, b: Blocking): void {
  const { ve, ai, world } = step;
  const t = ve.type;
  ai.wait += step.dt;
  if (ai.wait <= (b.isPerson ? 3.5 : 1.5)) return;
  ai.wait = 0;
  const q = sideways(ai.s, ai.from, ai.to, ai.at);
  const e = b.w + t.hw;
  const player = world.player;
  const isLeft =
    b.foe === 'player' && (player.x - ve.x) * Math.cos(ve.a) + (player.z - ve.z) * Math.sin(ve.a) < -0.3;
  if (isMeeting(ve, world.fleet)) return;
  const goals = isLeft
    ? [q - e - 0.4, q - e * 0.6, q + e + 0.8, q + e + 2]
    : [q + e + 0.8, q + e + 1.5, q - e - 0.7, q + e + 2.4];
  for (const g of goals) {
    const far = Math.min(AHEAD - t.hl, b.free + b.l + 9);
    if (Math.abs(g) < 6.5 && lookAhead(ve, far, world, g).free > Math.min(far - 0.1, b.free + b.l + 4)) {
      startPassing(step, g);
      return;
    }
  }
}

function pass(step: Step, b: Blocking): void {
  const { ve, ai, world } = step;
  const t = ve.type;
  if (b.blockedBy && b.free < 7 && ve.v < 1) tryPassing(step, b);
  else if (ai.to && ai.s + t.hl > ai.at + Math.abs(ai.to - ai.from) / 0.6) {
    // Back to the lane when there is room
    ai.wait += step.dt;
    if (ai.wait > 0.5) {
      ai.wait = 0.2;
      const far = Math.min(AHEAD - t.hl, t.len + 10);
      if (lookAhead(ve, far, world, 0).free >= far - 0.1) startPassing(step, 0);
    }
  } else ai.wait = 0;
}

/** Honks when somebody stands in the way for long; returns true if the vehicle was put elsewhere */
function honkOrGiveUp(step: Step, b: Blocking): boolean {
  const { ve, ai, world, dt } = step;
  if (ve.v < 0.3) {
    ai.stuck += dt;
    ai.honk -= dt;
    const isSomebody =
      b.foe === 'player' || (b.foe === world.player.ride && !!world.player.ride) || b.isPerson;
    if (ai.stuck > 3 && ai.honk < 0 && b.free < 4 && isSomebody) {
      ai.honk = 5 + world.random() * 6;
      world.honk(ve);
    }
  } else ai.stuck = Math.max(0, ai.stuck - dt * 3);
  const hidden = () =>
    !isCarSeen(world.isSeen, ve.x, ve.z, ve.a, ve.type.hl) ||
    (ai.stuck > 24 && Math.hypot(ve.x - world.player.x, ve.z - world.player.z) > 40);
  return ai.stuck > 12 && hidden() && enterTraffic(ve, false, world);
}

/** Drove too close: reverse a little and try again */
function reverse(step: Step): void {
  const { ve, ai, world } = step;
  const t = ve.type;
  const s = ai.s - step.dt * 1.1;
  ai.back -= step.dt * 1.1;
  ai.wait = 0;
  if (s < t.hl + 0.3) {
    ai.back = 0;
    return;
  }
  const pose = poseOnLine(ai, s + t.wb / 2, s - t.wb / 2);
  const player = world.player;
  if (
    meetsVehicle(world.fleet, ve, pose, 0.2) ||
    world.gapAt(pose.x, pose.z) < t.hw ||
    (!player.drive &&
      rectDistance({ ...pose, type: t }, player.x, player.z) <
        Math.min(0.4, rectDistance(ve, player.x, player.z))) ||
    !world.clearPeople(ve, pose.x, pose.z, pose.a)
  )
    ai.back = 0;
  else {
    Object.assign(ve, pose);
    ai.s = s;
  }
}

function shouldReverse(step: Step, b: Blocking): boolean {
  const { ve, ai } = step;
  const foe = typeof b.foe === 'object' && b.foe && 'ai' in b.foe ? b.foe : null;
  const isFaced = !!foe?.ai && foe.ai.stuck > 5 && !ai.to && Math.cos(foe.a - ve.a) < -0.3;
  return (
    (b.blockedBy || isFaced || (b.free > 2 && step.want > 1)) &&
    !ve.v &&
    ai.stuck > 6 &&
    ai.back <= 0 &&
    ai.stuck % 5 < step.dt
  );
}

/** Never into another vehicle, a person or the player */
function moveOn(step: Step): void {
  const { ve, ai, world } = step;
  const t = ve.type;
  const s = ai.s + ve.v * step.dt;
  const pose = poseOnLine(ai, s + t.wb / 2, Math.max(0, s - t.wb / 2));
  if ((ai.from || ai.to) && world.gapAt(pose.x, pose.z) < t.hw) {
    ve.v = 0;
    return;
  }
  const player = world.player;
  if (!player.drive) {
    const me = (ve.probe ??= { type: t } as TrafficVehicle);
    Object.assign(me, pose);
    if (rectDistance(me, player.x, player.z) < Math.min(0.25, rectDistance(ve, player.x, player.z))) {
      ve.v = 0;
      ai.rub = 5;
      return;
    }
  }
  const o = meetsVehicle(world.fleet, ve, pose, 0.06);
  if (
    (o && !rectsMeet({ x: ve.x, z: ve.z, a: ve.a, hl: t.hl, hw: t.hw }, o, 0.05)) ||
    !world.clearPeople(ve, pose.x, pose.z, pose.a)
  ) {
    ve.v = 0;
    return;
  }
  Object.assign(ve, pose);
  ai.s = s;
  dropPassed(ve, ai);
  extendPath(ve, world);
}

/** Drops segments behind the back and frees the crossings there */
function dropPassed(ve: TrafficVehicle, ai: Ai): void {
  while (ai.path.length > 1 && ai.s - ve.type.rear - 0.5 > (ai.path[0]?.len ?? 0)) {
    const p = ai.path.shift();
    if (!p) return;
    ai.s -= p.len;
    ai.at -= p.len;
    const k = ai.hold.indexOf(p);
    if (k >= 0) {
      ai.hold.splice(k, 1);
      p.spot?.busy.splice(p.spot.busy.indexOf(ve), 1);
    }
  }
}

export function driveTraffic(ve: TrafficVehicle, dt: number, world: TrafficWorld): void {
  const ai = ve.ai;
  if (!ai) return;
  const t = ve.type;
  const brake = t.key === 'bus' ? 4 : 5.5;
  const step: Step = {
    ve,
    ai,
    world,
    dt,
    brake,
    reach: Math.min(AHEAD - t.hl, ((ve.v * ve.v) / 2 / brake) * 1.5 + 6),
    want: 9 * ai.cruise,
  };
  const start = planSpeed(step);
  if (t.bit === 4)
    world.busStops(
      ve,
      (d, b) => {
        limitTo(step, d, b);
      },
      dt,
    );
  if (ai.path.at(-1)?.exit && start < t.hl + 1.5) {
    if (!enterTraffic(ve, false, world)) limitTo(step, start - t.hl);
    if (ve.ai !== ai) return;
  }
  const b = findBlocking(step);
  if (b.free < step.reach) limitTo(step, b.free - (b.blockedBy && !ai.to ? 3.4 : 1.3));
  pass(step, b);
  ve.v += Math.max(
    -dt * (b.free < 2 ? 14 : brake * 1.4),
    Math.min(dt * Math.min(3, t.acc * 0.45), step.want - ve.v),
  );
  if (ve.v < 0.02) ve.v = 0;
  if (honkOrGiveUp(step, b)) return;
  if (shouldReverse(step, b)) ai.back = 3;
  if (ai.back > 0) {
    reverse(step);
    return;
  }
  if (ve.v) moveOn(step);
}
