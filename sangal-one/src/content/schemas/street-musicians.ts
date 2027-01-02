import { z } from 'zod';
import { color, text } from './basics';

/** A note is `F#4/2`: name, octave, length in sixteenths. `r/4` is a rest. Bars are separated by `|`. */
const notes = z
  .string()
  .regex(/^(\s*(\||([A-G]#?\d|r)\/\d+))+\s*$/, 'must be notes such as "A4/4 r/2 | F#4/2"');
/** One chord per bar, such as `D` or `A7`; `D,A` changes in the middle of the bar. */
const chords = z.string().regex(/^\s*([A-G]#?m?7?(,[A-G]#?m?7?)?|-)(\s+([A-G]#?m?7?(,[A-G]#?m?7?)?|-))*\s*$/);

const tune = z.strictObject({
  title: text,
  /** Sixteenths per minute. */
  speed: z.number().positive(),
  /** How often the tune is played before the pause. */
  times: z.number().int().positive(),
  melody: notes,
  /** Chords of the bass and the other hand, for instruments that play them. */
  chords: chords.optional(),
  /** The tap of his foot: length of the groups of a bar in sixteenths, such as `4,4,6`. */
  taps: z
    .string()
    .regex(/^\d+(,\d+)*$/)
    .optional(),
  source: text,
});

const musician = z.strictObject({
  name: text,
  /** The Örgeli is played sitting, the clarinet standing. */
  instrument: z.enum(['oergeli', 'clarinet']),
  x: z.number(),
  z: z.number(),
  /** 0 looks south (+z). */
  facing: z.number(),
  look: z.strictObject({
    shirt: color,
    waistcoat: color.optional(),
    trousers: color,
    hat: color,
    hair: color.optional(),
    beard: color,
    instrument: color,
  }),
  tunes: z.array(tune).min(1),
  pauseSeconds: z.number().nonnegative(),
  /** Passers-by who listen: place relative to the musician, to his left (x) and in front of him (z). */
  listeners: z.array(
    z.strictObject({ x: z.number(), z: z.number(), shirt: color, trousers: color, hair: color }),
  ),
  lines: z.strictObject({ near: text, tuneEnd: text }),
});

export const streetMusicians = z.array(musician);

export type StreetMusiciansContent = z.infer<typeof streetMusicians>;
export type MusicianContent = StreetMusiciansContent[number];
export type TuneContent = MusicianContent['tunes'][number];
