// SANGAL ONE · Connects the football training at Espenmoos (src/app/football) with the former scripts
import { FootballTraining } from '../../app/football/training-feature';
import { poseKick } from '../../world/football/footballer-motion';
import { districts, tileKey } from '../city/districts.js';
import { content } from '../core/loaded-data.js';
import { PI } from '../core/renderer.js';
import { game } from '../core/state.js';
import { gameWorld } from './called-people.js';
import { hero } from './people.js';

export let footballTraining;

export function setup() {
  footballTraining = new FootballTraining(content.football, {
    ...gameWorld,
    player: () => ({
      x: game.x,
      z: game.z,
      direction: PI - game.a,
      pace: Math.abs(game.v),
      isOnFoot: !game.drive,
    }),
    isLoaded: ({ x, z }) => Boolean(districts.tiles.get(tileKey(x, z))?.ground),
    showPlayerKick: (progress) => poseKick(hero.limbs[1], progress),
  });
}
