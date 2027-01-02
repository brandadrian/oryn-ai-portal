// The football ground in Winkeln with the shopping arena in its base
import { z } from 'zod';
import { color, text } from './basics';

const painted = z.tuple([text, color, color]);
const pair = z.tuple([text, text]);

export const stadium = z.strictObject({
  source: text,
  /** Letters of white seats on the south stand and on both ends */
  seatLetters: z.strictObject({ south: text, ends: text }),
  /** Advertising boards around the pitch: text, ground, letters */
  boards: z.array(painted).length(8),
  /** Fields of the advertising column: text, ground, letters */
  pylonShops: z.array(painted),
  pylonTitle: pair,
  /** `roof` stands on the edge of the roof, `hall` on the furniture hall */
  signs: z.strictObject({ gate: text, shop: text, roof: text, hall: text }),
  screen: z.strictObject({ club: text, city: text, score: text, minute: text }),
});

export type StadiumContent = z.infer<typeof stadium>;
