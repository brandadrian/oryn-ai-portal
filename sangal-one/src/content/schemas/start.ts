import { z } from 'zod';
import { text } from './basics';

const character = z.strictObject({ name: text, text });

export const start = z.strictObject({
  lead: text,
  /**
   * `name` is a hotspot, `text` says what there is to find. `turn` moves the picture behind the player to the
   * right, in degrees from the view of the hotspot, so that nothing stands in front of the camera.
   */
  places: z.array(z.strictObject({ name: text, text, turn: z.number().min(-180).max(180) })).min(1),
  /** The figures to choose from, in the order of the start screen */
  characters: z.strictObject({ saba: character, ueli: character }),
});

export type StartContent = z.infer<typeof start>;
