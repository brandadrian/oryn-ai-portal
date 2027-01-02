// Paving of the lanes in the eastern old town, drawn over the measured ground
import { z } from 'zod';
import { pair, text } from './basics';

const metres = z.number().positive('must be a length in metres above 0');

const lane = z.strictObject({
  /** From the middle line to each edge */
  halfWidth: metres,
  /** Middle line, east and south in metres */
  points: z.array(pair).min(2, 'must have at least two points'),
});
export type PavedLane = z.infer<typeof lane>;

export const oldTownPaving = z.strictObject({
  source: text,
  /** Light rows of granite, in the order they are drawn */
  lanes: z.array(lane),
  /** Band of asphalt, drawn last */
  asphalt: z.strictObject({ lane, pictureLength: metres }),
});
export type OldTownPavingContent = z.infer<typeof oldTownPaving>;
