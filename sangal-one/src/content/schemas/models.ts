import { z } from 'zod';
import { text } from './basics';

/** A path below `public/`. Every year has its own folder, so nothing of another year is loaded. */
const file = (ending: string) =>
  z
    .string()
    .regex(
      new RegExp(`^assets/models/\\d{4}/[a-z0-9/-]+\\.${ending}$`),
      `must be a .${ending} file below assets/models/<year>/`,
    );

export const models = z.object({
  /** Shapes, made by the scripts in tools/models/. */
  models: z.array(z.object({ id: text, file: file('glb') })),
  /** A look is a shape with one picture on it. A new look of a known shape is only a new entry and a picture. */
  looks: z.array(z.object({ id: text, model: text, picture: file('webp') })),
});

export type ModelsContent = z.infer<typeof models>;
