// Oberer Graben: rows of houses, shops, crossings, signals and the small park
import { z } from 'zod';
import { color, pair, text, triple } from './basics';

const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');
const axes = z.number().int().positive('must be a number of windows above 0');
/** Numbers of the windows or doors, counted from the left */
const places = z.array(z.number().int().nonnegative());

/** One wall of a row of 1840, found by the middle x, z of the measured wall */
const rowWall = z.strictObject({
  x: z.number(),
  z: z.number(),
  axes,
  dormers: z.number().int().nonnegative(),
  doors: places.optional(),
  /** Windows with closed shutters */
  shut: places.optional(),
  /** Place of the balcony as a share of the width */
  balcony: z.number().optional(),
  /** Down pipe, in metres right of the middle */
  pipe: z.number().optional(),
});

const streetRow = rowWall.extend({ wall: z.enum(['white', 'cream']), shutter: color, sign: text.optional() });
export type StreetRow = z.infer<typeof streetRow>;
export type RowWall = z.infer<typeof rowWall>;

const neighbor = rowWall.extend({ houseId, shutter: color.nullable() });
export type Neighbor = z.infer<typeof neighbor>;

const shop = z.strictObject({ text, z: z.number(), board: color, ink: color });
export type GrabenShop = z.infer<typeof shop>;

export const graben = z.strictObject({
  source: text,
  houses: z.strictObject({
    seeger: houseId,
    rows: houseId,
    tagblatt: houseId,
    union: houseId,
    flowerMarket: houseId,
    office: houseId,
    acrossPark: houseId,
  }),
  streetRows: z.array(streetRow),
  grabenRows: z.array(rowWall),
  neighbors: z.array(neighbor),
  unionShops: z.array(shop.extend({ window: z.number().int().nonnegative() })),
  officeShops: z.array(shop),
  asphaltOutline: z.array(pair).min(3),
  /** Crossings from x, z to u, v */
  zebras: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])),
  /** Traffic lights: x, z and turn */
  signals: z.array(triple),
  blueSigns: z.array(z.strictObject({ text, x: z.number(), z: z.number(), turn: z.number() })),
  flowerBed: z.array(pair).min(3),
  /** Benches: x, z and turn */
  benches: z.array(triple),
});
export type GrabenContent = z.infer<typeof graben>;
