import { z } from 'zod';
import { keyLetter, text } from './basics';

const place = { x: z.number(), z: z.number(), facing: z.number() };

/** A stall whose seller calls now and then. `pause` is the shortest and the longest silence in seconds. */
const stall = z.strictObject({
  ...place,
  sign: text,
  range: z.number().positive(),
  pause: z.tuple([z.number().positive(), z.number().positive()]),
  /** The recordings of the call, used in turn. */
  calls: z.array(z.strictObject({ text, voice: text })).min(1),
});

export const marketCallers = z.strictObject({
  magenbrot: stall,
  maroni: stall.extend({
    question: z.strictObject({ label: text, key: keyLetter, text }),
  }),
  /** Pipo at the start of every game. `caption` is the subtitle of the radio call. */
  greeting: z.strictObject({ text, voice: text, sound: text, caption: text }),
});

export type MarketCallersContent = z.infer<typeof marketCallers>;
