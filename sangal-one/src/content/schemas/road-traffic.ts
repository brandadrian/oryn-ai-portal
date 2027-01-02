import { z } from 'zod';
import { text } from './basics';

const limits = z.record(z.string(), z.number());

export const roadTraffic = z.strictObject({
  source: text,
  oldTown: z.strictObject({
    /** West, east, north and south edge of the street net of the old town */
    edge: z.tuple([z.number(), z.number(), z.number(), z.number()]),
    oneWay: z.array(z.number()),
    noTraffic: z.array(z.number()),
    streets: z.array(text),
    /** Living streets carry cars only north of z or west of x */
    livingStreetsBeyond: z.strictObject({ z: z.number(), x: z.number() }),
    limits: z.strictObject({ living_street: z.number(), residential: z.number(), other: z.number() }),
  }),
  districts: z.strictObject({
    limits,
    busOnlyLimit: z.number(),
    major: z.array(text),
    fastRoads: z.array(text),
    paths: z.array(text),
  }),
  /** Vehicles in traffic, one entry per vehicle, for small and big screens */
  mix: z.strictObject({ small: z.array(text), big: z.array(text) }),
  parkedCar: text,
});

export type RoadTrafficContent = z.infer<typeof roadTraffic>;
