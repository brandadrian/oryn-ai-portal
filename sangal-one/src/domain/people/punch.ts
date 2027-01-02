import type { Point } from '../../shared/geometry';

export const PUNCH_SECONDS = 0.5;
/** Share of the punch after which the fist arrives. */
export const LANDING_SHARE = 0.4;
/** Metres from the player to the person who is hit. */
const REACH = 1.9;
/** Cosine of the angle to the side up to which a punch hits. */
const AIM = 0.55;

/** How far the fist is out: negative while it is drawn back, 1 when stretched. `share` runs from 0 to 1. */
export function fistReach(share: number): number {
  if (share < 0.25) return -share * 1.6;
  if (share < 0.45) return -0.4 + (share - 0.25) * 7;
  return Math.max(0, 1 - (share - 0.45) * 1.9);
}

export interface PunchPose {
  lift: number;
  sideways: number;
  forward: number;
  /** Turn of the whole body. */
  twist: number;
}

export function punchPose(reach: number): PunchPose {
  const stretched = Math.max(0, reach);
  return {
    lift: -1.62 * Math.min(1, stretched * 1.3) + (reach < 0 ? 0.9 * -reach : 0),
    sideways: -0.16 * stretched,
    forward: 0.16 * stretched,
    twist: 0.35 * reach,
  };
}

/** What the rule needs to know about somebody who may be hit. */
export interface PunchTarget {
  group: { visible: boolean; position: Point };
  /** Set while the person already runs away. */
  out?: unknown;
}

/** The nearest visible person in front of the player. `heading` is the direction of the player. */
export function findPunchTarget<Person extends PunchTarget>(
  player: Point,
  heading: number,
  people: readonly Person[],
): Person | null {
  let nearest: Person | null = null;
  let reach = REACH;
  for (const person of people) {
    if (!person.group.visible || person.out) continue;
    const dx = person.group.position.x - player.x;
    const dz = person.group.position.z - player.z;
    const distance = Math.hypot(dx, dz);
    const ahead = (dx * Math.sin(heading) - dz * Math.cos(heading)) / (distance || 1);
    if (distance >= reach || ahead <= AIM) continue;
    reach = distance;
    nearest = person;
  }
  return nearest;
}
