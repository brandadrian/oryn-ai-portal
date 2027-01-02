import { z } from 'zod';
import { color, pair, text } from './basics';
import { houseLook, spot } from './place-basics';

const hall = z.strictObject({ house: text, color, signs: z.number().int().nonnegative() });

const ward = z.strictObject({
  house: text,
  color: color.optional(),
  floorM: z.number().positive().optional(),
  parapetM: z.number().positive().optional(),
  windowM: z.number().positive().optional(),
  depthM: z.number().positive().optional(),
  hasCorners: z.boolean().optional(),
});

export const landmarks = z.strictObject({
  source: text,
  houseLooks: z.array(houseLook),
  labels: z.strictObject({ olma: text, museum: text, tonhalle: text, hospital: text }),
  /** Round benches on the forecourt of the university */
  benches: z.array(spot),
  /** Halls of the Olma, `at` decides the tile */
  halls: z.array(z.strictObject({ at: spot, halls: z.array(hall) })),
  /** Buildings of the cantonal hospital, per tile */
  hospital: z.array(
    z.strictObject({ at: spot, houses: z.array(ward), cross: text.optional(), entrance: text.optional() }),
  ),
  kirchhofer: z.strictObject({
    house: text,
    walls: z.array(z.strictObject({ from: pair, to: pair, bays: z.number().int().positive() })).length(3),
    /** Steep slate below the set back top floor: lower corner x, z and upper corner x, y, z */
    slateSlope: z.array(z.strictObject({ foot: pair, head: z.tuple([z.number(), z.number(), z.number()]) })),
  }),
  tonhalle: z.strictObject({ house: text }),
});
export type LandmarksContent = z.infer<typeof landmarks>;
