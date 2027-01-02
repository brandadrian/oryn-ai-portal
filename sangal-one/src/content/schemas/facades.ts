// What makes plastered fronts look lived in: rough plaster, stains, shutters, flower boxes and lit windows
import { z } from 'zod';
import { color, text } from './basics';

const share = z.number().min(0).max(1);
/** Rows of windows in the order in which the front draws them */
const rows = z.array(z.int().nonnegative()).min(1);

const look = z.strictObject({
  /** Rough plaster. Left out for stone and concrete */
  hasPlaster: z.boolean().optional(),
  /** Number of large pale stains on the wall */
  stains: z.int().nonnegative(),
  /** Share of the windows with a streak of dirt below */
  streaks: share,
  /** Share of the windows with light behind them */
  lit: share,
  shutters: z.strictObject({ color, rows }).optional(),
  flowers: z.strictObject({ colors: z.array(color).min(1), rows }).optional(),
});

/** Houses of the building kit, in the old town and in the districts */
const city = z.strictObject({
  /** Number of large pale stains on ten metres of wall */
  stainsPer10m: z.number().nonnegative(),
  streaks: share,
  lit: share,
  /** Share of the fronts at a street with flower boxes, and of their windows. Only on houses without own description */
  flowers: z.strictObject({ fronts: share, windows: share }),
});

export const facades = z.strictObject({
  source: text,
  city,
  /** By the name of the front */
  houses: z.record(z.string(), look),
});

export type FacadesContent = z.infer<typeof facades>;
export type CityLook = z.infer<typeof city>;
export type FacadeLook = z.infer<typeof look>;
