import type { Point } from '../../shared/geometry';
import type { Random } from '../../shared/random';
import type { Bystander } from './bystander';

/** Somebody staggers this long before running away. */
const STAGGER_SECONDS = 0.75;
const ESCAPE_SECONDS = 4.2;
/** Whoever is out of sight stops running after this time. */
const HIDDEN_SECONDS = 1;
const DIZZY_SECONDS = 1.7;
const SPEED = 4.4;
const STEPS_PER_SECOND = 13;
const JUMP_SPEED = 2.1;
/** Free room that a runner needs, in metres. */
const ROOM = 0.3;
/** Changes of direction that are tried one after the other when something is in the way. */
const SWERVES = [0, 0.6, -0.6, 1.3, -1.3];

/** The way of somebody who was hit: `t` seconds since the punch, `a` the direction of running. */
export interface Escape {
  t: number;
  a: number;
}

/** A person as the rule sees it. The detour (ox, oz) leads away from the usual path. */
export interface Runner extends Bystander {
  group: { visible: boolean; position: Point };
  out?: Escape | null;
  stride?: number;
}

export interface EscapeWorld {
  player: () => Point;
  clearanceAt: (x: number, z: number) => number;
  isBlocked: (x: number, z: number) => boolean;
}

/** The person jumps and will run away from the player, roughly in the direction of the punch. */
export function startEscape(person: Runner, player: Point, random: Random): void {
  const { x, z } = person.group.position;
  const away = Math.atan2(x - player.x, -(z - player.z));
  person.out = { t: 0, a: away + (random() - 0.5) * 0.5 };
  person.vy = JUMP_SPEED;
}

/** Moves the person on. Returns false when the escape is over. */
export function continueEscape(person: Runner, seconds: number, world: EscapeWorld): boolean {
  const escape = person.out;
  if (!escape) return false;
  escape.t += seconds;
  if (escape.t > ESCAPE_SECONDS || (!person.group.visible && escape.t > HIDDEN_SECONDS)) {
    person.out = null;
    person.scare = 0;
    return false;
  }
  const isStaggering = escape.t < STAGGER_SECONDS;
  person.scare = isStaggering ? 0.45 : 1;
  if (!isStaggering) run(person, escape, seconds, world);
  const { x, z } = person.group.position;
  const player = world.player();
  person.face = isStaggering ? Math.atan2(player.x - x, player.z - z) : Math.PI - escape.a;
  person.stride = (person.stride ?? 0) + (escape.t > STAGGER_SECONDS ? seconds * STEPS_PER_SECOND : 0);
  return true;
}

function run(person: Runner, escape: Escape, seconds: number, world: EscapeWorld): void {
  const { x, z } = person.group.position;
  const isFree = (direction: number) => {
    const right = Math.sin(direction);
    const back = Math.cos(direction);
    return (
      world.clearanceAt(x + right * 0.7, z - back * 0.7) > ROOM &&
      !world.isBlocked(x + right * 0.9, z - back * 0.9)
    );
  };
  const swerve = SWERVES.find((turn) => isFree(escape.a + turn));
  if (swerve === undefined) return;
  const step = SPEED * seconds;
  escape.a += swerve * Math.min(1, seconds * 6);
  person.ox = (person.ox ?? 0) + Math.sin(escape.a + swerve) * step;
  person.oz = (person.oz ?? 0) - Math.cos(escape.a + swerve) * step;
}

export const isDizzy = (person: Runner): boolean => Boolean(person.out && person.out.t < DIZZY_SECONDS);

/** After the hit the body tips backwards and catches itself. Null as soon as the person runs. */
export function staggerPose(seconds: number): { back: number; sideways: number } | null {
  if (seconds >= STAGGER_SECONDS) return null;
  return {
    back: -0.42 * Math.sin((seconds / STAGGER_SECONDS) * Math.PI),
    sideways: 0.14 * Math.sin(seconds * 17) * (1 - seconds / STAGGER_SECONDS),
  };
}
