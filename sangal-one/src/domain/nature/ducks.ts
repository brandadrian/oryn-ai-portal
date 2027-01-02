// Ducks on a pond: they paddle around, dive now and then and swim away from the player
import type { Random } from '../../shared/random';

export interface Duck {
  x: number;
  z: number;
  /** Direction it swims, 0 is towards +z */
  heading: number;
  /** Seconds under water, 0 while it swims */
  diving: number;
}

export interface Pond {
  x: number;
  z: number;
  radius: number;
  isWater: (x: number, z: number) => boolean;
}

const SPEED = 0.35;
const FLEE_SPEED = 1.4;
export const FLEE_DISTANCE_M = 5;
const DIVE_SECONDS = 2;
/** Chance per second that a duck dives */
const DIVE_CHANCE = 0.04;
const TURN_PER_SECOND = 0.8;

export function createDucks(count: number, pond: Pond, random: Random): Duck[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    const distance = pond.radius * (0.3 + random() * 0.5);
    return {
      x: pond.x + Math.cos(angle) * distance,
      z: pond.z + Math.sin(angle) * distance,
      heading: random() * Math.PI * 2,
      diving: 0,
    };
  });
}

export function moveDuck(
  duck: Duck,
  pond: Pond,
  player: { x: number; z: number },
  seconds: number,
  random: Random,
): void {
  const near = Math.hypot(duck.x - player.x, duck.z - player.z) < FLEE_DISTANCE_M;
  if (duck.diving > 0) {
    duck.diving = Math.max(0, duck.diving - seconds);
    return;
  }
  if (near) duck.heading = Math.atan2(duck.x - player.x, duck.z - player.z);
  else {
    duck.heading += (random() - 0.5) * TURN_PER_SECOND * seconds * 4;
    if (Math.hypot(duck.x - pond.x, duck.z - pond.z) > pond.radius)
      duck.heading = Math.atan2(pond.x - duck.x, pond.z - duck.z);
    else if (random() < DIVE_CHANCE * seconds) duck.diving = DIVE_SECONDS;
  }
  const speed = near ? FLEE_SPEED : SPEED;
  const x = duck.x + Math.sin(duck.heading) * speed * seconds;
  const z = duck.z + Math.cos(duck.heading) * speed * seconds;
  if (pond.isWater(x, z)) Object.assign(duck, { x, z });
  else duck.heading += Math.PI * (0.5 + random());
}
