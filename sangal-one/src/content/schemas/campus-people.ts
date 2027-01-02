import { z } from 'zod';
import { text } from './basics';

/** Everybody of the scene. How they look and move is in src/world/people/seminar. */
const personId = z.enum(['sales', 'lecturer', 'jakob', 'student1', 'student2', 'student3']);
const point = z.strictObject({ x: z.number(), z: z.number() });
/** Metres along the building and across it, from the origin of the stage. */
const spot = z.strictObject({ along: z.number(), across: z.number() });

/** Where the scene plays. Another room is another stage for the same people. */
const stage = z.strictObject({
  /** Tile of the city that the stage stands on. */
  tile: z.string().regex(/^-?\d+,-?\d+$/, 'must be a tile such as 0,-2'),
  /** Height of the floor above the sea level of the game. */
  floor: z.number(),
  origin: point,
  direction: point,
  /** From here it is measured whether the player is near. */
  middle: spot,
  lectern: spot,
  screen: spot,
  projector: spot,
  screenText: z.strictObject({ title: text, input: text }),
  /** `facing` 0 looks away from the building, to the audience. */
  places: z.record(personId, spot.extend({ facing: z.number() })),
});

const person = z.strictObject({
  id: personId,
  /** Main roles take turns, the others only talk when somebody stands next to them. */
  isMainRole: z.boolean(),
  /** How far the voice is heard, in metres. */
  voiceRange: z.number().positive(),
  /** Nobody walks through this circle. */
  radius: z.number().positive(),
  /** Left out on weak devices. */
  onlyWithDetail: z.boolean().optional(),
  lines: z.array(z.strictObject({ voice: z.string().regex(/^\w+$/), text })).min(1),
});

export const campusPeople = z.strictObject({ stage, people: z.array(person).min(1) });

export type CampusPeopleContent = z.infer<typeof campusPeople>;
export type CampusStage = z.infer<typeof stage>;
export type CampusPerson = z.infer<typeof person>;
export type CampusPersonId = z.infer<typeof personId>;
