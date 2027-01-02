// The Oberstrasse as on the aerial photo. Drawn by world/places/oberstrasse/
import { z } from 'zod';
import { color, pair, text, triple } from './basics';

const metres = z.number().positive('must be a length in metres above 0');
const segment = z.tuple([pair, pair]);

export const oberstrasse = z.strictObject({
  source: text,
  /** Piece of the street that gets its real width. It has its own markings instead of the middle line */
  street: z.strictObject({ name: text, width: metres, from: pair, to: pair }),
  /** The ground is level across the street, see domain/city/street-grade.ts */
  grade: z.strictObject({ flat: metres, blend: metres, lines: z.array(z.array(triple)) }),
  /** Middle of the street, the lane lines and arrows are placed along it */
  road: z.array(pair).min(2),
  lanes: z.array(
    z.strictObject({ offset: z.number(), from: z.number(), to: z.number(), dash: pair.optional() }),
  ),
  arrows: z.array(
    z.strictObject({ along: z.number(), offset: z.number(), towards: z.enum(['start', 'end']) }),
  ),
  zebras: z.array(segment),
  stops: z.array(segment),
  giveWays: z.array(segment),
  /** Outlines of asphalt beside the street */
  paved: z.array(z.array(pair).min(3)),
  /** Yellow lines of parking spaces */
  bays: z.array(segment),
  hedges: z.array(segment),
  /** Colour of the roof, by the number of the building in OpenStreetMap */
  roofs: z.record(z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap'), color),
});

export type OberstrasseContent = z.infer<typeof oberstrasse>;
