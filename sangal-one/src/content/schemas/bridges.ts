// Bridges of the districts. The file is written by tools/build_decks.py, change the tool and not the file
import { z } from 'zod';
import { pair, text, triple } from './basics';

const bridge = z.strictObject({
  /** Kind of way as in OpenStreetMap, or rail */
  kind: z.enum([
    'motorway',
    'trunk',
    'primary',
    'secondary',
    'tertiary',
    'residential',
    'unclassified',
    'living_street',
    'service',
    'pedestrian',
    'footway',
    'path',
    'track',
    'cycleway',
    'rail',
    'steps',
  ]),
  name: text,
  /** Left out for plain concrete */
  style: z.enum(['arch', 'stone', 'viaduct', 'truss']).optional(),
  halfWidth: z.number().positive(),
  thickness: z.number().positive(),
  hasRoof: z.boolean().optional(),
  hasCentreLine: z.boolean().optional(),
  /** Lies beside another bridge that carries the piers */
  isBeside: z.boolean().optional(),
  /** East, south and height of every corner */
  line: z.array(triple).min(2, 'needs at least two places'),
  /** One number per piece of the line: 0 none, 1 left, 2 right, 3 both */
  railings: z.array(z.int().min(0).max(3)),
  /** East, south, height of the ground and of the bridge, direction */
  piers: z.array(z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()])),
  /** Left and right edge of everything that the piers carry */
  reach: pair,
});

export const bridges = z.strictObject({ source: text, bridges: z.array(bridge) });

export type BridgeContent = z.infer<typeof bridge>;
export type BridgesContent = z.infer<typeof bridges>;
