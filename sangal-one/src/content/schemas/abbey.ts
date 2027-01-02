// Places of the abbey quarter that are built by hand: cathedral, St. Laurenzen and the cloister
import { z } from 'zod';
import { text } from './basics';

const houseId = z.string().regex(/^\d+$/, 'must be the number of a building in OpenStreetMap');

/** Frame of a building part: x and z of its middle on the ground, `turn` around the upright axis */
const abbeyPlace = z.strictObject({ x: z.number(), z: z.number(), turn: z.number() });
export type AbbeyPlace = z.infer<typeof abbeyPlace>;

/** Measured building with the frame in which it is rebuilt by hand */
const abbeyBuilding = z.strictObject({ houseId, x: z.number(), z: z.number(), turn: z.number() });
export type AbbeyBuilding = z.infer<typeof abbeyBuilding>;

export const abbey = z.strictObject({
  source: text,
  cathedral: abbeyBuilding,
  stLaurenzen: abbeyBuilding,
  /** Middle part of the Neue Pfalz */
  newPalace: abbeyPlace,
  /** Zeughausflügel, the wing of the former armoury */
  armoryWing: abbeyPlace,
  /** Stair tower at the south wing */
  stairTower: abbeyPlace,
});
export type AbbeyContent = z.infer<typeof abbey>;
