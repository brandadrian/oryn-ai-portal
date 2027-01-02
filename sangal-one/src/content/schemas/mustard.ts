import { z } from 'zod';
import { text, keyLetter } from './basics';

export const mustard = z.strictObject({
  stands: z.array(
    z.strictObject({ name: text, x: z.number(), z: z.number(), facing: z.number(), sellerFace: z.number() }),
  ),
  menuBoard: z.array(text),
  question: z.strictObject({
    label: text,
    plain: z.strictObject({ key: keyLetter, text: text }),
    mustard: z.strictObject({ key: keyLetter, text: text }),
  }),
  lines: z.strictObject({
    sold: z.array(text),
    praise: z.array(text),
    warning: z.array(text),
    noticed: z.array(text),
    chasing: z.array(text),
    caught: z.array(text),
    exhausted: z.array(text),
  }),
});

export type MustardContent = z.infer<typeof mustard>;
