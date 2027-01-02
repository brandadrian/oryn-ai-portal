// Drei Weieren: the Glace at the Milchhüsli, and plants and animals per area
import { z } from 'zod';
import { color, keyLetter, pair, text } from './basics';

const flavour = z.strictObject({ key: keyLetter, text: text, color: color });

const treeKind = z.strictObject({
  /** A hanging crown falls in long twigs to the ground */
  form: z.enum(['round', 'hanging']),
  /** Colour of the leaves */
  leaf: color,
  trunk: color,
  /** Radius of the crown by the height of the tree, because the measured radius ends at 5.5 m */
  spread: z.number().positive(),
  /** Height, 1 is as measured */
  height: z.number().positive(),
  /** Free trunk below the crown in metres */
  clear: z.number(),
});

const thicket = z.strictObject({
  /** The bushes follow the shore between these two places */
  from: pair,
  to: pair,
  /** Lowest and highest bush in metres */
  height: pair,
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
  /** Measured trees at the shore get one of these looks */
  trees: z.array(z.string()).min(1),
  /** Look of the trees below 9 m */
  smallTree: z.string(),
  thickets: z.array(thicket),
  /** Beds of reed along the shore between two places */
  reeds: z.array(z.strictObject({ from: pair, to: pair })),
  /** Leaves that float on the water */
  lilies: z.array(z.strictObject({ at: pair, radius: z.number().positive(), count: z.int().positive() })),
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
  /** Trees this near to the water belong to the shore, all others stay as in the rest of the city */
  shoreReach: z.number().positive(),
  treeKinds: z.record(z.string(), treeKind),
  areas: z.array(area),
});

export type DreiweierenContent = z.infer<typeof dreiweieren>;
export type KioskContent = DreiweierenContent['kiosk'];
export type NatureArea = DreiweierenContent['areas'][number];
export type TreeKind = DreiweierenContent['treeKinds'][string];
