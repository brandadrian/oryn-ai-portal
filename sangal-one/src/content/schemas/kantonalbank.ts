// Headquarters of the Kantonalbank: a building of concrete ribs on a ground floor of glass
import { z } from 'zod';
import { color, pair, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');

const entrance = z.strictObject({
  /** Name of the line and number of its side, from 0 */
  line: text,
  side: z.number().int().min(0),
  /** Middle of the entrance in metres from the left end of the side */
  along: metres,
  width: metres,
});

export const kantonalbank = z
  .strictObject({
    source: text,
    /** Number of the measured house in OpenStreetMap, it is replaced by this one */
    houseId: z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap'),
    /** Distances for the fine details are measured from here */
    centre: pair,
    colors: z.strictObject({
      concrete: color,
      /** Bronze panels between the windows */
      spandrel: color,
      frames: color,
      soffit: color,
      hallFrames: color,
      /** Storey and lifts on the roof */
      cladding: color,
      roof: color,
      railing: color,
    }),
    lettering: z.strictObject({ text, color, font: text }),
    /** Corners of the fronts, from left to right as seen from the street. Between the lines stand the staircases. */
    lines: z.array(z.strictObject({ name: text, points: z.array(pair).min(2) })).min(1),
    entrances: z.array(entrance),
    /** Single storey that stands out at the south-western corner, with the columns under its roof */
    annex: z.strictObject({ eastEdge: z.number(), columns: z.array(pair) }),
  })
  .refine(
    ({ lines, entrances }) =>
      entrances.every(({ line, side }) => lines.find(({ name }) => name === line)?.points[side + 1]),
    'has an entrance on a side that does not exist',
  );

export type KantonalbankContent = z.infer<typeof kantonalbank>;
export type BankEntrance = KantonalbankContent['entrances'][number];
