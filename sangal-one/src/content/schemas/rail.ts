import { z } from 'zod';
import { text, color, pair } from './basics';

const point = z.strictObject({ x: z.number(), z: z.number() });

export const rail = z.strictObject({
  source: text,
  /** One track per direction: first point and then steps in centimetres, kinds from a point on */
  lines: z.array(
    z.strictObject({
      id: text,
      points: z.array(z.number()),
      kinds: z.array(pair),
    }),
  ),
  stops: z.array(
    z.strictObject({
      name: text,
      x: z.number(),
      z: z.number(),
      /** 1 if the platform lies between the tracks */
      outer: z.number(),
      kind: z.number(),
    }),
  ),
  crossings: z.array(pair),
  service: z.strictObject({
    /** Lengths in metres, times in seconds, speeds in metres per second */
    train: z.strictObject({ length: z.number(), dwell: z.number(), push: z.number() }),
    speeds: z.strictObject({
      tunnel: z.number(),
      roadbed: z.number(),
      street: z.number(),
      /** Slow zone around a place in the town */
      town: z.strictObject({ x: z.number(), z: z.number(), radius: z.number(), limit: z.number() }),
      /** Slow zone west of this line */
      west: z.strictObject({ beforeX: z.number(), limit: z.number() }),
      curve: z.number(),
    }),
    unitNames: z.array(text),
    trains: z.array(z.strictObject({ ref: text, colour: color, destinations: z.tuple([text, text]) })),
    texts: z.strictObject({
      moving: text,
      lastStop: text,
      /** With {ref} and {destination} */
      ride: text,
      offNext: text,
      carryOn: text,
      noRoom: text,
      mapEnd: text,
      left: text,
      /** Help line while riding, with {view} */
      helpRiding: text,
      viewOutside: text,
      viewFront: text,
      helpBoard: text,
    }),
    lastStops: z.tuple([text, text]),
    platformSides: z.record(text, pair),
    restStop: text,
    passing: z.strictObject({ point: point, stops: z.tuple([text, text]) }),
    joins: z.array(z.strictObject({ line: text, x: z.number(), z: z.number() })),
  }),
});

export type RailContent = z.infer<typeof rail>;
