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
]);

/** Painted ground: either an outline in the world or a strip along the tracks (from, to, near side, far side) */
const groundPaint = z.union([
  z.strictObject({ kind: groundKind, outline: z.array(pair) }),
  z.strictObject({ kind: groundKind, strip: z.tuple([z.number(), z.number(), z.number(), z.number()]) }),
]);

/** Foot of the slope, begin of the flat top and the heights along the tracks: along, foot, top */
const slab = z.strictObject({
  foot: z.number(),
  level: z.number(),
  profile: z.array(z.tuple([z.number(), z.number(), z.number()])).min(2),
});

/** Turned around: the front looks to the building */
const turned = { turned: z.boolean().optional() };

const platformThing = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.enum(['bench', 'bin', 'poster', 'ticketMachine', 'loudspeaker']),
    at: pair,
    ...turned,
  }),
  z.strictObject({ kind: z.literal('sector'), at: pair, ...turned, letter: z.string().regex(/^[A-F]$/) }),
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
    ticketMachine: text,
    /** Raised letters on the station building and on the town hall, capitals of `raised-letters.ts` */
    operator: text,
    townHall: text,
    /** Info stele on the square: its title and places around it */
    stele: z.strictObject({ title: text, places: z.array(text).length(4) }),
    /** What goes into the four parts of a bin */
    bins: z.tuple([text, text, text, text]),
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
  /** Platform along the building: edge across the tracks, guide lines for the blind, slabs as in PlatformSlab */
  platform: z.strictObject({ across: z.number(), guides: z.array(z.number()), slabs: z.array(slab).min(1) }),
  /** Platforms between two tracks, see PlatformIsland */
  islands: z.array(
    z.strictObject({
      near: z.number(),
      far: z.number(),
      middle: pair,
      guides: z.array(z.number()),
      profile: z.array(pair).min(2),
      gaps: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])),
    }),
  ),
  /** Signals beside the tracks; they face this direction along them */
  signals: z.array(z.strictObject({ at: pair, faces: z.union([z.literal(-1), z.literal(1)]) })),
  /** Bus stops with their glass roofs along the tracks; people wait on this side across them */
  busStops: z.array(
    z.strictObject({
      from: z.number(),
      to: z.number(),
      across: z.number(),
      side: z.union([z.literal(-1), z.literal(1)]),
      letter: z.string().regex(/^[A-F]$/),
      /** Kerbs of the bus lines that stop here, east and south in metres */
      kerbs: z.array(pair).min(1),
    }),
  ),
  /** What stands on the square; turned around it looks away from the tracks */
  squareThings: z.array(
    z.strictObject({ kind: z.enum(['bench', 'litter', 'lamp', 'stele', 'stall']), at: pair, ...turned }),
  ),
  /** What stands or hangs on the raised platforms: along and across the tracks */
  platformThings: z.array(platformThing),
  /** Strips where people wait, with their number on a PC and on a phone */
  waiting: z.array(
    z.strictObject({
      from: z.number(),
      to: z.number(),
      near: z.number(),
      far: z.number(),
      pc: z.int().min(0),
      phone: z.int().min(0),
      /** They wait for the track on the side of the building */
      turned: z.boolean().optional(),
    }),
  ),
  trains: z.array(
    z.strictObject({
      from: z.number(),
      across: z.number(),
      /** Plain look, until the models are loaded */
      stock: z.enum(['intercity', 'copper', 'regional']),
      width: metres,
      height: metres,
      /** From the rear to the front of the train; look is an entry of models.json */
      cars: z
        .array(
          z.strictObject({
            look: text,
            length: metres,
            isTurned: z.boolean().optional(),
            hasPantograph: z.boolean().optional(),
          }),
        )
        .min(1),
    }),
  ),
  /** Articulated buses that wait on the square: place of the rear, line and destination of buses.json */
  buses: z.array(z.strictObject({ from: z.number(), across: z.number(), line: text, destination: text })),
  /** What is drawn on which tile, and the middle of its fine details */
  tiles: z.record(text, z.strictObject({ centre: pair, parts: z.array(partName) })),
  hiddenHouses: z.array(houseId),
  houses: districtHouses,
  /** Houses of the surroundings, only if no other place has described them */
  housesIfFree: districtHouses,
});

export type StationContent = z.infer<typeof station>;
export type PlatformThing = z.infer<typeof platformThing>;
export type StationPart = z.infer<typeof partName>;
export type GroundKind = z.infer<typeof groundKind>;
