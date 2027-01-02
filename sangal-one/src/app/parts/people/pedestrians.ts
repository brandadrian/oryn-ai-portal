// SANGAL ONE · Passers-by walk their ways and make room for the player. Rules: src/domain/people
import type { Camera } from 'three';
import { parts } from '../parts';
import type { CityPasser } from '../../people/passers';
import { PedestrianWalker } from '../../people/pedestrians';
import { game } from '../core/state';

let walker: PedestrianWalker;

export function walk(now: number): void {
  const elapsed = (now - game.walkLast) / 1000;
  game.walkLast = now;
  walker.walk(now, elapsed);
}

export function setup(): void {
  walker = new PedestrianWalker(parts.people.people, {
    player: () => ({ x: game.x, z: game.z, isDriving: game.drive }),
    camera: () => (parts.renderer.C as Camera).position,
    groundAt: (x, z) => parts.decks.walkerHeight(x, z),
    isBuiltOver: (x, z) =>
      parts.terrain.footprint(x, z) ||
      parts.trees.collisions.some(
        ([postX, postZ, radius]) => Math.abs(postX - x) < radius && Math.abs(postZ - z) < radius,
      ),
    evade: (person, at, walking, seconds) => {
      parts.reactions.evade(person, at, walking, seconds);
    },
    stagger: (person) => {
      parts.characters.stagger(person as CityPasser);
    },
  });
}
