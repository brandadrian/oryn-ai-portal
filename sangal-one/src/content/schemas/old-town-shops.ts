import { z } from 'zod';
import { color, text } from './basics';

export const oldTownShops = z.strictObject({
  source: text,
  /** Shops that are known by name. The key is building and wall, for example 311107303:2 */
  signs: z.record(
    z.string().regex(/^\d+:\d+$/, 'must be building and wall, for example 311107303:2'),
    z.strictObject({ text, color, textColor: color }),
  ),
  /** Invented shops for all other ground floors */
  trades: z.array(z.strictObject({ name: text, color })).min(1, 'must have at least one trade'),
});

export type OldTownShopsContent = z.infer<typeof oldTownShops>;
