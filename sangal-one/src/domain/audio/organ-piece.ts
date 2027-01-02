import { distanceBetween, type Point } from '../../shared/geometry';
import { nearness } from './loudness';

/**
 * Johann Sebastian Bach (1685-1750), Prelude in C major BWV 846, the first bars: public domain.
 * Each bar is a broken chord of five notes, written as MIDI numbers from low to high.
 */
export const PRELUDE_BARS: readonly (readonly [number, number, number, number, number])[] = [
  [60, 64, 67, 72, 76],
  [60, 62, 69, 74, 77],
  [59, 62, 67, 74, 77],
  [60, 64, 67, 72, 76],
  [60, 64, 69, 76, 81],
  [60, 62, 66, 69, 74],
  [59, 62, 67, 74, 79],
  [59, 60, 64, 67, 72],
  [57, 60, 64, 67, 72],
  [50, 57, 62, 66, 72],
  [55, 59, 62, 67, 71],
];

/** Order of the five notes in half a bar */
export const PRELUDE_FIGURE = [0, 1, 2, 3, 4, 2, 3, 4] as const;

export const hertzOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

const PORTAL_RANGE = 35;

interface OrganPlace {
  place: readonly [number, number];
  portal: readonly [number, number];
  range: number;
}

/** How much of the organ is heard (0 to 1), and how close the listener is to the portal. */
export const organLevel = (organ: OrganPlace, listener: Point): { level: number; atPortal: number } => {
  const distanceTo = ([x, z]: readonly [number, number]) => distanceBetween({ x, z }, listener);
  const atPortal = nearness(distanceTo(organ.portal), PORTAL_RANGE);
  return { level: Math.min(1, nearness(distanceTo(organ.place), organ.range) + atPortal), atPortal };
};
