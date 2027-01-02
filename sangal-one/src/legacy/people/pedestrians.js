// SANGAL ONE · Passanten: laufen ihre Wege ab und weichen der Spielfigur aus
// Thin adapter: the walking rules are in src/domain/people, the connection in src/app/people
import { PedestrianWalker } from '../../app/people/pedestrians';
import { footprint } from '../city/terrain.js';
import { collisions } from '../city/trees.js';
import { game } from '../core/state.js';
import { C } from '../core/renderer.js';
import { stagger } from './characters.js';
import { people } from './people.js';
import { evade } from './reactions.js';

let walker;
export function walk(now) {
  walker ??= new PedestrianWalker(people, {
    player: () => ({ x: game.x, z: game.z, isDriving: Boolean(game.drive) }),
    camera: () => C.position,
    groundAt: (x, z) => game.ground(x, z),
    isBuiltOver: (x, z) =>
      footprint(x, z) || collisions.some(([u, v, k]) => Math.abs(u - x) < k && Math.abs(v - z) < k),
    evade: (person, at, walking, seconds) => evade(person, at.x, at.z, walking.x, walking.z, seconds),
    stagger: (person) => stagger(person),
  });
  const elapsed = (now - game.walkLast) / 1000;
  game.walkLast = now;
  walker.walk(now, elapsed);
}
export function setup() {}
