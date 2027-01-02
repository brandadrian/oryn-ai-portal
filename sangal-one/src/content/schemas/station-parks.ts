// Small parks at the station with fountain, high beds and ice cream stand (FR-129). Benches and people: people.json
import { z } from 'zod';
import { color, keyLetter, pair, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');
/** Direction of the front in degrees: 0 looks south, 90 east */
const turn = z.number();

const stand = z.strictObject({
  name: text,
  question: text,
  goods: z
    .array(z.strictObject({ key: keyLetter, text, kind: z.enum(['coffee', 'glace', 'croissant']), color }))
    .min(1),
  sellerLine: text,
  colors: z.strictObject({
    body: color,
    stripe: color,
    cloth: color,
    counter: color,
    sign: color,
    letters: color,
  }),
});

const fountain = z.discriminatedUnion('kind', [
  /** Trough of stone in front of a slender column with a spout */
  z.strictObject({
    kind: z.literal('block'),
    at: pair,
    turn,
    length: metres,
    width: metres,
    height: metres,
    stone: color,
    column: z.strictObject({ width: metres, height: metres }),
  }),
  /** Round basin with a figure that holds a jug in the middle, and jets around its foot */
  z.strictObject({
    kind: z.literal('round'),
    at: pair,
    turn,
    radius: metres,
    height: metres,
    stone: color,
    figure: z.strictObject({ height: metres, plinth: metres, color }),
    jets: z.int().min(1),
  }),
  /** Water for a sculpture that another place draws: it runs down and stands around the foot */
  z.strictObject({
    kind: z.literal('sculpture'),
    at: pair,
    turn,
    height: metres,
    /** Half the width and depth of the sculpture at the foot and at the top */
    foot: pair,
    top: pair,
    streams: z.int().min(1),
    /** How far the foot is beside the top, in metres, and how far the folds turn on the way up */
    lean: z.number(),
    twist: turn,
  }),
]);

const park = z.strictObject({
  name: text,
  /** Tile of the districts on which everything of the park stands */
  tile: text,
  /** Outline of the gravel, without it the ground stays as measured */
  gravel: z.array(pair).min(3).optional(),
  fountain,
  /** Striding figure with raised arms, its plinth looks out of the flowers */
  statue: z.strictObject({ at: pair, turn, height: metres, plinth: metres, bronze: color }).optional(),
  /** High flower beds: middle line and width */
  beds: z.array(z.strictObject({ from: pair, to: pair, width: metres })),
  stand: z.strictObject({ at: pair, turn }),
});

export const stationParks = z.strictObject({ source: text, stand, parks: z.array(park).min(1) });
export type StationParksContent = z.infer<typeof stationParks>;
export type ParkContent = StationParksContent['parks'][number];
export type FountainContent<Kind extends ParkContent['fountain']['kind']> = Extract<
  ParkContent['fountain'],
  { kind: Kind }
>;
