// Restaurants with guests outside (FR-128). Another restaurant is one more entry
import { z } from 'zod';
import { color, pair, text } from './basics';

const share = z.number().min(0).max(1);

const beerGarden = z.strictObject({
  name: text,
  /** Middle of the front of the house, metres east and south */
  at: pair,
  /** Direction away from the house in radians, 0 is south and a quarter turn is east */
  angle: z.number(),
  umbrella: color,
  /** Share of the tables with guests, for the highest and the lowest quality */
  taken: z.strictObject({ pc: share, phone: share }),
  /** Every table: metres along the front and metres away from it */
  tables: z.array(pair).min(1),
});

export const beerGardens = z.strictObject({
  source: text,
  gardens: z.array(beerGarden),
});

export type BeerGardensContent = z.infer<typeof beerGardens>;
export type BeerGardenContent = z.infer<typeof beerGarden>;
