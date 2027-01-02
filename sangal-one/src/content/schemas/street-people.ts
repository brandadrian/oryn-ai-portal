import { z } from 'zod';
import { keyLetter, text } from './basics';

const answer = z.strictObject({ key: keyLetter, text });
/** A line with the sounds of the made-up voice that speaks when no recording exists. */
const sounded = z.strictObject({ text, sound: text });

export const streetPeople = z.strictObject({
  /** Where Pipo stands and which way he looks; his lines are in talk.json. */
  pipo: z.strictObject({
    places: z.array(z.strictObject({ x: z.number(), z: z.number(), facing: z.number() })),
  }),
  /** The man who asks for a franc: he only comes inside this area. */
  askingMan: z.strictObject({
    area: z.strictObject({ minX: z.number(), maxX: z.number(), minZ: z.number(), maxZ: z.number() }),
    question: z.strictObject({ label: text, yes: answer, no: answer }),
    lines: z.strictObject({ ask: sounded, thanks: sounded, refused: sounded }),
  }),
});

export type StreetPeopleContent = z.infer<typeof streetPeople>;
