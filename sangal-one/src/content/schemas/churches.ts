import { z } from 'zod';
import { text } from './basics';
import { houseLook, spot } from './place-basics';

export const churches = z.strictObject({
  source: text,
  /** Colours of the measured churches */
  houseLooks: z.array(houseLook),
  /** Churches with hand-built details, drawn with the tile at `at` */
  churches: z.array(
    z.strictObject({
      name: z.enum(['St. Leonhard', 'Linsebühl', 'St. Otmar', 'Christuskirche']),
      house: text,
      at: spot,
    }),
  ),
});
export type ChurchesContent = z.infer<typeof churches>;
