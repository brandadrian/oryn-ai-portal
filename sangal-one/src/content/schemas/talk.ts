import { z } from 'zod';
import { text } from './basics';

/** A line with the sounds that the voice of the figure makes when no recording exists. */
const sounded = z.object({ text, sound: z.string() });

export const talk = z.object({
  /** Pipo, the cheerful rescue-flight fan. */
  pipo: z.object({
    hello: sounded,
    cheer: sounded,
    chat: z.array(sounded.extend({ gesture: z.enum(['zeigen', 'hüpfen', 'foto', 'lauschen']) })),
    watch: z.array(sounded),
  }),
  /** The player's figure: what it says when hit by a punch, when it grumbles and when it greets. */
  hero: z.object({ ouch: z.array(text), grumble: z.array(text), hello: z.array(text) }),
});

export type TalkContent = z.infer<typeof talk>;
