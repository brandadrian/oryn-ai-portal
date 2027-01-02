// Invented posters and where they hang. A new one needs no program code, see docs/guides/poster.md
import { z } from 'zod';
import { color, pair, text, triple } from './basics';

const poster = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/, 'must be small letters, digits and hyphens'),
  title: text.min(1).max(16, 'has room for 16 letters'),
  /** Small text at the bottom */
  lines: z.array(text.max(30, 'has room for 30 letters')).max(2, 'has room for two lines'),
  background: color,
  /** Colour of all letters */
  ink: color,
  /** The picture, painted one over the other: outlines as in SVG on a sheet of 300 x 430 */
  shapes: z
    .array(
      z.strictObject({
        path: z.string().regex(/^M[MLHVCSQTAZmlhvcsqtaz0-9 ,.-]*$/, 'must be an SVG path that starts with M'),
        color,
      }),
    )
    .min(1, 'needs a picture'),
});

export const posters = z
  .strictObject({
    source: text,
    posters: z.array(poster),
    /** Round columns: metres east and south, and the three posters around them */
    columns: z.array(z.strictObject({ at: pair, posters: z.tuple([text, text, text]) })),
    /** Upright panels: east, south and direction in radians, with the front and the back */
    panels: z.array(z.strictObject({ at: triple, posters: z.tuple([text, text]) })),
  })
  .superRefine((content, context) => {
    const ids = content.posters.map(({ id }) => id);
    ids.forEach((id, i) => {
      if (ids.indexOf(id) !== i)
        context.addIssue({ code: 'custom', path: ['posters', i, 'id'], message: `${id} exists twice` });
    });
    for (const place of ['columns', 'panels'] as const)
      content[place].forEach(({ posters: shown }, i) => {
        for (const id of shown)
          if (!ids.includes(id))
            context.addIssue({
              code: 'custom',
              path: [place, i, 'posters'],
              message: `names the unknown poster ${id}`,
            });
      });
  });

export type PostersContent = z.infer<typeof posters>;
export type PosterContent = PostersContent['posters'][number];
