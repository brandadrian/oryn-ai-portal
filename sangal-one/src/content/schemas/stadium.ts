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
  /** Fields of the advertising column: text, ground, letters. The first two are as wide as the column */
  pylonShops: z.array(painted).length(24),
  pylonTitle: pair,
  /** `roof` stands on the edge of the roof, `hall` on the furniture hall */
  signs: z.strictObject({ gate: text, shop: text, roof: text, hall: text }),
  screen: z.strictObject({ club: text, city: text, score: text, minute: text }),
  /** Colours of the measured halls and offices around it by their number, from the aerial photo */
  halls: z.record(z.string(), z.strictObject({ wall: color, roof: color })),
});

export type StadiumContent = z.infer<typeof stadium>;
