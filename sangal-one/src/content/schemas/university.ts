import { z } from 'zod';
import { color, pair, text } from './basics';
import { houseLook } from './place-basics';

const metres = z.number().positive('must be a length in metres above 0');

export const university = z.strictObject({
  source: text,
  /** Gravel roofs, brown on the aerial photos. Added to the looks that the places set before */
  houseLooks: z.array(houseLook),
  /** Signs, one row of the sign picture each, in this order */
  signs: z.array(z.strictObject({ text, textColor: color, color })),
  /** Concrete cubes to sit on, in the axes of the main building: along the front, away from it */
  cubes: z.array(pair),
  /** Sculptures by Alicia Penalba: u, v, width, height, turn, tilt */
  wings: z.array(z.tuple([z.number(), z.number(), metres, metres, z.number(), z.number()])),
  /** Glass pyramids on the roof of the main building: x, z, width */
  roofPyramids: z.array(z.tuple([z.number(), z.number(), metres])),
  /** Benches in front of the library: x, z, turn */
  benches: z.array(z.tuple([z.number(), z.number(), z.number()])),
});
export type UniversityContent = z.infer<typeof university>;
