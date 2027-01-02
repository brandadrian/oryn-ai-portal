import { z } from 'zod';
import { text, keyLetter } from './basics';

export const mustard = z.strictObject({
  stands: z.array(
    z.strictObject({ name: text, butcher: text, x: z.number(), z: z.number(), facing: z.number() }),
  ),
  /** The hungry regular beside one counter. `right` and `front` are metres from the middle of the stand. */
  guest: z.strictObject({
    name: text,
    stand: text,
    right: z.number(),
    front: z.number(),
    lines: z.strictObject({ call: text, reply: text, agree: text, waiting: z.array(text) }),
  }),
  menuBoard: z.array(text),
  question: z.strictObject({
    label: text,
    plain: z.strictObject({ key: keyLetter, text: text }),
    mustard: z.strictObject({ key: keyLetter, text: text }),
  }),
  lines: z.strictObject({
    calling: z.array(text),
    sold: z.array(text),
    praise: z.array(text),
    noticed: z.array(text),
    chasing: z.array(text),
    caught: z.array(text),
    exhausted: z.array(text),
  }),
});

export type MustardContent = z.infer<typeof mustard>;
