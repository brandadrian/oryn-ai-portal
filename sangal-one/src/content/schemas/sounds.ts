import { z } from 'zod';
import { text } from './basics';
import { improvisedStation } from './radio';

const hertz = z.number().positive();

/** `usual` applies to every kind of vehicle that has no entry of its own. */
const place = z.tuple([z.number(), z.number()]);

/** A recording: one file or several that take turns. Levels are set in tools/cut_sounds.py. */
const recording = z.strictObject({
  files: z.array(text).min(1),
  gain: z.number().min(0).max(1),
  /** Heard around these places, within `range` metres */
  places: z.array(place).min(1).optional(),
  range: z.number().positive().optional(),
});

export const sounds = z.strictObject({
  /** Folder of the files, relative to the page */
  folder: text,
  recordings: z.record(text, recording),
  /**
   * Music of a place: muffled behind a door or out of a hall, or from a loudspeaker in the open. `station`
   * is the number of a radio station or an own band that only plays here.
   */
  music: z.array(
    z.strictObject({
      name: text,
      place,
      station: z.union([z.number().int().positive(), improvisedStation]),
      from: z.enum(['door', 'hall', 'loudspeaker']),
    }),
  ),
  /** An organ that is heard through the walls of a church, clearest at the portal */
  organ: z.strictObject({ place, portal: place, range: z.number().positive() }),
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
