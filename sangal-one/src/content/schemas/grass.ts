import { z } from 'zod';
import { color, pair, text } from './basics';

const grassLook = z.object({
  /** Metres */
  height: z.number().positive().max(1),
  greens: z.array(color).min(1),
  flowers: z.array(color),
  flowersPerSquareMetre: z.number().nonnegative().max(1),
});

/** Looks of lawns and meadows, and where another one than the usual grows */
export const grass = z
  .object({
    source: text,
    looks: z.record(text, grassLook),
    usual: text,
    /** Open land in a square of 200 m with so few houses, at the edge of the town */
    edgeOfTown: z.object({ look: text, mostHouses: z.int().nonnegative() }),
    areas: z.array(z.object({ name: text, at: pair, radius: z.number().positive(), look: text })),
  })
  .refine(
    ({ looks, usual, edgeOfTown, areas }) =>
      [usual, edgeOfTown.look, ...areas.map(({ look }) => look)].every((name) => Object.hasOwn(looks, name)),
    { path: ['looks'], error: 'usual, edgeOfTown or an area names a look that does not exist' },
  );

export type GrassLook = z.infer<typeof grassLook>;
export type GrassContent = z.infer<typeof grass>;
