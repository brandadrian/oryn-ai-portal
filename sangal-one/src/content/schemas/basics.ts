import { z } from 'zod';

export const text = z.string();
export const color = z.string().regex(/^#[0-9a-f]{6}$/, 'must be a colour such as #a1b2c3');
export const keyLetter = z.string().regex(/^[A-Z]$/, 'must be one capital letter');
export const pair = z.tuple([z.number(), z.number()]);
export const triple = z.tuple([z.number(), z.number(), z.number()]);
