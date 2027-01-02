// Station St. Gallen with its square: station building, arrival hall, platforms, trains, post office, town hall, college, roundhouse
import { z } from 'zod';
import { color, pair, text } from './basics';
import { districtHouses } from './district-houses';

const metres = z.number().positive('must be a length in metres above 0');
const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');
const lettering = z.strictObject({ text, color, font: text });
const groundKind = z.enum(['asphalt', 'slab', 'joint', 'perron', 'bed']);
const partName = z.enum([
  'mainBuilding',
  'arrivalHall',
  'townHall',
  'squareHouses',
  'platforms',
  'overhead',
  'trains',
  'square',
  'college',
  'annex',
  'postOffice',
  'roundhouse',
  'cornerHouse',
]);

/** Painted ground: either an outline in the world or a strip along the tracks (from, to, near side, far side) */
const groundPaint = z.union([
  z.strictObject({ kind: groundKind, outline: z.array(pair) }),
  z.strictObject({ kind: groundKind, strip: z.tuple([z.number(), z.number(), z.number(), z.number()]) }),
]);

export const station = z.strictObject({
  source: text,
  /** Grid of the tracks: origin at the east corner of the station building, direction along the tracks to the north-east */
  axes: z.strictObject({ origin: pair, along: pair }),
  /** Mouths of the underpasses, nothing stands there */
  openings: z.array(z.strictObject({ from: pair, to: pair, width: metres })),
  groundColors: z.record(groundKind, color),
  /** Station square in front of the post office, with its joints */
  plaza: z.array(pair),
  groundPaint: z.array(groundPaint),
  labels: z.strictObject({
    stationName: z.strictObject({ text, color, textColor: color }),
    hall: lettering,
    annex: lettering,
    postOffice: lettering,
    roundhouse: lettering,
    track: text,
    posterTitle: text,
    timetable: text,
    departures: z.array(z.strictObject({ line: text, time: text, to: text })),
  }),
  /** Buildings that are drawn by hand instead of the measured house */
  buildings: z.strictObject({
    main: houseId,
    postOffice: houseId,
    townHall: houseId,
    college: houseId,
    roundhouse: houseId,
  }),
  /** Sandstone house with a round corner and a dome, on the measured walls */
  cornerHouse: z.strictObject({
    id: houseId,
    /** Round corner: middle, radius, angles from east towards south, foot and top above zero */
    rotunda: z.strictObject({
      x: z.number(),
      z: z.number(),
      radius: metres,
      from: z.number(),
      to: z.number(),
      foot: z.number(),
      top: z.number(),
    }),
    roof: color,
    dome: color,
    bronze: color,
    doorSign: z.strictObject({ text, color, textColor: color }),
    railway: lettering,
    restaurant: lettering,
  }),
  /** Commercial houses with piers through all floors */
  pierHouses: z.array(
    z.strictObject({
      id: houseId,
      wall: color,
      pier: color,
      panel: color.optional(),
      hasAwnings: z.boolean().optional(),
      /** Number of the picture of shop windows */
      shopWindow: z.int().min(0).optional(),
      sign: lettering.optional(),
    }),
  ),
  /** Post-war houses with a grid of windows and a flat roof */
  gridHouses: z.array(
    z.strictObject({
      id: houseId,
      wall: z.enum(['plaster', 'concrete']),
      axis: metres,
      hasBands: z.boolean().optional(),
      fascia: color,
      sign: lettering,
      top: lettering,
    }),
  ),
  /** Edges of the platforms along the tracks; side is where the track lies */
  platforms: z.array(
    z.strictObject({
      from: z.number(),
      to: z.number(),
      across: z.number(),
      side: z.union([z.literal(-1), z.literal(1)]),
    }),
  ),
  trains: z.array(
    z.strictObject({
      from: z.number(),
      carLength: metres,
      cars: z.int().positive(),
      across: z.number(),
      stock: z.enum(['intercity', 'regional']),
      width: metres,
      height: metres,
    }),
  ),
  /** What is drawn on which tile, and the middle of its fine details */
  tiles: z.record(text, z.strictObject({ centre: pair, parts: z.array(partName) })),
  hiddenHouses: z.array(houseId),
  houses: districtHouses,
  /** Houses of the surroundings, only if no other place has described them */
  housesIfFree: districtHouses,
});

export type StationContent = z.infer<typeof station>;
export type StationPart = z.infer<typeof partName>;
export type GroundKind = z.infer<typeof groundKind>;
