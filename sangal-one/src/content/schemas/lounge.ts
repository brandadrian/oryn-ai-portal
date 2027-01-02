// Red square (Stadtlounge) in the Bleicheli: red rubber floor over streets and furniture, lamps on ropes, houses of Raiffeisen
import { z } from 'zod';
import { color, pair, text, triple } from './basics';
import { districtHouses } from './district-houses';

const outline = z.array(pair);
const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');
/** Bump on a seat: x, z, height and radius */
const bump = z.tuple([z.number(), z.number(), z.number(), z.number()]);
const capsule = z.strictObject({
  from: pair,
  to: pair,
  /** Half widths at the start and the end, sometimes in the middle */
  widths: z.union([pair, triple]),
  height: z.number(),
  bumps: z.array(bump),
  /** Radius of the obstacles along it */
  obstacle: z.number(),
});
const block = z.strictObject({ from: pair, to: pair, width: z.number(), height: z.number() });
const board = z.strictObject({
  at: pair,
  turn: z.number(),
  size: pair,
  /** Height of its upper edge */
  top: z.number(),
  title: text,
  lines: z.array(text).optional(),
  note: text.optional(),
});
const tables = z.strictObject({
  turn: z.number(),
  color,
  /** x, z and whether it has a parasol */
  tables: z.array(z.tuple([z.number(), z.number(), z.boolean()])),
});

export const lounge = z.strictObject({
  source: text,
  tile: text,
  hiddenHouses: z.array(houseId),
  houses: districtHouses,
  square: outline,
  yard: outline,
  garden: outline,
  /** Middle line of the street through the garden */
  roadway: outline,
  /** More red floor that is not part of the square */
  extraFloors: z.array(outline),
  markings: z.array(
    z.strictObject({ sign: z.enum(['bicycle', 'car']), at: pair, size: pair, turn: z.number() }),
  ),
  /** Yellow stripes across the street: middle, direction, distance, number, size of a stripe */
  crossing: z.strictObject({
    at: pair,
    step: pair,
    spacing: z.number(),
    count: z.int().positive(),
    size: pair,
    turn: z.number(),
  }),
  fountain: z.strictObject({
    outline,
    height: z.number(),
    bumps: z.array(bump),
    obstacles: z.array(triple),
    /** Jet of water from the northern bump: start and distance to where it lands */
    jet: z.strictObject({ from: pair, reach: pair }),
  }),
  loungersAtFountain: z.array(capsule),
  /** Curved sofa: its line and its cross section, backwards and up */
  sofa: z.strictObject({ curve: outline, profile: outline }),
  table: z.strictObject({ at: pair, turn: z.number() }),
  chairs: z.array(capsule),
  benches: z.array(block),
  yardChairs: z.array(capsule),
  wallBenches: z.array(block),
  vase: z.strictObject({ at: pair, lift: z.number() }),
  car: z.strictObject({ at: pair, turn: z.number() }),
  trees: z.array(z.strictObject({ at: pair, height: z.number(), raised: z.number().optional() })),
  lights: z.array(z.strictObject({ at: pair, height: z.number(), size: z.number() })),
  posterColumn: pair,
  posterWords: z.array(text).length(8),
  squareSign: board,
  infoBoard: board,
  bicycleBoard: board,
  bollards: z.array(pair),
  bins: z.array(pair),
  /** Yellow box at the garden street */
  crate: z.strictObject({ at: pair, turn: z.number() }),
  gardenTables: tables,
  whiteTables: tables,
  buildings: z.strictObject({
    metal: houseId,
    clinker: houseId,
    tower: houseId,
    bank: houseId,
    seventies: houseId,
    bankSign: text,
    /** Along the third wall of the bank: from and to */
    bankGate: pair,
  }),
});

export type LoungeContent = z.infer<typeof lounge>;
