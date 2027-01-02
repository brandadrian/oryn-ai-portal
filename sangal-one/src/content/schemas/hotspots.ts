import { z } from 'zod';
import { text } from './basics';

const hotspot = z.strictObject({
  name: text,
  hint: text,
  x: z.number(),
  z: z.number(),
  /** The place that is in the middle of the picture after the jump */
  lookX: z.number(),
  lookZ: z.number(),
  /** Other names under which the search finds the place */
  searchWords: text.optional(),
});

export const hotspots = z.strictObject({
  heading: text,
  /** Kinds in the list of the whole city that the search shows after the shops, which have rank 1 */
  kindRanks: z.record(text, z.number().int().min(2)),
  groups: z.array(z.strictObject({ name: text, places: z.array(hotspot).min(1) })).min(1),
});

export type Hotspot = z.infer<typeof hotspot>;
export type HotspotsContent = z.infer<typeof hotspots>;
