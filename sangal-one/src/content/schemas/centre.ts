// Edge of the inner city: Hotel Einstein with the congress house, new building of the Kantonsschule am Burggraben
import { z } from 'zod';
import { color, pair, text } from './basics';
import { districtHouses } from './district-houses';

const lettering = z.strictObject({ text, color, font: text });
const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');

export const centre = z.strictObject({
  source: text,
  houses: districtHouses,
  hotel: z.strictObject({
    tile: text,
    /** Front to the street: from, to, foot and eave in metres */
    front: z.strictObject({ from: pair, to: pair, base: z.number(), eave: z.number() }),
    name: lettering,
    gable: lettering,
    /** Supports of the canopy: along the front and out of it */
    supports: z.array(pair),
    flags: z.array(color),
    geraniums: z.array(color),
  }),
  congress: z.strictObject({ tile: text, houseId, sign: lettering, signedWallLength: z.number() }),
  school: z.strictObject({ tile: text, houseId, accent: color }),
});

export type CentreContent = z.infer<typeof centre>;
