// Houses that are described by hand, one file per street. The key is the number of the building in OpenStreetMap
import { z } from 'zod';
import { color, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');
const floors = z.int().positive('must be a whole number of floors');
const place = z
  .number()
  .min(-0.5, 'must be between -0.5 (left end of the front) and 0.5 (right end)')
  .max(0.5, 'must be between -0.5 (left end of the front) and 0.5 (right end)');

const oriel = z.strictObject({
  at: place,
  width: metres,
  depth: metres.optional(),
  /** Number of floors it covers */
  floors,
  /** Floor on which it begins, 0 is the first one above the shop */
  from: z.int().min(0).optional(),
  /** Windows side by side */
  windows: z.int().positive().optional(),
  body: color,
  trim: color.optional(),
  accent: color.optional(),
  console: color.optional(),
  sash: color.optional(),
  /** Picture, its ground, its ink and sometimes the colour of the gold */
  panel: z.union([z.tuple([text, color, color]), z.tuple([text, color, color, color])], {
    error: 'must be the name of a motif and two or three colours',
  }),
  roof: z.enum(['hip', 'bell', 'balcony', 'flat']),
  roofColor: color.optional(),
  hasSpire: z.boolean().optional(),
});

export const house = z.strictObject({
  address: text.optional(),
  /** Plaster */
  color,
  /** Wall of the ground floor */
  baseColor: color.optional(),
  /** Sills and cornices */
  stone: color,
  /** Frames of the windows */
  sash: color.optional(),
  /** Shutters, left out if there are none */
  shutter: color.optional(),
  kind: z.enum(['town', 'city', 'timber', 'plain']).optional(),
  beam: color.optional(),
  /** Distance between two windows */
  axis: metres,
  windowWidth: metres.optional(),
  windowHeight: metres.optional(),
  /** Windows that stand close together */
  group: z.int().min(2, 'must be 2 or more, leave it out for single windows').optional(),
  floors: floors.optional(),
  /** Small roofs above the windows */
  hasHoods: z.boolean().optional(),
  /** Cornice below every row of windows */
  hasBands: z.boolean().optional(),
  hasMural: z.boolean().optional(),
  hasTurret: z.boolean().optional(),
  dormers: z.int().min(0).optional(),
  dormerColor: color.optional(),
  hasShop: z.boolean().optional(),
  /** Names as they are written above the windows */
  shops: z.array(text).optional(),
  signColor: color.optional(),
  signText: color.optional(),
  awning: color.optional(),
  /** Text of the board that hangs out into the street */
  plate: text.optional(),
  /** Lantern on the front */
  lamp: place.optional(),
  /** Place in the street that the main front looks at, if it is not the longest one */
  face: z.tuple([z.number(), z.number()]).optional(),
  oriel: oriel.optional(),
});

export const streetHouses = z.strictObject({
  source: text,
  houses: z.record(z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap'), house),
});

export type HouseContent = z.infer<typeof house>;
export type StreetHousesContent = z.infer<typeof streetHouses>;
