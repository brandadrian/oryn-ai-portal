// What the measured outlines of ponds do not tell
import { z } from 'zod';
import { text, triple } from './basics';

export const waters = z.strictObject({
  source: text,
  /** Ponds with a wall instead of earth: where their east end lies, how exact that is, and their height */
  stoneShores: z.array(z.strictObject({ east: z.number(), reach: z.number().positive(), level: z.number() })),
  /** East, south and radius of places where a building stands in the water */
  withoutShore: z.array(triple),
});

export type WatersContent = z.infer<typeof waters>;
