// SANGAL ONE · Wurst-Trudi: figure and movements, at the grill and while chasing
// Thin adapter: figure and movements are in src/world/people/wurst-trudi.ts
import { parts } from '../../parts.js';
import { createTrudi as buildTrudi } from '../../../world/people/wurst-trudi';
import { game } from '../../core/state.js';

export let createTrudi;
export function setup() {
  const tools = {
    kit: parts.streetPeople.streetPeople.kit,
    shapes: { cube: parts.renderer.cube, rod: parts.stand.standRod, ball: parts.stand.standBall },
    face: parts.people.faces[0],
    paint: (width, height, paint) => parts.renderer.tex(width, height, paint),
    groundAt: (x, z) => game.ground(x, z),
    playerDistance: (x, z) => Math.hypot(x - game.x, z - game.z),
  };
  createTrudi = () => buildTrudi(tools);
}
