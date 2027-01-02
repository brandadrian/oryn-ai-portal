// Small things that stand on the streets: benches, bins, bollards, post boxes and stop signs. Places are metres east and south
import { z } from 'zod';
import { pair, text } from './basics';

/** Where it came from: the map, or put there by hand. The data tool only replaces entries from the map */
const from = z.enum(['osm', 'game']);
/** Direction the front faces, in radians. 0 is south, a quarter turn is east */
const turn = z.number().optional();
const standing = { at: pair, turn, from };

const thing = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('bench'),
    ...standing,
    material: z.enum(['wood', 'steel', 'black']),
    backrest: z.boolean(),
  }),
  z.strictObject({ kind: z.literal('litter-bin'), ...standing }),
  z.strictObject({ kind: z.literal('bollard'), ...standing }),
  z.strictObject({ kind: z.literal('post-box'), ...standing }),
  z.strictObject({ kind: z.literal('stop-sign'), ...standing, stop: text, lines: z.array(text).min(1) }),
]);

export const streetThings = z.strictObject({
  source: text,
  things: z.array(thing),
});

export type StreetThingsContent = z.infer<typeof streetThings>;
export type StreetThing = StreetThingsContent['things'][number];
