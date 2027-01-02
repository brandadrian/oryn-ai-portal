import { z } from 'zod';
import { text } from './basics';

/** Pipo at the start of every game. `caption` is the subtitle of the radio call. */
export const pipoGreeting = z.strictObject({ text, voice: text, sound: text, caption: text });

export type PipoGreetingContent = z.infer<typeof pipoGreeting>;
