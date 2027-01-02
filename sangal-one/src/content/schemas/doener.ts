// Haus des Döners, Spisergasse 41: front, room and the man behind the counter (FR-133)
import { z } from 'zod';
import { color, keyLetter, pair, text } from './basics';

/** He calls everybody «Chef» */
const linesWithChef = z.array(text.refine((line) => line.includes('Chef'), 'must say «Chef»')).min(1);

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
  /** Said in turn, each needs a voice file */
  host: z.strictObject({
    greetings: linesWithChef.min(6),
    /** At the counter */
    questions: linesWithChef,
    /** While he cuts */
    working: linesWithChef,
    handing: linesWithChef,
    goodbyes: linesWithChef,
  }),
  order: z.strictObject({
    label: text,
    kinds: z
      .array(z.strictObject({ key: keyLetter, text, fillings: z.array(color).min(1) }))
      .min(1)
      .max(4),
  }),
});

export type DoenerContent = z.infer<typeof doener>;
