import { z } from 'zod';
import { text } from './basics';

/** What the loading screen shows */
export const loading = z.strictObject({
  sayings: z.array(text).min(1),
  /** One picture per start place, by the name of the place */
  pictures: z.record(text, text),
});

export type LoadingContent = z.infer<typeof loading>;
