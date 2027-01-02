import { z } from 'zod';
import { text } from './basics';

const hertz = z.number().positive();

/** `usual` applies to every kind of vehicle that has no entry of its own. */
export const sounds = z.strictObject({
  texts: z.strictObject({ on: text, off: text }),
  horns: z.object({ usual: z.array(hertz).min(1) }).catchall(z.array(hertz).min(1)),
  gears: z.object({ usual: z.number().int().positive() }).catchall(z.number().int().positive()),
  churchBells: z.strictObject({
    x: z.number(),
    z: z.number(),
    low: z.array(hertz).min(1),
    high: z.array(hertz).min(1),
  }),
});

export type SoundsContent = z.infer<typeof sounds>;
