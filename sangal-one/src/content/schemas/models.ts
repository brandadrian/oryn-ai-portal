import { z } from 'zod';
import { text } from './basics';

const lookIds = z.array(text).min(1);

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
  looks: z.array(
    z.object({
      id: text,
      model: text,
      picture: file('webp'),
      /** Says which part every place of the picture belongs to, so that each person has colours of their own. */
      parts: file('webp').optional(),
      /** An older person with grey hair */
      isGrey: z.boolean().optional(),
    }),
  ),
  /** Passers-by near the player get one of these looks, by the kind of their simple figure. */
  people: z
    .object({
      looks: z.object({ man: lookIds, woman: lookIds }),
    })
    .optional(),
  /** The figures of the player as models (FR-125). A year without them keeps the simple figures. */
  players: z
    .record(
      z.string(),
      z.object({
        look: text,
        /** Where the eyes of the model are: distance from the middle, height and depth in metres */
        eyes: z.object({ x: z.number(), y: z.number(), z: z.number() }),
      }),
    )
    .optional(),
});

export type ModelsContent = z.infer<typeof models>;
