import { z } from 'zod';
import { color, text } from './basics';

/** A point on the ground in metres */
export const spot = z.strictObject({ x: z.number(), z: z.number() });

/** How a hand-built place changes a measured house of the districts */
export const houseLook = z.strictObject({
  house: text,
  note: text.optional(),
  hide: z.literal(true).optional(),
  wall: color.optional(),
  roof: color.optional(),
});
export type HouseLookContent = z.infer<typeof houseLook>;
