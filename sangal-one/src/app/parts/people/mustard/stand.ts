// SANGAL ONE · Shapes of the bratwurst stands, the model is in src/world/people/bratwurst-stand.ts
import { parts } from '../../parts';
import { createStandShapes, type StandShapes } from '../../../../world/people/bratwurst-stand';

export let standShapes: StandShapes;

export function setup(): void {
  standShapes = createStandShapes(parts.renderer.cube);
}
