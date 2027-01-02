// Houses of the old town that are described by hand, one file per quarter. The key is the number of the building in OpenStreetMap
import { z } from 'zod';
import { color, text } from './basics';
import { house } from './houses';

const oldTownHouse = house.extend({
  /** Left out where the invented style gives the stone and the distance between windows */
  stone: color.optional(),
  axis: house.shape.axis.optional(),
  /** Windows that stand close together, 1 keeps single windows even if the invented style has groups */
  group: z.int().min(1, 'must be 1 or more').optional(),
  /** Round arches in the ground floor: how many at most and the colour of their stones */
  arches: z.tuple([z.int().positive('must be a whole number above 0'), color]).optional(),
});

export const oldTownHouses = z.strictObject({
  source: text,
  houses: z.record(
    z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap'),
    oldTownHouse,
  ),
});

export type OldTownHouseContent = z.infer<typeof oldTownHouse>;
export type OldTownHousesContent = z.infer<typeof oldTownHouses>;
