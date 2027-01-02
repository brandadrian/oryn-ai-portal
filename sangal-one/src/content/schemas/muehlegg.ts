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
  labels: z.strictObject({ hall: text, gable: text, carSide: text, carRoof: text }),
});
export type MuehleggContent = z.infer<typeof muehlegg>;
