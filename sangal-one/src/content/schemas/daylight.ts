import { z } from 'zod';
import { color, text } from './basics';

const strength = z.number().nonnegative();

const light = z.object({
  /** Colours are pressed together so that bright places do not burn out */
  isFilmic: z.boolean(),
  exposure: z.number().positive(),
  /** Light from all sides: sky from above, ground from below */
  sky: z.object({ top: color, ground: color, strength }),
  sun: z.object({ color, strength }),
  haze: z.object({ color, density: z.number().nonnegative() }),
  /** The sky that glass and paint mirror. Without it there are no reflections. */
  mirrored: z.object({ zenith: color, horizon: color, ground: color, strength }).optional(),
});

/** Named sets of light, so that another one can be added without program code. */
export const daylight = z
  .object({
    active: text,
    sets: z.record(text, z.object({ clear: light, plain: light })),
  })
  .refine(({ active, sets }) => Object.hasOwn(sets, active), {
    path: ['active'],
    error: 'names no set',
  });

export type Light = z.infer<typeof light>;
export type DaylightContent = z.infer<typeof daylight>;
