// Who waits on a platform: alone, in pairs and on the benches, all behind the white lines (FR-130)
import type { Random } from '../../shared/random';

/** Strip of a platform, in the grid of the tracks */
export interface WaitingStrip {
  from: number;
  to: number;
  near: number;
  far: number;
  /** They wait for the track on the other side */
  turned?: boolean | undefined;
}

export interface Waiting {
  along: number;
  across: number;
  /** Turn from the direction towards the tracks, to the left and right */
  turn: number;
  sits: boolean;
  hasSuitcase: boolean;
}

/** Free room around everybody and everything that stands there */
const APART_M = 1.2;
const PAIR_M = 0.55;
const SEAT_M = 0.5;
const TRIES = 40;
/** Shares of those who sit, talk in pairs or have a suitcase */
const SHARE = { sitting: 0.25, pair: 0.35, suitcase: 0.4 };

type Spot = readonly [along: number, across: number];

/**
 * Places for `count` people. `benches` are the middles of the benches, `things` is all that stands
 * on the platform, benches included.
 */
export function waitingPeople(
  strip: WaitingStrip,
  count: number,
  { benches, things }: { benches: readonly Spot[]; things: readonly Spot[] },
  random: Random,
): Waiting[] {
  const people: Waiting[] = [];
  const taken: Spot[] = [...things];
  const isFree = ([along, across]: Spot): boolean =>
    taken.every(
      ([otherAlong, otherAcross]) => Math.hypot(otherAlong - along, otherAcross - across) > APART_M,
    );
  const add = ([along, across]: Spot, turn: number, sits = false): void => {
    people.push({ along, across, turn, sits, hasSuitcase: !sits && random() < SHARE.suitcase });
  };
  benches.slice(0, Math.round(count * SHARE.sitting)).forEach(([along, across], i) => {
    add([along + (i % 2 ? SEAT_M : -SEAT_M), across], 0, true);
  });
  for (let tries = 0; people.length < count && tries < count * TRIES; tries++) {
    const spot: Spot = [
      strip.from + random() * (strip.to - strip.from),
      strip.near + random() * (strip.far - strip.near),
    ];
    if (!isFree(spot)) continue;
    taken.push(spot);
    const isPair = count - people.length > 1 && random() < SHARE.pair;
    if (isPair) {
      // Two who talk: one on each side of the spot, face to face
      add([spot[0] - PAIR_M, spot[1]], Math.PI / 2);
      add([spot[0] + PAIR_M, spot[1]], -Math.PI / 2);
    } else add(spot, (random() - 0.5) * 2);
  }
  return people;
}
