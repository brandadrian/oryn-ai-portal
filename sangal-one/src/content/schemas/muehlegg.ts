import { z } from 'zod';
import { pair, text } from './basics';
import { houseLook } from './place-basics';

export const muehlegg = z.strictObject({
  source: text,
  houseLooks: z.array(houseLook),
  /** Measured house behind the hall, drawn by hand */
  machineHouse: text,
  /** Course of the Steinach: x, z */
  stream: z.array(pair).min(2),
  /** Words on the signs and on the car of the funicular */
  ride: z.strictObject({
    seconds: z.number(),
    doorSeconds: z.number(),
    rampSeconds: z.number(),
    /** Where the player gets in: x, z, and how near one has to be */
    board: pair,
    reach: z.number(),
    /** Where the player gets out at the top: x, z, direction */
    exit: z.tuple([z.number(), z.number(), z.number()]),
    /** Floor of the car at the two ends and the mouth of the tunnel: x, height, z */
    way: z.tuple([
      z.tuple([z.number(), z.number(), z.number()]),
      z.tuple([z.number(), z.number(), z.number()]),
      z.tuple([z.number(), z.number(), z.number()]),
    ]),
    /** Direction in which the car arrives at the top: x, z */
    arrival: pair,
    texts: z.strictObject({
      board: text,
      offer: text,
      riding: text,
      wait: text,
      arrived: text,
      viewInside: text,
      viewOutside: text,
    }),
  }),
  labels: z.strictObject({ hall: text, gable: text, carSide: text, carRoof: text }),
});
export type MuehleggContent = z.infer<typeof muehlegg>;
