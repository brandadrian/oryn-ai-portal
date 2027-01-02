import { z } from 'zod';
import { text, color, pair } from './basics';

const POSTER_WALL = 'posters';

/** `right` stands at the right edge. Exit signs are green instead of blue. */
const sign = z.strictObject({ left: text, right: text.optional(), isExit: z.boolean().optional() });

const line = z.strictObject({ from: pair, to: pair });

const room = z.strictObject({
  /** Height of this room, otherwise that of the underpass */
  floor: z.number().optional(),
  outline: z.array(pair).min(3),
});

const way = line.extend({
  kind: z.enum(['stairs', 'ramp', 'mainStairs']),
  width: z.number().positive(),
  bottom: z.number(),
  top: z.number(),
  /** Distance from the lower end to the place where the ceiling ends */
  openFrom: z.number(),
  /** Height of the ground around the opening at that place */
  edgeHeight: z.number(),
  sign,
});

const furniture = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.enum([
      'clock',
      'column',
      'departureBoard',
      'infoPillar',
      'lockers',
      'plant',
      'recyclingBins',
      'roundSeat',
      'table',
      'ticketMachine',
    ]),
    x: z.number(),
    z: z.number(),
    turn: z.number().optional(),
  }),
  z.strictObject({
    type: z.enum(['sign', 'exitSign']),
    x: z.number(),
    z: z.number(),
    turn: z.number(),
    front: sign,
    back: sign,
  }),
]);

const underpass = z.strictObject({
  name: text,
  /** Map tile that draws the underpass */
  tile: z.string().regex(/^-?\d+,-?\d+$/, 'must be a tile such as -2,2'),
  floor: z.number(),
  height: z.number().positive(),
  /** What the back of the signs at the ways says */
  returnSign: sign,
  rooms: z.array(room).min(1),
  ways: z.array(way),
  /** Further openings in the ground */
  openings: z.array(line.extend({ width: z.number().positive() })),
  beams: z.array(line),
  furniture: z.array(furniture),
  /** `front` is the name of a shop front or "posters" */
  shops: z.array(line.extend({ front: text })),
  guideLines: z.array(z.array(pair).min(2)),
});

const shopFront = z.strictObject({
  name: text,
  signColor: color,
  textColor: color,
  interior: z.enum(['bakery', 'cafe', 'kiosk', 'shelves']),
});

const poster = z.strictObject({
  title: text,
  color,
  textColor: color,
  motifColor: color,
  motif: z.enum(['books', 'mountains', 'sun']),
});

const departure = z.strictObject({ time: text, line: text, destinations: text, track: text });

export const underpasses = z
  .strictObject({
    source: text,
    // All fronts share one picture with eight places, the last one is for the posters
    shopFronts: z.array(shopFront).max(7),
    posters: z.array(poster).length(3),
    departures: z.array(departure).max(7),
    underpasses: z.array(underpass),
  })
  .superRefine(({ shopFronts, underpasses: list }, context) => {
    const known = new Set([POSTER_WALL, ...shopFronts.map(({ name }) => name)]);
    list.forEach(({ shops }, i) => {
      shops.forEach(({ front }, j) => {
        if (!known.has(front))
          context.addIssue({
            code: 'custom',
            path: ['underpasses', i, 'shops', j, 'front'],
            message: `no shop front is called ${front}`,
          });
      });
    });
  });

export type UnderpassesContent = z.infer<typeof underpasses>;
export type UnderpassContent = z.infer<typeof underpass>;
export type WayContent = z.infer<typeof way>;
export type FurnitureContent = z.infer<typeof furniture>;
export type SignContent = z.infer<typeof sign>;
export type ShopFrontContent = z.infer<typeof shopFront>;
export type PosterContent = z.infer<typeof poster>;
export type DepartureContent = z.infer<typeof departure>;
