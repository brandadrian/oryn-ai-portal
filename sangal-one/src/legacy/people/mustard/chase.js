// SANGAL ONE · Rules of the chase: notice, run after the player, give up, walk home. Knows nothing about drawing

export const CHASE = {
  noticeSeconds: 1.2,
  maxSeconds: 40,
  restSeconds: 4,
  walkHomeSeconds: 60,
  acceleration: 3,
  runSpeed: 4.6,
  catchUpSpeed: 5.4,
  catchUpDistance: 12,
  walkSpeed: 1.3,
  stopDistance: 1.3,
  giveUpDistance: 45,
  giveUpVehicleDistance: 14,
  homeDistance: 0.6,
  trailStep: 0.8,
  trailLength: 120,
  detours: [0, 0.6, -0.6, 1.2, -1.2],
  turnRate: 8,
};
export const distanceBetween = (from, to) => Math.hypot(to.x - from.x, to.z - from.z);
export function turnTowards(walker, target, dt) {
  const wanted = Math.atan2(target.x - walker.x, walker.z - target.z);
  const difference = Math.atan2(Math.sin(wanted - walker.angle), Math.cos(wanted - walker.angle));
  walker.angle += difference * Math.min(1, dt * CHASE.turnRate);
}
// Goes straight to the target or, if something is in the way, a little to the side
export function stepTowards(walker, target, length, isFree) {
  const distance = distanceBetween(walker, target);
  const step = Math.min(length, distance);
  if (step <= 0) return;
  const heading = Math.atan2(target.x - walker.x, walker.z - target.z);
  for (const detour of CHASE.detours) {
    const x = walker.x + Math.sin(heading + detour) * step;
    const z = walker.z - Math.cos(heading + detour) * step;
    if (isFree(x, z)) {
      walker.x = x;
      walker.z = z;
      return;
    }
  }
}
// The player leaves a trail, so the chaser finds the way around corners
export function nextTarget(chaser, player, isOpen) {
  const trail = chaser.trail;
  const last = trail[trail.length - 1];
  if (!last || distanceBetween(last, player) > CHASE.trailStep) {
    trail.push({ x: player.x, z: player.z });
    if (trail.length > CHASE.trailLength) trail.shift();
  }
  if (isOpen(chaser, player)) {
    trail.length = 0;
    return player;
  }
  for (let i = trail.length - 1; i > 0; i--) {
    if (isOpen(chaser, trail[i])) {
      trail.splice(0, i);
      break;
    }
  }
  return trail[0];
}
export function enterState(chaser, state) {
  chaser.state = state;
  chaser.time = 0;
  chaser.speed = 0;
}
export const chaseStates = {
  notice(chaser, player, dt) {
    turnTowards(chaser, player, dt);
    if (chaser.time >= CHASE.noticeSeconds) enterState(chaser, 'chase');
  },
  chase(chaser, player, dt, world) {
    const distance = distanceBetween(chaser, player);
    const target = nextTarget(chaser, player, world.isOpen);
    turnTowards(chaser, target, dt);
    const tooFar = distance > (player.inVehicle ? CHASE.giveUpVehicleDistance : CHASE.giveUpDistance);
    if (tooFar || chaser.time > CHASE.maxSeconds) {
      enterState(chaser, 'exhausted');
      return;
    }
    if (distance <= CHASE.stopDistance) {
      chaser.speed = 0;
      return;
    }
    const topSpeed = distance > CHASE.catchUpDistance ? CHASE.catchUpSpeed : CHASE.runSpeed;
    chaser.speed = Math.min(topSpeed, chaser.speed + CHASE.acceleration * dt);
    stepTowards(chaser, target, chaser.speed * dt, world.isFree);
  },
  exhausted(chaser, player, dt) {
    turnTowards(chaser, player, dt);
    if (chaser.time >= CHASE.restSeconds) enterState(chaser, 'walkHome');
  },
  walkHome(chaser, player, dt, world) {
    turnTowards(chaser, chaser.home, dt);
    stepTowards(chaser, chaser.home, CHASE.walkSpeed * dt, world.isFree);
    if (distanceBetween(chaser, chaser.home) <= CHASE.homeDistance || chaser.time > CHASE.walkHomeSeconds)
      enterState(chaser, 'done');
  },
};
export function startChase(home, angle) {
  return { x: home.x, z: home.z, angle, home, state: 'notice', time: 0, speed: 0, trail: [] };
}
export function updateChase(chaser, player, dt, world) {
  chaser.time += dt;
  chaseStates[chaser.state]?.(chaser, player, dt, world);
}
export function setup() {}
