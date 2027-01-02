import { createBodyShapes, type BodyShapes } from '../building-kit/body-collector';

let shapes: BodyShapes | undefined;

/** The shapes of all collected bodies of the places, created once. */
export const bodyShapes = (): BodyShapes => (shapes ??= createBodyShapes());
