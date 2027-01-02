// The south: Drei Weieren with the wooden baths, St. Georgen with the Herz-Jesu church, upper station of the Mühleggbahn
import { z } from 'zod';
import { color, pair, text, triple } from './basics';

const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');
const tileKey = z.string().regex(/^-?\d+,-?\d+$/, 'must be the key of a tile such as 3,6');
const floors = z.int().positive('must be a whole number of floors');

/** Look of a house of the quarter, in the names of the quarter builder */
const houseLook = z.strictObject({
  wall: color,
  roof: color,
  shutter: color.optional(),
  floors: floors.optional(),
  kind: z.enum(['town', 'timber']).optional(),
  /** Timber framing */
  beam: color.optional(),
  /** Walls covered with shingles */
  shingle: z.literal(true).optional(),
});

const spot = z.strictObject({ at: pair });
const placed = { at: pair, turn: z.number() };

/** Things at the ponds, all places in metres of the city */
const ponds = z.strictObject({
  source: text,
  /** Diving boards: foot of the stand, a place in front of the board, height in metres */
  boards: z.array(z.strictObject({ at: pair, toward: pair, height: z.number().positive() })),
  /** Low walls in the water that can be walked on */
  walls: z.array(z.strictObject({ from: pair, to: pair, width: z.number().positive() })),
  /** Wooden decks: middle, direction, length and width */
  decks: z.array(z.strictObject({ ...placed, size: pair })),
  /** Ropes with floats, each of them in one tile */
  floats: z.array(z.array(pair).min(2)),
  slides: z.array(z.strictObject({ at: pair, toward: pair })),
  playgrounds: z.array(z.strictObject(placed)),
  /** Paved walks along the shore */
  promenades: z.array(z.strictObject({ line: z.array(pair).min(2), width: z.number().positive() })),
});

export const south = z.strictObject({
  source: text,
  /** Measured houses that are drawn by hand instead */
  hiddenHouses: z.array(houseId),
  houseLooks: z.record(houseId, houseLook),
  bathing: z.strictObject({
    /** Bathing spots near the shore by tile */
    spots: z.record(tileKey, z.array(spot)),
    towelColors: z.array(color),
    /** Lawns for lying in the sun: middle and radius */
    meadows: z.array(triple),
  }),
  ponds: ponds,
  village: z.strictObject({
    middle: pair,
    radius: z.number().positive(),
    tiles: z.array(tileKey),
    /** One of them is chosen for every house near the church */
    styles: z.array(houseLook),
  }),
  signs: z.strictObject({
    changingRooms: text,
    firstAid: text,
    womenBath: text,
    street: text,
    station: text,
    departures: text,
    communityBath: z.tuple([text, text]),
    built: z.tuple([text, text]),
    kiosk: z.tuple([text, text]),
  }),
});

export type SouthContent = z.infer<typeof south>;
export type SouthBathingContent = SouthContent['bathing'];
export type HouseLookContent = z.infer<typeof houseLook>;
export type PondThings = SouthContent['ponds'];
