// SANGAL ONE · Connects the football training at Espenmoos (src/app/football) with the former scripts
import { parts } from '../parts.js';
import { FootballTraining } from '../../app/football/training-feature';
import { poseKick } from '../../world/football/footballer-motion';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

export let footballTraining;

export function setup() {
  footballTraining = new FootballTraining(content.football, {
    ...parts.calledPeople.gameWorld,
    player: () => ({
      x: game.x,
      z: game.z,
      direction: Math.PI - game.a,
      pace: Math.abs(game.v),
      isOnFoot: !game.drive,
    }),
    isLoaded: ({ x, z }) =>
      Boolean(parts.districts.districts.tiles.get(parts.districts.tileKey(x, z))?.ground),
    showPlayerKick: (progress) => poseKick(parts.people.hero.limbs[1], progress),
  });
}
