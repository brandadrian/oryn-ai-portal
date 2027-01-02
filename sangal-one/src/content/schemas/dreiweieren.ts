// Drei Weieren: the Glace at the Milchhüsli, and plants and animals per area
import { z } from 'zod';
import { color, keyLetter, pair, text } from './basics';

const flavour = z.strictObject({ key: keyLetter, text: text, color: color });

const treeKind = z.strictObject({
  /** Colour of the leaves */
  leaf: color,
  trunk: color,
  /** Width and height of the crown, 1 is as measured */
  width: z.number().positive(),
  height: z.number().positive(),
});

const animal = z.strictObject({
  kind: z.enum(['duck']),
  count: z.int().positive(),
  /** Middle and radius of the water or ground it stays on */
  at: pair,
  radius: z.number().positive(),
});

const area = z.strictObject({
  name: text,
  at: pair,
  radius: z.number().positive(),
  /** Measured trees of the area get one of these looks */
  trees: z.array(z.string()).min(1),
  bushes: z.strictObject({ color: color, at: z.array(pair) }),
  /** Reeds stand on the shore nearest to these places */
  reeds: z.array(pair),
  animals: z.array(animal),
  meadow: z.strictObject({
    /** Greens of the patches and blades */
    greens: z.array(color).min(2),
    flowers: z.array(color),
    /** Height of the blades in metres */
    height: z.number().positive(),
  }),
});

export const dreiweieren = z.strictObject({
  kiosk: z.strictObject({
    name: text,
    sign: text,
    question: text,
    flavours: z.array(flavour).min(1),
    sellerLine: text,
    /** Place of the house and its direction in radians */
    at: pair,
    turn: z.number(),
  }),
  treeKinds: z.record(z.string(), treeKind),
  areas: z.array(area),
});

export type DreiweierenContent = z.infer<typeof dreiweieren>;
export type KioskContent = DreiweierenContent['kiosk'];
export type NatureArea = DreiweierenContent['areas'][number];
export type TreeKind = DreiweierenContent['treeKinds'][string];
