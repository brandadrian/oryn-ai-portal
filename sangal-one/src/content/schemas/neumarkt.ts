import { z } from 'zod';
import { text, color, pair } from './basics';

export const neumarkt = z.strictObject({
  source: text,
  buildings: z.array(
    z.strictObject({
      houseId: text,
      podiumTop: z.number(),
      facade: text,
      /** Walls that the survey joined by mistake: which one, and what stands there instead */
      corrections: z
        .array(
          z.strictObject({
            from: pair,
            to: pair,
            walls: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])),
          }),
        )
        .optional(),
    }),
  ),
  /** Looks of the buildings by name */
  facades: z.record(
    text,
    z.strictObject({
      panelColor: color,
      lineColor: color,
      postColor: color,
      postWidth: z.number(),
      /** Light metal fins between the windows and lines on the panels */
      hasFins: z.boolean(),
      glassColor: color,
      groundFloorColor: color,
      frameColor: color,
      roofColor: color,
      roofBoxColor: color,
      /** Number of floors above the shops and distance of their windows */
      floors: z.int(),
      axis: z.number(),
      shopHeight: z.number(),
      segmentLength: z.number(),
      bayWidth: z.number(),
      canopyReach: z.number(),
    }),
  ),
  roofTurn: z.number(),
  roofDetails: z.array(
    z.strictObject({
      type: z.enum(['plants', 'skylight', 'ventilation']),
      x: z.number(),
      z: z.number(),
      height: z.number(),
      width: z.number(),
      depth: z.number(),
    }),
  ),
  shops: z.array(
    z.strictObject({
      name: text,
      /** Main entrance of the centre with a portal */
      isEntrance: z.literal(true).optional(),
      x: z.number(),
      z: z.number(),
      sign: text,
      signColor: color,
      textColor: color,
      font: z.enum(['sans', 'script', 'serif']),
      goods: z.enum([
        'books',
        'clothes',
        'coffee',
        'cosmetics',
        'electronics',
        'gifts',
        'groceries',
        'pastry',
        'phones',
        'shoes',
        'toys',
      ]),
    }),
  ),
  advertisingBoards: z.array(
    z.strictObject({
      x: z.number(),
      z: z.number(),
      height: z.number(),
      width: z.number(),
      boardHeight: z.number(),
      cells: z.array(
        z.strictObject({
          text: text,
          x: z.number(),
          y: z.number(),
          width: z.number(),
          height: z.number(),
          color: color,
          textColor: color,
          size: z.number(),
          font: z.enum(['sans', 'script', 'serif']),
        }),
      ),
    }),
  ),
  letters: z.array(
    z.strictObject({
      text: text,
      x: z.number(),
      z: z.number(),
      height: z.number(),
      width: z.number(),
      letterHeight: z.number(),
      color: color,
      font: z.enum(['sans', 'serif']),
    }),
  ),
  paving: z.strictObject({
    color: color,
    jointColor: color,
    slabSize: z.number(),
    slabAngle: z.number(),
    outline: z.array(pair),
    surroundings: z.strictObject({ color: color, outline: z.array(pair) }),
  }),
  loweredTrees: z.strictObject({ height: z.number(), width: z.number(), positions: z.array(pair) }),
  busStopMarks: z.array(z.strictObject({ from: pair, to: pair, width: z.number() })),
  props: z.array(
    z.strictObject({
      type: z.enum([
        'bicycle',
        'bin',
        'bowlPlanter',
        'cafeTable',
        'fountain',
        'letterBox',
        'lightMast',
        'parkingPavilion',
        'posterColumn',
        'slatBench',
        'stele',
        'stopPost',
      ]),
      x: z.number(),
      z: z.number(),
      turn: z.number(),
      umbrella: z.boolean().optional(),
      text: text.optional(),
      color: color.optional(),
      width: z.number().optional(),
      depth: z.number().optional(),
    }),
  ),
  hiddenHouses: z.array(text),
  /** Texts on the things of the square */
  labels: z.strictObject({ posterColumn: text, letterBox: text, parkingGarage: text, departures: text }),
});

export type NeumarktContent = z.infer<typeof neumarkt>;
