import { z } from 'zod';
import { text } from './basics';

const midiNote = z.number().int().min(0).max(127);
const pitchClass = z.number().int().min(0).max(11);
/** Notes such as `f#5/2`: name, octave and length in steps. `r` rests, `C:` in front gives the bar to the clarinet. */
const barOfNotes = z
  .string()
  .regex(/^(C:)?([a-g][#b]?\d|r)(\/\d)?( ([a-g][#b]?\d|r)(\/\d)?)*$/, 'not a bar of notes');

const general = {
  name: text,
  mood: text,
  bpm: z.number().positive(),
  volume: z.number().positive().optional(),
  stepsPerBar: z.number().int().positive(),
  stepsPerBeat: z.number().int().positive(),
  /** Delay of every second step as a share of its length. */
  swing: z.number().optional(),
};

/** The game makes up a new tune every sixteen bars. */
export const improvisedStation = z.strictObject({
  ...general,
  style: z.enum(['house', 'lofi', 'laendler', 'synthwave', 'rock']),
  melody: z.strictObject({
    density: z.number().min(0).max(1),
    root: midiNote,
    scale: z.array(pitchClass).min(1),
  }),
  chords: z.array(z.array(midiNote).min(3)).min(1),
  /** Chord of each of eight bars. Without it the chords take turns. */
  form: z.array(z.number().int().min(0)).length(8).optional(),
});

const songSection = z
  .strictObject({
    chords: text,
    bars: z.array(barOfNotes).min(1),
    /** Bars that sound different when the section is repeated, by their index. */
    repeat: z.record(z.string().regex(/^\d$/), barOfNotes).optional(),
  })
  .refine(({ chords, bars }) => chords.split(' ').length === bars.length, 'one chord per bar is needed');

/** A composed piece, played over and over in changing keys. */
const songStation = z.strictObject({
  ...general,
  style: z.enum(['brass', 'polka']),
  song: z.strictObject({
    /** Tones on which the second voice may land. */
    scale: z.array(pitchClass).min(1),
    order: z.array(text).min(1),
    chords: z.record(text, z.strictObject({ root: pitchClass, steps: z.array(pitchClass).min(3) })),
    sections: z.record(text, songSection),
  }),
});

export const radio = z.strictObject({
  key: text,
  texts: z.strictObject({ on: text, off: text }),
  stations: z.array(z.discriminatedUnion('style', [improvisedStation, songStation])).min(1),
});

export type RadioContent = z.infer<typeof radio>;
export type Station = RadioContent['stations'][number];
export type ImprovisedStation = z.infer<typeof improvisedStation>;
export type SongStation = z.infer<typeof songStation>;
export type SongContent = SongStation['song'];
