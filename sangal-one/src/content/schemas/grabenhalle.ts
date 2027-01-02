// Grabenhalle, Unterer Graben 17: former gym with annexes, murals, posters, bicycles, posts with chains and a collection point
import { z } from 'zod';
import { color, pair, text } from './basics';

const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');

export const grabenhalle = z.strictObject({
  source: text,
  houseId,
  sign: z.strictObject({ text, color, textColor: color }),
  /** Posters in world format: ground, ink and word, six of them */
  posters: z.array(z.strictObject({ ground: color, ink: color, word: text })).length(6),
  logo: z.strictObject({ text, color, ground: color, stickers: z.array(color) }),
  /** Planted flat roofs of the annexes */
  greenRoofs: z.strictObject({ height: z.number(), outlines: z.array(z.array(pair)) }),
  /** Iron posts with chains along the pavement */
  chainPosts: z.array(pair),
  bicycles: z.strictObject({
    from: pair,
    /** From the first to the last bicycle */ row: pair,
    count: z.int().positive(),
    colors: z.array(color),
  }),
  bicycleObstacles: z.array(z.tuple([z.number(), z.number(), z.number()])),
  collectionPoint: z.array(z.strictObject({ at: pair, color })),
  parkingMeter: pair,
  /** Groups of people who stand in front of the entrance */
  visitors: z.array(z.strictObject({ at: pair, count: z.int().positive() })),
});

export type GrabenhalleContent = z.infer<typeof grabenhalle>;
