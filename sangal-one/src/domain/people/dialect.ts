import type { Random } from '../../shared/random';

export interface LocalLines {
  x: number;
  z: number;
  radius: number;
  lines: readonly string[];
}

export interface DialectLines {
  general: readonly string[];
  local: readonly LocalLines[];
}

/** Chance that a place with its own lines uses them instead of the general ones. */
const LOCAL_CHANCE = 0.6;

/**
 * Picks what a passer-by says. Near a place with its own lines they are used most of the time.
 * The random numbers are drawn in this order: chance (only near a place), then the line.
 */
export function pickDialectLine(at: { x: number; z: number }, lines: DialectLines, random: Random): string {
  const near = lines.local.find((place) => Math.hypot(place.x - at.x, place.z - at.z) < place.radius);
  const pool = near && random() < LOCAL_CHANCE ? near.lines : lines.general;
  return pool[Math.floor(random() * pool.length)] ?? '';
}
