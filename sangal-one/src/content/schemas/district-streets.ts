import { z } from 'zod';
import { text } from './basics';

export const districtStreets = z.object({
  source: text,
  ownGround: z.array(
    z.object({ place: text, box: z.tuple([z.number(), z.number(), z.number(), z.number()]) }),
  ),
});

export type DistrictStreetsContent = z.infer<typeof districtStreets>;
