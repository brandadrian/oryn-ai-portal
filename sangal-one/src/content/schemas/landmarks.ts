import { z } from 'zod';
import { color, pair, text } from './basics';
import { houseLook, spot } from './place-basics';

const hallNumber = z.enum(['hall2', 'hall3', 'hall4', 'hall5', 'hall7', 'hall9']);

const hall = z.strictObject({
  house: text,
  color,
  signs: z.number().int().nonnegative(),
  /** Number beside each sign, the longest wall first. The last one repeats. */
  numbers: z.array(hallNumber).min(1),
});

/** Absolute place, x, height, z */
const place = z.tuple([z.number(), z.number(), z.number()]);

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
  /** Ends of the entrance front, the left one first */
  frontFrom: pair,
  frontTo: pair,
  /** Start of the east side, which has columns too */
  eastFrom: pair,
  /** Dormers towards the courtyard: middle of their foot, and where they look */
  dormers: z.array(z.strictObject({ spot: place, turn: z.number() })),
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

/** What lies on the measured roof of a hall, seen from above */
const roof = z.strictObject({
  note: text,
  at: spot,
  fields: z.array(
    z.strictObject({
      surface: z.enum(['solar', 'planted']),
      color,
      /** Counter-clockwise from above */
      corners: z.tuple([place, place, place, place]),
    }),
  ),
  lights: z.array(
    z.strictObject({
      color,
      /** Width, height and depth */
      size: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
      turn: z.number(),
      spots: z.array(place),
    }),
  ),
});
export type RoofContent = z.infer<typeof roof>;

/** Open arena with rows of steps. Heights are absolute. */
const arena = z.strictObject({
  at: spot,
  house: text,
  /** Edge of the sand and, corner by corner, the rim behind it */
  inner: z.array(pair).min(4),
  outer: z.array(pair).min(4),
  sandY: z.number(),
  rimY: z.number(),
  /** Reaches below the lowest ground around it */
  footY: z.number(),
  rows: z.number().int().positive(),
  /** Share of the depth that the steps take, the rest is the walk behind them */
  stepsShare: z.number().positive().max(1),
  /** The rows step back at both ends */
  endTreadM: z.number().positive(),
  rim: z.strictObject({
    wallM: z.number().positive(),
    thickM: z.number().positive(),
    mastM: z.number().positive(),
  }),
  colors: z.strictObject({ tread: color, riser: color, wall: color, mast: color }),
});
export type ArenaContent = z.infer<typeof arena>;

/** Low building of the former Voliere */
const aviary = z.strictObject({
  at: spot,
  house: text,
  baseM: z.number().positive(),
  postM: z.number().positive(),
  colors: z.strictObject({ wall: color, frame: color, edge: color }),
});
export type AviaryContent = z.infer<typeof aviary>;

/** The same part of the kit at several places: x, height of its middle above the ground, z */
const prop = z.strictObject({
  note: text,
  kind: z.enum(['part', 'laub', 'kugel', 'museumShaft']),
  color,
  size: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  turn: z.number(),
  /** Radius that nobody can enter */
  solidM: z.number().positive().optional(),
  spots: z.array(place).min(1),
});
export type PropContent = z.infer<typeof prop>;

/** Bench with a back, `turn` shows where one looks */
const parkBench = z.strictObject({ ...spot.shape, turn: z.number() });
export type ParkBenchContent = z.infer<typeof parkBench>;

const footbridge = z.strictObject({
  from: pair,
  to: pair,
  halfWidthM: z.number().positive(),
  height: z.number(),
});

const lamp = z.strictObject({ ...spot.shape, heightM: z.number().positive(), turn: z.number(), color });
export type LampContent = z.infer<typeof lamp>;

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
    hall2: text,
    hall3: text,
    hall4: text,
    hall5: text,
    hall7: text,
    hall9: text,
  }),
  /** Round benches on the forecourt of the university */
  benches: z.array(spot),
  /** Halls of the Olma, `at` decides the tile */
  halls: z.array(z.strictObject({ at: spot, halls: z.array(hall) })),
  /** Solar panels, planted fields and lights on the roofs of the Olma */
  roofs: z.array(roof),
  arena,
  lamps: z.array(lamp),
  aviary,
  /** Things in the park and around the museums */
  props: z.array(prop),
  parkBenches: z.array(parkBench),
  footbridges: z.array(footbridge),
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
