import { z } from 'zod';
import { text } from './basics';

const id = z.string().regex(/^[a-z][a-zA-Z0-9]*$/);
const count = z.number().int().positive();

const place = z.strictObject({
  name: text,
  /** Where the signpost stands */
  x: z.number(),
  z: z.number(),
  /** Where «Direkt hin» puts the player. The angle is the one of the player, 0 looks north. */
  direct: z.strictObject({ x: z.number(), z: z.number(), angle: z.number() }),
});

/** `place` is where the signpost points, `hint` is the sentence on the screen. */
const base = z.strictObject({ id, hint: text, place: id });

const step = z.discriminatedUnion('type', [
  /** Done within `radius` metres of the place */
  base.extend({ type: z.literal('goTo'), radius: z.number().positive() }),
  /** Done after `goal` hits. After `tries` the next round begins, the hits stay. */
  base.extend({
    type: z.literal('miniGame'),
    /** Name of a short game that is connected with the missions, so far only `football` */
    game: id,
    tries: count,
    goal: count,
    /** Shown while playing, with {hits}, {tries} and {of} */
    score: text,
  }),
]);

const mission = z.strictObject({
  id,
  title: text,
  from: text,
  task: text,
  steps: z.array(step).min(1),
  completion: text,
});

export const missions = z
  .strictObject({
    labels: z.strictObject({
      open: text,
      running: text,
      done: text,
      start: text,
      again: text,
      stop: text,
      question: text,
      direct: text,
      walk: text,
    }),
    places: z.record(id, place),
    missions: z.array(mission),
  })
  .refine(
    ({ places, missions: all }) => all.every(({ steps }) => steps.every((entry) => entry.place in places)),
    { error: 'A step leads to an unknown place' },
  );

export type MissionsContent = z.infer<typeof missions>;
export type Mission = z.infer<typeof mission>;
export type MissionStep = z.infer<typeof step>;
export type MissionPlace = z.infer<typeof place>;
