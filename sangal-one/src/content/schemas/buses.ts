import { z } from 'zod';
import { text } from './basics';

const colour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'must be a colour such as #a1b2c3');

export const buses = z.strictObject({
  source: text,
  /** Seconds between two departures of one line and direction */
  headwaySeconds: z.number().int().min(300),
  stops: z.array(z.strictObject({ name: text, x: z.number(), z: z.number() })),
  /** Path: first point and then steps in metres */
  lines: z.array(
    z.strictObject({
      ref: text,
      destination: text,
      colour,
      stops: z.array(z.number()),
      path: z.array(z.number()),
    }),
  ),
  texts: z.strictObject({
    service: text,
    /** On a departure board: a departure at once, and a board without any */
    boardNow: text,
    boardEmpty: text,
    nextStop: text,
    atStop: text,
    terminus: text,
    detour: text,
    asksToGetOff: text,
    /** With {ref} and {destination} */
    continuesAs: text,
    ride: text,
    rideIn: text,
    stops: text,
    noRoom: text,
    left: text,
    turns: text,
    turnsAs: text,
    helpRiding: text,
    helpOutside: text,
    helpFront: text,
    helpNear: text,
    buttonLook: text,
    buttonRide: text,
    buttonDrive: text,
  }),
  /** Which lines a kind of bus serves */
  kinds: z.strictObject({
    doppel: z.array(text),
    gelenk: z.array(text),
    bus: z.array(text),
    post: z.array(text),
  }),
});

export type BusesContent = z.infer<typeof buses>;
