// Haus des Döners, Spisergasse 41: front, room and the man behind the counter (FR-133)
import { z } from 'zod';
import { color, pair, text } from './basics';

export const doener = z.strictObject({
  source: text,
  /** Shown as the name of the place while the player is inside */
  name: text,
  /** The measured front of the house, seen from the lane. The shop is at its left end */
  front: z.strictObject({ from: pair, to: pair, base: z.number(), eave: z.number() }),
  /** Height of the floor inside. It lies above the ground everywhere in the room */
  floor: z.number(),
  /** Board above the counter, without prices */
  menu: z.strictObject({ title: text, items: z.array(text).min(1).max(8) }),
  /** Glowing writing on the back wall */
  neon: text,
  /** Colours of the cans in the fridge */
  drinks: z.array(color).min(1),
  host: z.strictObject({
    /** Said in turn, each needs a voice file */
    greetings: z
      .array(text)
      .min(1)
      .refine((lines) => lines.every((line) => line.includes('Chef')), 'must say «Chef» in every greeting'),
  }),
});

export type DoenerContent = z.infer<typeof doener>;
