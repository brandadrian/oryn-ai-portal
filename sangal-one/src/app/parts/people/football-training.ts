// SANGAL ONE · Connects the football training at Espenmoos (src/app/football) with the game
import { parts } from '../parts';
import { FootballTraining } from '../../football/training-feature';
import type { DistrictMap } from '../../../domain/city/district-map';
import { poseKick } from '../../../world/football/footballer-motion';
import { content } from '../core/loaded-data';
import { game } from '../core/state';

export let footballTraining: FootballTraining;

/** True while the player shoots from the fixed view and nothing else can be used. */
export const isShooting = (): boolean => footballTraining.round.isRunning;

export function setup(): void {
  footballTraining = new FootballTraining(content.football, {
    ...parts.calledPeople.gameWorld,
    player: () => ({
      x: game.x,
      z: game.z,
      pace: Math.abs(game.v),
      isOnFoot: !game.drive,
    }),
    isLoaded: ({ x, z }) =>
      Boolean((parts.districts.districts as DistrictMap).tiles.get(parts.districts.tileKey(x, z))?.ground),
    holdPlayer: ({ x, z }, direction) => {
      Object.assign(game, { x, z, a: Math.PI - direction, v: 0 });
    },
    releaseControls: () => {
      game.keys = {};
      parts.calledPeople.playerPhone.screen.toggle(false);
    },
    showView: parts.camera.showFixedView,
    mission: parts.missions.missions.linkOf('football'),
    showPlayerKick: (progress) => {
      poseKick(parts.people.hero.limbs[1], progress);
    },
  });
}
