import { z } from 'zod';
import { text } from './basics';

export const start = z.strictObject({
  lead: text,
  /** Names of hotspots */
  places: z.array(text).min(1),
});

export type StartContent = z.infer<typeof start>;
