// Squares, fountains and houses of the eastern old town that are drawn by hand
import { z } from 'zod';
import { pair, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');
const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');

/** Middle of something on the ground and its turn around the upright axis */
const placeOnGround = z.strictObject({ x: z.number(), z: z.number(), turn: z.number() });
export type PlaceOnGround = z.infer<typeof placeOnGround>;

const bearSquare = z.strictObject({
  compassRose: z.strictObject({ x: z.number(), z: z.number(), radius: metres }),
  bear: placeOnGround,
  /** Curved benches on a circle around the rose, each from one angle to another */
  benches: z.strictObject({ radius: metres, arcs: z.array(pair) }),
});
export type BearSquare = z.infer<typeof bearSquare>;

const stMangen = z.strictObject({ houseId, weathercock: placeOnGround });
export type StMangen = z.infer<typeof stMangen>;

const ubsPalace = z.strictObject({
  houseId,
  /** Corners of the railing on top of the tower */
  towerCorners: z.array(pair).min(3),
});
export type UbsPalace = z.infer<typeof ubsPalace>;

/** Pieces in front of the walls of a street: between two values of x and near the line z = -slope·x - offset */
const wallStrip = z.strictObject({
  area: z.strictObject({
    fromX: z.number(),
    toX: z.number(),
    slope: z.number(),
    offset: z.number(),
    reach: metres,
  }),
  /** Smallest distance between two pieces */
  apart: metres,
});
export type WallStrip = z.infer<typeof wallStrip>;

export const oldTownLandmarks = z.strictObject({
  source: text,
  bearSquare,
  broderFountain: placeOnGround,
  gallusFountain: placeOnGround,
  wiboradaFountain: placeOnGround,
  stMangen,
  ubsPalace,
  businessHouse: z.strictObject({ houseId }),
  /** The portal is on the short wall whose middle is nearest to doorX */
  textileMuseum: z.strictObject({ houseId, doorX: z.number() }),
  flags: wallStrip,
  lanterns: wallStrip,
});
export type OldTownLandmarksContent = z.infer<typeof oldTownLandmarks>;
