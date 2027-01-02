// SANGAL ONE · Bratwurst stand: market cart with grill, front side towards +z, seller behind it
// Thin adapter: the model is in src/world/people/bratwurst-stand.ts
import {
  ROOF_STRIPES,
  buildBratwurstStand as buildStand,
  createStandShapes,
} from '../../../world/people/bratwurst-stand';
import { cube } from '../../core/renderer.js';

export { ROOF_STRIPES };
export let standRod, standBall;
let shapes;
export function buildBratwurstStand(model) {
  buildStand(model, shapes);
}
export function setup() {
  shapes = createStandShapes(cube);
  ({ rod: standRod, ball: standBall } = shapes);
}
