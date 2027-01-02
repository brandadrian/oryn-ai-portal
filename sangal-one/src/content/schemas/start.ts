import { z } from 'zod';
import { text } from './basics';

const character = z.strictObject({ name: text, text });

export const start = z.strictObject({
  lead: text,
  /** Names of hotspots */
  places: z.array(text).min(1),
  /** The figures to choose from, in the order of the start screen */
  characters: z.strictObject({ saba: character, ueli: character }),
});

export type StartContent = z.infer<typeof start>;
