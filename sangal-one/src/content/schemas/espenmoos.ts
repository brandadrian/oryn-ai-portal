import { z } from 'zod';
import { pair, text, triple } from './basics';
import { houseLook } from './place-basics';

const metres = z.number().positive('must be a length in metres above 0');
const pitchName = z.enum(['lawn', 'artificial']);

const pitch = z.strictObject({
  name: pitchName,
  centre: pair,
  /** Direction of the long side, length 1 */
  axis: pair,
  width: metres,
  height: metres,
  /** Green around the lines */
  border: metres,
  /** Ground, stripes and, for real grass, spots */
  colors: z.array(text).min(2).max(3),
});

export const espenmoos = z.strictObject({
  source: text,
  houseLooks: z.array(houseLook),
  stand: z.strictObject({
    /** Front corner and direction of the front edge */
    frontEdge: pair,
    direction: pair,
    length: metres,
    floor: z.number(),
    /** Along the front, height of the eaves */
    frontHeights: z.array(pair),
    /** Outline at the back: x, z, height */
    backOutline: z.array(triple),
  }),
  pitches: z.tuple([pitch, pitch]),
  floodlights: z.array(
    z.strictObject({ x: z.number(), z: z.number(), height: metres, pitch: pitchName, rows: z.int() }),
  ),
  scoreboard: z.strictObject({ home: text, away: text, score: text }),
});
export type EspenmoosContent = z.infer<typeof espenmoos>;
export type PitchContent = EspenmoosContent['pitches'][number];
