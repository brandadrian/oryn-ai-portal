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

const spot = z.strictObject({ at: pair, hasJetty: z.literal(true).optional() });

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
