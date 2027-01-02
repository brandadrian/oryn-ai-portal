import { z } from 'zod';
import { color, pair, text } from './basics';
import { houseLook, spot } from './place-basics';

const hall = z.strictObject({ house: text, color, signs: z.number().int().nonnegative() });

/** Distance along a wall or behind it, from and to, in metres */
const span = pair;

/** Hall of the Olma over the motorway. Its roof is measured from the wall of the foyer. */
const exhibitionHall = z.strictObject({
  at: spot,
  house: text,
  /** Start of the long wall of the foyer */
  foyerFrom: pair,
  /** Walls with the name */
  signsFrom: z.array(pair),
  bayM: z.number().positive(),
  pierM: z.number().positive(),
  baseM: z.number().positive(),
  colors: z.strictObject({ pier: color, panel: color, ring: color, roof: color, strip: color, edge: color }),
  roof: z.strictObject({
    edges: z.array(span),
    strip: span,
    units: span,
    solarRows: z.array(span),
    solarAlong: span,
    solarFields: z.number().int().positive(),
  }),
});
export type ExhibitionHallContent = z.infer<typeof exhibitionHall>;

/** Museum with a front of tall columns. Heights are absolute, distances before the front in metres. */
const cultureMuseum = z.strictObject({
  at: spot,
  house: text,
  /** Start of the entrance front */
  frontFrom: pair,
  columns: z.strictObject({
    count: z.number().int().min(2),
    stepM: z.number().positive(),
    widthM: z.number().positive(),
  }),
  /** White fields beside the columns, and where their windows stand */
  wings: z.strictObject({
    fromM: z.number().positive(),
    toM: z.number().positive(),
    windowM: z.number().positive(),
  }),
  heights: z.strictObject({
    terrace: z.number(),
    floor: z.number(),
    lowerWindow: z.number(),
    upperWindow: z.number(),
    beam: z.number(),
  }),
  terrace: z.strictObject({
    halfLengthM: z.number().positive(),
    depthM: z.number().positive(),
    lowerStairsM: z.number().positive(),
    upperStairsM: z.number().positive(),
    steps: z.number().int().positive(),
    lampsM: z.number().positive(),
  }),
  /** Distance between the windows of the other walls */
  axisM: z.number().positive(),
  colors: z.strictObject({
    plaster: color,
    stone: color,
    base: color,
    door: color,
    gutter: color,
    iron: color,
  }),
});
export type CultureMuseumContent = z.infer<typeof cultureMuseum>;

/** Painted ground: an area, or a path if it has a width */
const ground = z.strictObject({
  note: text,
  color,
  widthM: z.number().positive().optional(),
  points: z.array(pair).min(2),
});
export type GroundContent = z.infer<typeof ground>;

const youngTree = z.strictObject({
  ...spot.shape,
  heightM: z.number().positive(),
  crownM: z.number().positive(),
});
export type YoungTreeContent = z.infer<typeof youngTree>;

const ward = z.strictObject({
  house: text,
  color: color.optional(),
  floorM: z.number().positive().optional(),
  parapetM: z.number().positive().optional(),
  windowM: z.number().positive().optional(),
  depthM: z.number().positive().optional(),
  hasCorners: z.boolean().optional(),
});

export const landmarks = z.strictObject({
  source: text,
  houseLooks: z.array(houseLook),
  labels: z.strictObject({
    olma: text,
    museum: text,
    tonhalle: text,
    hospital: text,
    exhibitionHall: text,
    cultureMuseum: text,
  }),
  /** Round benches on the forecourt of the university */
  benches: z.array(spot),
  /** Halls of the Olma, `at` decides the tile */
  halls: z.array(z.strictObject({ at: spot, halls: z.array(hall) })),
  exhibitionHall,
  cultureMuseum,
  grounds: z.array(ground),
  youngTrees: z.array(youngTree),
  /** Buildings of the cantonal hospital, per tile */
  hospital: z.array(
    z.strictObject({ at: spot, houses: z.array(ward), cross: text.optional(), entrance: text.optional() }),
  ),
  kirchhofer: z.strictObject({
    house: text,
    walls: z.array(z.strictObject({ from: pair, to: pair, bays: z.number().int().positive() })).length(3),
    /** Steep slate below the set back top floor: lower corner x, z and upper corner x, y, z */
    slateSlope: z.array(z.strictObject({ foot: pair, head: z.tuple([z.number(), z.number(), z.number()]) })),
  }),
  tonhalle: z.strictObject({ house: text }),
});
export type LandmarksContent = z.infer<typeof landmarks>;
