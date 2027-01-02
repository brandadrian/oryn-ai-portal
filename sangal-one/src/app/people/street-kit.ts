import type { BufferGeometry } from 'three';
import {
  bend,
  createBodyBuilder,
  createPartsBuilder,
  createPartShapes,
  turnTo,
  type FigureTools,
} from '../../world/people/figure-builder';
import type { StreetKit } from '../../world/people/pipo';

/** The building kit that all figures with elbows and knees share. */
export function createStreetKit(tools: FigureTools, cube: BufferGeometry) {
  const shapes = { ...createPartShapes(), cube };
  const parts = createPartsBuilder(shapes.rod);
  return { parts, body: createBodyBuilder(tools, parts, shapes), shapes, bend, turnTo } satisfies StreetKit &
    Record<string, unknown>;
}
