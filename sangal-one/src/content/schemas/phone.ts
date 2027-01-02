import { z } from 'zod';
import { color, text } from './basics';

const visit = z.strictObject({
  arrival: text,
  chat: z.array(text).min(1),
  farewell: text,
  staySeconds: z.number().positive(),
  speed: z.number().positive(),
  stopDistance: z.number().positive(),
  /** What the visitor hands over on arrival. */
  brings: z.enum(['bratwurst']).optional(),
  isAngry: z.boolean().optional(),
});

const reply = z.strictObject({
  say: text,
  answer: text,
  comes: z.boolean(),
  /** Only if this answer leads to another visit than the usual one of the contact. */
  visit: visit.optional(),
});

const portrait = z.strictObject({
  background: color,
  skin: color,
  hair: color,
  top: color,
  hat: z.enum(['none', 'cap', 'bun']),
  hatColor: color,
  glasses: z.boolean(),
});

const contact = z.strictObject({
  id: z.enum(['pipo', 'sales', 'breu', 'trudi']),
  name: text,
  role: text,
  portrait,
  greeting: text,
  replies: z.array(reply).min(1).max(3),
  alreadyHere: text,
  busy: text,
  visit,
});

const job = z.strictObject({ id: text, title: text, from: text, description: text });

export const phone = z.strictObject({
  labels: z.strictObject({
    open: text,
    close: text,
    back: text,
    contacts: text,
    jobs: text,
    noJobs: text,
    ringing: text,
    talking: text,
    hangUp: text,
    onTheWay: text,
    noSignal: text,
  }),
  contacts: z.array(contact).min(1).max(9),
  jobs: z.array(job),
});

export type PhoneContent = z.infer<typeof phone>;
export type Contact = z.infer<typeof contact>;
export type ContactId = Contact['id'];
export type PortraitLook = z.infer<typeof portrait>;
export type PhoneReply = z.infer<typeof reply>;
export type VisitSettings = z.infer<typeof visit>;
