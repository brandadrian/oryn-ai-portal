import { z } from 'zod';
import { text } from './basics';

const section = z.strictObject({
  title: text,
  entries: z.array(z.strictObject({ key: text, effect: text })).min(1),
});

export const controls = z.strictObject({
  touch: z.array(section).min(1),
  keyboard: z.array(section).min(1),
});

export type ControlSection = z.infer<typeof section>;
export type ControlsContent = z.infer<typeof controls>;
