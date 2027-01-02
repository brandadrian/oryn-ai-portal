// Streets around the stadium as on the aerial photo. All places in metres of the game: east, south
import { z } from 'zod';
import { pair, text } from './basics';

const line = z.array(pair).min(2);

const area = z.strictObject({
  kind: z.enum(['asphalt', 'paving', 'concrete', 'walk', 'grass', 'gravel', 'stones', 'red']),
  outline: z.array(pair).min(3),
  /** Width of the pavement around it */
  walk: z.number().positive().optional(),
});

const mark = z.strictObject({
  color: z.enum(['white', 'yellow', 'kerb']),
  width: z.number().positive(),
  points: line,
  /** Length of a stroke and of the gap behind it, left out for a solid line */
  dash: pair.optional(),
});

const arrow = z.strictObject({
  /** Middle of the arrow */
  at: pair,
  toward: pair,
  /** Also allows this turn */
  turn: z.enum(['left', 'right']).optional(),
});

/** The same stroke several times at equal distances: crossings, chevrons, parking bays */
const bars = z.strictObject({
  color: z.enum(['white', 'yellow']),
  from: pair,
  to: pair,
  count: z.int().min(2),
  /** One stroke around its place */
  shape: line,
  width: z.number().positive(),
});

const barrier = z.strictObject({ kind: z.enum(['hedge', 'wall', 'rail']), points: line });

export const stadiumStreets = z.strictObject({
  source: text,
  /** Later ones cover earlier ones */
  areas: z.array(area),
  lines: z.array(mark),
  arrows: z.array(arrow),
  bars: z.array(bars),
  barriers: z.array(barrier),
});

export type StadiumStreetsContent = z.infer<typeof stadiumStreets>;
