// Houses outside the old town that are described by hand. The key is the number of the building in OpenStreetMap
import { z } from 'zod';
import { color, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');
const floors = z.int().positive('must be a whole number of floors');

const oriel = z.strictObject({
  at: z.number().min(-0.5).max(0.5),
  width: metres,
  floors,
  body: color,
  trim: color,
  /** Picture, its ground and its ink */
  panel: z.tuple([text, color, color]),
  roof: z.enum(['hip', 'bell', 'balcony', 'flat']),
  roofColor: color,
});

/** What is missing is taken from the invented style of the quarter. `null` takes away what the style would add. */
export const districtHouse = z.strictObject({
  /** Plaster */
  color: color.optional(),
  /** Sills and cornices */
  stone: color.optional(),
  roofColor: color.optional(),
  kind: z.enum(['town', 'city', 'timber', 'plain']).optional(),
  /** Style that the house was modelled on */
  looksLike: z.enum(['town', 'city']).optional(),
  /** Distance between two windows */
  axis: metres.optional(),
  windowWidth: metres.optional(),
  windowHeight: metres.optional(),
  /** Windows that stand close together, 1 for single windows */
  group: z.int().min(1).optional(),
  floors: floors.optional(),
  /** Described by hand, so nothing is invented */
  isOwn: z.boolean().optional(),
  hasShop: z.boolean().optional(),
  shops: z.array(text).nullable().optional(),
  shutter: color.nullable().optional(),
  signColor: color.optional(),
  signText: color.optional(),
  /** Small roofs above the windows */
  hasHoods: z.boolean().optional(),
  oriel: oriel.optional(),
});

export const districtHouses = z.record(
  z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap'),
  districtHouse,
);

export type DistrictHouseContent = z.infer<typeof districtHouse>;
export type DistrictHousesContent = z.infer<typeof districtHouses>;
