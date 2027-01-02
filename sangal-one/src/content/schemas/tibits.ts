// Tibits at the station square: a stone house with two street fronts and a round tower with the entrance
import { z } from 'zod';
import { color, pair, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');
const lettering = z.strictObject({ text, color, font: text });

const front = z
  .strictObject({
    name: text,
    /** Left and right end, seen from the street */
    from: pair,
    to: pair,
    /** Middles of the groups of windows in metres from the left end */
    bays: z.array(metres).min(1),
    /** Middle of the staircase with the side door */
    stairs: metres.optional(),
    /** End at which the tower stands, with the downpipe and the small sign */
    towerAt: z.enum(['start', 'end']).optional(),
    hasLettering: z.boolean(),
    hasAwnings: z.boolean(),
  })
  .refine(
    ({ from, to, bays, stairs = 0 }) =>
      Math.max(...bays, stairs) < Math.hypot(to[0] - from[0], to[1] - from[1]),
    'has windows beyond its right end',
  );

export const tibits = z.strictObject({
  source: text,
  /** Number of the measured house in OpenStreetMap, it is replaced by this one */
  houseId: z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap'),
  /** Tile of the districts on which the house stands */
  tile: text,
  /** Height of the pavement at the entrance, all heights of the house count from here */
  foot: z.number(),
  /** Distances for the fine details are measured from here */
  centre: pair,
  colors: z.strictObject({
    stone: color,
    relief: color,
    tiles: color,
    metal: color,
    awning: color,
    fascia: color,
    upperFrames: color,
    hallFrames: color,
    doorFrames: color,
    dormers: color,
  }),
  lettering: z.strictObject({ front: lettering, tower: lettering, entrance: lettering }),
  fronts: z.array(front),
  tower: z.strictObject({
    centre: pair,
    radius: metres,
    /** Direction of the entrance in degrees: 0 looks south, 90 east */
    facing: z.number(),
    /** Degrees of the circle up to the eave. The ends reach a little into the two fronts, so that no gap stays open. */
    sweep: z.number().positive().max(360),
  }),
});

export type TibitsContent = z.infer<typeof tibits>;
export type TibitsFront = TibitsContent['fronts'][number];
