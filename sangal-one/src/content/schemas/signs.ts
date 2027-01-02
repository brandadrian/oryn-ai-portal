// Signs with directions and names of streets. Places are metres east and south
import { z } from 'zod';
import { pair, text } from './basics';

const board = z.strictObject({
  /** Name in `destinations` */
  to: text,
  /** Next point on the way there, written by tools/build_signs.py. The arrow points to it */
  via: pair,
});

const panel = z.strictObject({
  /** Blue for main roads, green for the motorway, white for places in the town */
  kind: z.enum(['main', 'motorway', 'local']),
  lines: z.array(text),
  /** White field below the destinations */
  extra: z.array(text).optional(),
  /** Number of the main road */
  route: text.optional(),
});

export const signs = z
  .strictObject({
    source: text,
    destinations: z.record(text, pair),
    posts: z.array(z.strictObject({ at: pair, boards: z.array(board).min(1) })),
    /** Bridges of signs over the lanes, `heading` is the direction in which one drives */
    gantries: z.array(z.strictObject({ at: pair, heading: pair, panels: z.array(panel).min(1) })),
    /** Names of streets; they are put on the nearest wall */
    plates: z.array(
      z.strictObject({
        at: pair,
        text,
        /** Written by tools/build_street_names.py and replaced by it */
        auto: z.boolean().optional(),
        /** Metres above the ground, if the usual height is taken by something else */
        up: z.number().positive().optional(),
        /** Plate below the name that tells who is meant */
        note: z.strictObject({ title: text, dates: text, lines: z.array(text).min(1) }).optional(),
      }),
    ),
  })
  .refine(
    ({ destinations, posts }) => posts.every(({ boards }) => boards.every(({ to }) => to in destinations)),
    'every board needs a destination of the list',
  );

export type SignsContent = z.infer<typeof signs>;
export type Gantry = SignsContent['gantries'][number];
export type Panel = Gantry['panels'][number];
