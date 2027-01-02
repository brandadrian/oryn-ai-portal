// Rules of the chase: notice, run after the player, give up, walk home. Knows nothing about drawing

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

export interface Spot {
  x: number;
  z: number;
}

export type ChaseState = 'notice' | 'chase' | 'exhausted' | 'walkHome' | 'done';

export interface Chaser extends Spot {
  angle: number;
  home: Spot;
  state: ChaseState;
  time: number;
  speed: number;
  /** Where the player has been lately, newest last. */
  trail: Spot[];
}

export interface ChasedPlayer extends Spot {
  inVehicle?: boolean;
}

/** What the chase asks the surroundings. */
export interface ChaseWorld {
  /** Can the chaser stand here? */
  isFree: (x: number, z: number) => boolean;
  /** Is there an open way from the first place to the second? */
  isOpen: (from: Spot, to: Spot) => boolean;
}

export const distanceBetween = (from: Spot, to: Spot): number => Math.hypot(to.x - from.x, to.z - from.z);

export function turnTowards(walker: Spot & { angle: number }, target: Spot, seconds: number): void {
  const wanted = Math.atan2(target.x - walker.x, walker.z - target.z);
  const difference = Math.atan2(Math.sin(wanted - walker.angle), Math.cos(wanted - walker.angle));
  walker.angle += difference * Math.min(1, seconds * CHASE.turnRate);
}

/** Goes straight to the target or, if something is in the way, a little to the side. */
export function stepTowards(walker: Spot, target: Spot, length: number, isFree: ChaseWorld['isFree']): void {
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

/** The player leaves a trail, so the chaser finds the way around corners. */
export function nextTarget(chaser: Chaser, player: Spot, isOpen: ChaseWorld['isOpen']): Spot {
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
    const point = trail[i];
    if (point && isOpen(chaser, point)) {
      trail.splice(0, i);
      break;
    }
  }
  return trail[0] ?? player;
}

export function enterState(chaser: Chaser, state: ChaseState): void {
  chaser.state = state;
  chaser.time = 0;
  chaser.speed = 0;
}

type StateRule = (chaser: Chaser, player: ChasedPlayer, seconds: number, world: ChaseWorld) => void;

function chasePlayer(chaser: Chaser, player: ChasedPlayer, seconds: number, world: ChaseWorld): void {
  const distance = distanceBetween(chaser, player);
  const target = nextTarget(chaser, player, world.isOpen);
  turnTowards(chaser, target, seconds);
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
  chaser.speed = Math.min(topSpeed, chaser.speed + CHASE.acceleration * seconds);
  stepTowards(chaser, target, chaser.speed * seconds, world.isFree);
}

export const chaseStates: Record<ChaseState, StateRule> = {
  notice(chaser, player, seconds) {
    turnTowards(chaser, player, seconds);
    if (chaser.time >= CHASE.noticeSeconds) enterState(chaser, 'chase');
  },
  chase: chasePlayer,
  exhausted(chaser, player, seconds) {
    turnTowards(chaser, player, seconds);
    if (chaser.time >= CHASE.restSeconds) enterState(chaser, 'walkHome');
  },
  walkHome(chaser, _player, seconds, world) {
    turnTowards(chaser, chaser.home, seconds);
    stepTowards(chaser, chaser.home, CHASE.walkSpeed * seconds, world.isFree);
    if (distanceBetween(chaser, chaser.home) <= CHASE.homeDistance || chaser.time > CHASE.walkHomeSeconds)
      enterState(chaser, 'done');
  },
  done() {
    // nothing left to do: the caller lets the chaser go
  },
};

export function startChase(home: Spot, angle: number): Chaser {
  return { x: home.x, z: home.z, angle, home, state: 'notice', time: 0, speed: 0, trail: [] };
}

export function updateChase(chaser: Chaser, player: ChasedPlayer, seconds: number, world: ChaseWorld): void {
  chaser.time += seconds;
  chaseStates[chaser.state](chaser, player, seconds, world);
}
