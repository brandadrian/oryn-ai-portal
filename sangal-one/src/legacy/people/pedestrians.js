// SANGAL ONE · Passanten: laufen ihre Wege ab und weichen der Spielfigur aus
// Thin adapter: the walking rules are in src/domain/people, the connection in src/app/people
import { parts } from '../parts.js';
import { PedestrianWalker } from '../../app/people/pedestrians';
import { game } from '../core/state.js';

let walker;
export function walk(now) {
  walker ??= new PedestrianWalker(parts.people.people, {
    player: () => ({ x: game.x, z: game.z, isDriving: Boolean(game.drive) }),
    camera: () => parts.renderer.C.position,
    groundAt: (x, z) => game.ground(x, z),
    isBuiltOver: (x, z) =>
      parts.terrain.footprint(x, z) ||
      parts.trees.collisions.some(([u, v, k]) => Math.abs(u - x) < k && Math.abs(v - z) < k),
    evade: (person, at, walking, seconds) =>
      parts.reactions.evade(person, at.x, at.z, walking.x, walking.z, seconds),
    stagger: (person) => parts.characters.stagger(person),
  });
  const elapsed = (now - game.walkLast) / 1000;
  game.walkLast = now;
  walker.walk(now, elapsed);
}
export function setup() {}
