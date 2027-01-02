import { z } from 'zod';
import { text } from './basics';

export const voices = z.record(z.string(), text);

export type VoicesContent = z.infer<typeof voices>;
