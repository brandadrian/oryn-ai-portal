import { z } from 'zod';
import { text } from './basics';

const link = z.strictObject({ text, url: z.url() });
const paragraph = z.array(z.union([text, link])).min(1);

export const credits = z.strictObject({
  /** One line for the start screen */
  short: paragraph,
  full: z.array(paragraph).min(1),
});

export type Paragraph = z.infer<typeof paragraph>;
export type CreditsContent = z.infer<typeof credits>;
