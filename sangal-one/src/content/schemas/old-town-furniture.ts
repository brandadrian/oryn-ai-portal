// Where tables, benches, planters and other things stand in the old town. Places are metres east and south
import { z } from 'zod';
import { color, pair, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');
/** Place and direction in radians */
const turned = z.tuple([z.number(), z.number(), z.number()], { error: 'must be east, south and direction' });

const cafeTable = z.strictObject({
  at: pair,
  /** Colour of the umbrella, left out if there is none */
  umbrella: color.optional(),
  /** Dark metal instead of wood */
  isDark: z.boolean().optional(),
});

export const oldTownFurniture = z.strictObject({
  source: text,
  /** Cloth that hangs across the street */
  banner: z.strictObject({
    text,
    color,
    textColor: color,
    from: pair,
    to: pair,
    bottom: metres,
    top: metres,
    cable: z.strictObject({ at: turned, height: metres, length: metres }),
  }),
  /** Large fountains. Measured fountains closer than `clearance` are the same one */
  fountains: z.array(z.strictObject({ at: pair, scale: metres, clearance: metres })),
  benches: z.array(pair),
  cafeTables: z.array(cafeTable),
  planters: z.array(pair),
  /** Glass pavilion with eight sides */
  pavilion: pair,
  bicycles: z.array(turned),
  /** What the shops put out into the street */
  shoppingStreet: z.strictObject({
    /** Name as in the street data */
    name: text,
    /** Middle of the paving */
    line: z.array(pair).min(2, 'needs at least two places'),
    cafeTables: z.array(cafeTable),
    clothesRacks: z.array(turned),
    cardStands: z.array(pair),
    boards: z.array(z.strictObject({ at: turned, color })),
  }),
});

export type OldTownFurnitureContent = z.infer<typeof oldTownFurniture>;
export type CafeTableContent = z.infer<typeof cafeTable>;
