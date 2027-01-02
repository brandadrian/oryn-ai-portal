import { z } from 'zod';
import { color, pair, text } from './basics';

const vehicleType = z.strictObject({
  name: text,
  len: z.number(),
  wid: z.number(),
  hgt: z.number(),
  wb: z.number(),
  acc: z.number(),
  top: z.number(),
  turn: z.number(),
  bite: z.number(),
  quick: z.number(),
  grip: z.number(),
  brake: z.number(),
  cam: z.number(),
  tone: z.number(),
  /** 1 car, 2 van, 4 bus: which lanes a vehicle fits through */
  bit: z.union([z.literal(1), z.literal(2), z.literal(4)]),
  /** Length of the front part of an articulated bus */
  front: z.number().optional(),
  /** Parts behind the joints: [length, joint to axle] */
  tails: z.array(pair).optional(),
  /** Fastest speed in traffic in metres per second, where it is slower than the other vehicles */
  cruise: z.number().optional(),
  /** A bicycle of the traffic (FR-124): no engine, rings a bell once instead of honking, not boarded */
  pedals: z.boolean().optional(),
});

const busLook = z.strictObject({
  w: z.number(),
  low: z.number(),
  belt: z.number(),
  /** Bands from bottom to top: [height, inset, colour or null for the windows] */
  sec: z.array(z.union([pair, z.tuple([z.number(), z.number(), color.nullable()])])),
  nose: z.array(z.number()),
  dome: color,
  frame: color,
});

export const roadVehicles = z.strictObject({
  source: text,
  types: z.record(z.string(), vehicleType),
  busLookOf: z.record(z.string(), z.enum(['hess', 'man', 'post'])),
  ownCar: z.strictObject({ type: text, paint: color, plate: z.number() }),
  carPaints: z.array(color).min(1),
  vanPaints: z.array(color).min(1),
  plates: z.strictObject({
    count: z.number(),
    cantons: z.array(z.enum(['SG', 'TG', 'AR'])).min(1),
    numbers: z.record(z.enum(['SG', 'TG', 'AR']), z.strictObject({ first: z.number(), step: z.number() })),
  }),
  busColors: z.strictObject({ red: color, black: color, white: color, grey: color, yellow: color }),
  busLooks: z.strictObject({ hess: busLook, man: busLook, post: busLook }),
});

export type RoadVehiclesContent = z.infer<typeof roadVehicles>;
export type VehicleTypeContent = z.infer<typeof vehicleType>;
export type BusLookContent = z.infer<typeof busLook>;
