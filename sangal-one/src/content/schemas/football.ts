import { z } from 'zod';
import { text } from './basics';

const place = z.strictObject({ x: z.number(), z: z.number() });
const person = z.enum(['keeper', 'passer']);
const line = z.strictObject({ by: person, text });
const answer = z.strictObject({ key: z.string().regex(/^[A-Z]$/), text });
const lines = z.array(line).min(1);

export const football = z.strictObject({
  /** Middle of the goal line in the city and the direction out of the goal, 0 south, a quarter turn east. */
  goal: z.strictObject({ x: z.number(), z: z.number(), facing: z.number() }),
  /** Metres from the middle of the goal line: z into the field, x along the line. */
  passer: place,
  /** From here the player shoots */
  shotFrom: place,
  spareBalls: z.array(place).min(1).max(8),
  cones: z.array(place),
  names: z.strictObject({ keeper: text, passer: text }),
  question: z.strictObject({ label: text, yes: answer, no: answer }),
  /** Texts of the fixed view */
  shooting: z.strictObject({
    help: text,
    stop: text,
    done: text,
    results: z.strictObject({ goal: text, save: text, post: text, miss: text }),
  }),
  note: text,
  lines: z.strictObject({
    greeting: lines,
    passToPlayer: lines,
    save: lines,
    goal: lines,
    post: lines,
    miss: lines,
    waiting: lines,
  }),
});

export type FootballContent = z.infer<typeof football>;
export type TrainingPerson = z.infer<typeof person>;
export type TrainingLine = z.infer<typeof line>;
export type TrainingOccasion = keyof FootballContent['lines'];
