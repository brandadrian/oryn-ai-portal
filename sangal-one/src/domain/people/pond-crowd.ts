// Who bathes at a pond and where: swimmers, groups that stand in the water, people on towels (FR-111 point 11)
import type { Random } from '../../shared/random';
import type { BathingPosture } from './walk-path';
import { findSpot, groupAt, walkFrom, type BusyPlace, type IsFree, type Seated } from './place-crowd';

export type PondPlace = BusyPlace & {
  /** Shares of the people who are in the water and who rest on the lawn */
  bathing: { water: number; lawn: number };
};

export interface PondGround {
  /** Open water without jetties and rafts */
  isOpen: IsFree;
  /** Direction to the water from a place where a towel can lie, otherwise null */
  lawnTo: (x: number, z: number) => number | null;
}

export interface Resting extends Seated {
  posture: Extract<BathingPosture, 'lies' | 'lounges'>;
}

export interface PondPlan {
  swims: { x: number; z: number; u: number; v: number }[];
  floating: Seated[];
  resting: Resting[];
}

/** Of those in the water so many swim, the others stand and talk */
const SWIMMING_SHARE = 0.55;
const LARGEST_GROUP = 3;
/** From one towel to the next one of the same group, and how far others keep away */
const TOWEL_M = 1.25;
const APART_M = 2.6;
/** Nobody lies exactly towards the water */
const TURN = 0.5;

export function planPond(
  place: PondPlace,
  total: number,
  { isOpen, lawnTo }: PondGround,
  random: Random,
): PondPlan {
  const plan: PondPlan = { swims: [], floating: [], resting: [] };
  const taken: { x: number; z: number }[] = [];
  const isApart = ({ x, z }: { x: number; z: number }) =>
    taken.every((other) => Math.hypot(other.x - x, other.z - z) > APART_M);
  const sizeOf = (left: number) => Math.min(left, 1 + Math.floor(random() * LARGEST_GROUP));

  const inWater = Math.round(total * place.bathing.water);
  const swimming = Math.round(inWater * SWIMMING_SHARE);
  while (plan.swims.length < swimming) {
    const swim = findSpot(place, random, (spot) => walkFrom(spot, random, isOpen));
    if (!swim) break;
    plan.swims.push(swim);
  }
  const isWet = (spot: { x: number; z: number }) => isOpen(spot.x, spot.z) && isApart(spot);
  while (plan.floating.length < inWater - swimming) {
    const size = sizeOf(inWater - swimming - plan.floating.length);
    const group = findSpot(place, random, (spot) => groupAt(spot, size, random() * 2 * Math.PI, isWet));
    if (!group) break;
    taken.push(group.middle);
    plan.floating.push(...group.members);
  }
  const resting = Math.round(total * place.bathing.lawn);
  while (plan.resting.length < resting) {
    const size = sizeOf(resting - plan.resting.length);
    const towels = findSpot(place, random, (spot) => towelsAt(spot, size, random, { lawnTo, isApart }));
    if (!towels) break;
    taken.push(...towels);
    for (const towel of towels) plan.resting.push({ ...towel, posture: random() < 0.6 ? 'lies' : 'lounges' });
  }
  return plan;
}

/** Towels side by side, all with the feet to the water */
function towelsAt(
  spot: { x: number; z: number },
  size: number,
  random: Random,
  { lawnTo, isApart }: Pick<PondGround, 'lawnTo'> & { isApart: (spot: { x: number; z: number }) => boolean },
): Seated[] | null {
  const way = lawnTo(spot.x, spot.z);
  if (way === null) return null;
  const angle = way + (random() - 0.5) * TURN;
  const towels = Array.from({ length: size }, (_, i) => ({
    x: spot.x + Math.cos(angle) * i * TOWEL_M,
    z: spot.z - Math.sin(angle) * i * TOWEL_M,
    angle,
  }));
  return towels.every((towel) => lawnTo(towel.x, towel.z) !== null && isApart(towel)) ? towels : null;
}
