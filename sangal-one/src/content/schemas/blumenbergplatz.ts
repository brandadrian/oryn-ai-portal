// Blumenbergplatz: crossing with lanes, markings and islands, traffic lights, signposts, bus stop, trolley wires, walls, rail cut and the houses around
import { z } from 'zod';
import { color, pair, text } from './basics';

const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');
const metres = z.number().positive('must be a length in metres above 0');
const count = z.int().positive('must be a whole number above 0');
const outline = z.array(pair);
const paint = z.enum(['white', 'yellow', 'blue']);
/** Direction as a unit vector x, z */
const facing = pair;
const placed = z.strictObject({ at: pair, facing });

/** Corners of a wall that are also part of an outline. `from` leaves out the first corners, `shift` moves them. */
const wallCorners = z.strictObject({
  wall: z.enum(['mainRoad', 'railCut']),
  edge: z.enum(['top', 'foot']),
  from: z.int().nonnegative().optional(),
  reversed: z.boolean().optional(),
  shift: pair.optional(),
});

const level = z.enum(['patch', 'sidewalk']);
const pavement = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('area'),
    material: z.enum(['patch', 'sidewalk', 'concrete']),
    level,
    /** Metres above the level */ raise: z.number().optional(),
    outline,
  }),
  /** Pavement to the left of the kerb line, with a light kerb stone */
  z.strictObject({ kind: z.literal('kerb'), line: outline, width: metres }),
]);

const line = z.strictObject({
  kind: z.literal('line'),
  points: outline,
  width: metres,
  paint,
  /** Stroke and gap in metres */ dash: pair.optional(),
  /** Two lines beside each other, moved by each offset across */
  twin: z.strictObject({ offsets: pair, across: pair }).optional(),
});
const marking = z.discriminatedUnion('kind', [
  line,
  z.strictObject({
    kind: z.literal('crossing'),
    from: pair,
    to: pair,
    count,
    direction: facing,
    length: metres,
  }),
  z.strictObject({
    kind: z.literal('teeth'),
    from: pair,
    to: pair,
    count,
    paint,
    side: z.number().optional(),
  }),
  z.strictObject({
    kind: z.literal('arrow'),
    tail: pair,
    tip: pair,
    turns: z.enum(['left', 'straight-right']).optional(),
  }),
  z.strictObject({
    kind: z.literal('hatch'),
    left: z.tuple([pair, pair]),
    right: z.tuple([pair, pair]),
    count,
  }),
  z.strictObject({
    kind: z.literal('word'),
    word: z.enum(['bus', 'velo', 'dreissig']),
    at: pair,
    direction: facing,
    size: pair,
  }),
  z.strictObject({ kind: z.literal('checkerboard'), at: pair }),
  z.strictObject({ kind: z.literal('zigzag'), start: pair, span: pair, count, width: metres, paint }),
  z.strictObject({
    kind: z.literal('bays'),
    start: pair,
    span: pair,
    count,
    stroke: pair,
    width: metres,
    paint,
  }),
  z.strictObject({ kind: z.literal('ladder'), from: pair, to: pair, count }),
  z.strictObject({
    kind: z.literal('crosses'),
    x: z.number(),
    rows: z.array(z.number()),
    width: metres,
    paint,
  }),
  z.strictObject({ kind: z.literal('fields'), from: pair, to: pair, count, stroke: pair }),
]);

const island = z.union([
  z.strictObject({ outline }),
  z.strictObject({ oval: z.strictObject({ at: pair, radii: pair, turn: z.number() }) }),
]);

const board = z.strictObject({
  lines: z.array(text).min(1).max(2),
  ground: color,
  ink: color,
  arrow: z.enum(['left', 'right', 'ahead']),
});

export const blumenbergplatz = z.strictObject({
  source: text,
  /** Wall between the main road and the Unterer Graben, top at the street and foot below */
  mainRoadWall: z.strictObject({
    top: outline,
    foot: outline,
    /** Stairs down to the Unterer Graben, the height taken at the top and at the foot */
    stairs: z.strictObject({ from: pair, to: pair, topAt: pair, footAt: pair }),
  }),
  /** Axes of the rail cut: along the tracks and across them */
  railCut: z.strictObject({
    origin: pair,
    along: facing,
    across: facing,
    /** Small house with a red roof beside the portal */
    hut: z.strictObject({ at: pair, groundAt: pair, turn: z.number() }),
  }),
  asphalt: z.array(z.array(z.union([pair, wallCorners]))),
  pavement: z.array(pavement),
  grass: z.array(outline),
  markings: z.array(marking),
  islands: z.array(island),
  trafficLights: z.array(
    placed.extend({
      signal: z.enum(['red', 'green', 'walk']),
      /** Second head for people on foot */ walk: facing.optional(),
      /** Arm over the lane to its end */ arm: pair.optional(),
    }),
  ),
  islandPosts: z.array(placed),
  giveWaySigns: z.array(placed),
  roundSigns: z.array(placed.extend({ ring: color, inner: color })),
  signposts: z.array(
    placed.extend({ height: metres, width: metres, shift: z.number().optional(), boards: z.array(board) }),
  ),
  streetSigns: z.strictObject({
    color,
    textColor: color,
    signs: z.array(placed.extend({ text })),
  }),
  trolleyWire: z.strictObject({ route: outline, spans: z.array(z.tuple([pair, pair])) }),
  busStop: z.strictObject({
    name: text,
    color,
    textColor: color,
    groundAt: pair,
    shelters: z.array(z.tuple([pair, pair])),
    signAt: pair,
    ticketMachine: pair,
  }),
  cabinets: z.array(
    z.strictObject({ at: pair, size: z.tuple([metres, metres, metres]), color, turn: z.number().optional() }),
  ),
  hydrant: pair,
  bollards: z.array(pair),
  wasteColumn: pair,
  houses: z.strictObject({
    palace: z.strictObject({ houseId, sign: text, upright: text, lantern: pair }),
    longBuilding: z.strictObject({
      houseId,
      signs: z.array(z.strictObject({ text, color, textColor: color, along: pair })),
    }),
    terrace: z.strictObject({ houseId, sign: z.strictObject({ text, color, textColor: color }) }),
    lowerGraben: z.strictObject({
      houseId,
      towers: z.array(z.strictObject({ at: pair, radius: metres })),
    }),
    restaurant: z.strictObject({ houseId, sign: text }),
  }),
  gardenFence: z.tuple([pair, pair]),
});

export type BlumenbergplatzContent = z.infer<typeof blumenbergplatz>;
export type WallCorners = z.infer<typeof wallCorners>;
export type Marking = z.infer<typeof marking>;
export type Pavement = z.infer<typeof pavement>;
