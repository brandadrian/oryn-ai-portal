// SANGAL ONE · Wurst-Trudi at the grill and while chasing. Figure and movements: src/world/people/wurst-trudi.ts
import { parts } from '../../parts';
import { createTrudi as buildTrudi, type Trudi } from '../../../../world/people/wurst-trudi';
import { game } from '../../core/state';

export function createTrudi(): Trudi {
  const { kit, plainFace } = parts.streetPeople.streetPeople;
  return buildTrudi({
    kit,
    shapes: parts.stand.standShapes,
    face: plainFace[0],
    paint: parts.renderer.tex,
    groundAt: (x, z) => game.ground(x, z),
    playerDistance: (x, z) => Math.hypot(x - game.x, z - game.z),
  });
}
