// SANGAL ONE · Wurst-Trudi: figure and movements, at the grill and while chasing
// Thin adapter: figure and movements are in src/world/people/wurst-trudi.ts
import { createTrudi as buildTrudi } from '../../../world/people/wurst-trudi';
import { game } from '../../core/state.js';
import { cube, hypot, tex } from '../../core/renderer.js';
import { faces } from '../people.js';
import { streetPeople } from '../street-people.js';
import { standBall, standRod } from './stand.js';

export let createTrudi;
export function setup() {
  const tools = {
    kit: streetPeople.kit,
    shapes: { cube, rod: standRod, ball: standBall },
    face: faces[0],
    paint: (width, height, paint) => tex(width, height, paint),
    groundAt: (x, z) => game.ground(x, z),
    playerDistance: (x, z) => hypot(x - game.x, z - game.z),
  };
  createTrudi = () => buildTrudi(tools);
}
