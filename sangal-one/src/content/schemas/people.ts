import { z } from 'zod';
import { text } from './basics';

const place = z.object({ x: z.number(), z: z.number() });

export const people = z.object({
  /** What passers-by say to a honking car, anywhere in the city. */
  dialect: z.array(text).min(1),
  /** Lines that fit a place (a radius around it); chosen instead of the general ones now and then. */
  localLines: z.array(place.extend({ radius: z.number().positive(), lines: z.array(text).min(1) })),
  /** The ten stops of the old-town tour: where the player starts when a digit key is pressed. */
  tourStops: z.array(
    place.extend({ name: text, tag: z.number().int(), angle: z.number(), pitch: z.number() }),
  ),
  /** Solid round things such as statues. */
  monuments: z.array(place.extend({ radius: z.number().positive() })),
  /** Groups of passers-by that walk to and fro between two points. */
  passerGroups: z.array(
    z.object({
      fromX: z.number(),
      fromZ: z.number(),
      toX: z.number(),
      toZ: z.number(),
      count: z.number().int().positive(),
    }),
  ),
  /** Places that are always busy: people within the radius on a PC and on a phone (FR-111). */
  places: z.array(
    place.extend({
      name: text,
      radius: z.number().positive(),
      pc: z.number().int().nonnegative(),
      phone: z.number().int().nonnegative(),
      /** Share of the people that stand in groups and that sit */
      standing: z.number().min(0).max(1),
      sitting: z.number().min(0).max(1),
      /** The standing people hold a glass, as in front of a bar */
      glass: z.boolean().optional(),
      /** Circles that stay empty, such as the way to a door */
      clear: z.array(place.extend({ radius: z.number().positive() })).optional(),
      /** Benches with a fixed place: x, z and direction of view in degrees (0 south, 90 east) */
      benches: z
        .array(z.tuple([z.number(), z.number(), z.number()]))
        .min(2)
        .optional(),
    }),
  ),
  /** The one slow walker near the abbey square. */
  slowPasser: z.object({ fromX: z.number(), fromZ: z.number(), toX: z.number(), toZ: z.number() }),
});

export type PeopleContent = z.infer<typeof people>;
