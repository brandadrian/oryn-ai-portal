import { z } from 'zod';
import { text, color, pair } from './basics';

const goods = z.enum([
  'books',
  'clothes',
  'coffee',
  'cosmetics',
  'empty',
  'eyewear',
  'gifts',
  'jewellery',
  'outdoor',
  'pastry',
  'phones',
  'shoes',
  'sports',
]);

export const multergasse = z.strictObject({
  source: text,
  axis: z.array(pair),
  reachOfStreet: z.number(),
  reachOfHouse: z.record(z.string(), z.number()),
  asphalt: z.strictObject({
    fromPoint: z.number(),
    toPoint: z.number(),
    halfWidth: z.number(),
    color: color,
    gutterOffset: z.number(),
    gutterWidth: z.number(),
    gutterColor: color,
  }),
  nameSigns: z.array(
    z.strictObject({ x: z.number(), z: z.number(), height: z.number(), letterHeight: z.number() }),
  ),
  streetPlates: z.array(z.strictObject({ houseId: text, along: z.number(), height: z.number() })),
  balconies: z.array(
    z.strictObject({ houseId: text, along: z.number(), floor: z.number(), width: z.number() }),
  ),
  brickPanels: z.array(z.strictObject({ houseId: text, color: color, columns: z.number() })),
  lettering: z.array(
    z.strictObject({
      houseId: text,
      text: text,
      along: z.number(),
      height: z.number(),
      width: z.number(),
      letterHeight: z.number(),
      color: color,
      textColor: color,
      font: z.enum(['sans', 'script', 'serif']),
    }),
  ),
  props: z.array(
    z.strictObject({
      type: z.enum(['bench', 'bin', 'board', 'clothesRail', 'planter', 'poster', 'shoeRack', 'table']),
      houseId: text,
      along: z.number(),
      out: z.number(),
      text: text.optional(),
      color: color.optional(),
      textColor: color.optional(),
    }),
  ),
  fronts: z.array(
    z.strictObject({
      houseId: text,
      height: z.number(),
      style: z.enum(['arches', 'glass']),
      wallColor: color,
      frameColor: color,
      plinthHeight: z.number(),
      bayWidth: z.number(),
      doorBay: z.union([z.int().min(0), z.array(z.int().min(0))]).optional(),
      shops: z.array(
        z.strictObject({
          name: text,
          sign: text,
          signColor: color,
          textColor: color,
          font: z.enum(['sans', 'script', 'serif']),
          goods,
          hangingSign: z
            .strictObject({
              text: text,
              color: color,
              textColor: color,
              font: z.enum(['sans', 'script', 'serif']),
              width: z.number(),
              height: z.number(),
            })
            .nullable(),
          awningColor: color.nullable(),
          share: z.number().optional(),
        }),
      ),
      plinthColor: color,
      archColor: color.optional(),
      sideShop: z
        .strictObject({
          name: text,
          sign: text,
          signColor: color,
          textColor: color,
          font: z.enum(['sans', 'script', 'serif']),
          goods,
          hangingSign: z.strictObject({
            text: text,
            color: color,
            textColor: color,
            font: z.enum(['sans', 'script', 'serif']),
            width: z.number(),
            height: z.number(),
          }),
          awningColor: z.null(),
        })
        .optional(),
    }),
  ),
});

export type MultergasseContent = z.infer<typeof multergasse>;
