// SANGAL ONE · Connects the missions (src/app/missions) with the game
import { parts } from '../parts';
import { MissionsFeature } from '../../missions/missions-feature';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { isAnyWindowOpen } from '../open-windows';

export let missions: MissionsFeature;

export function setup(): void {
  missions = new MissionsFeature(content.missions, {
    addToScene: (object) => parts.renderer.S.add(object),
    player: () => ({ x: game.x, z: game.z, angle: game.a }),
    groundAt: (x, z) => game.ground(x, z),
    isPaused: isAnyWindowOpen,
    jumpTo: ({ x, z, angle }) => {
      parts.travel.jumpTo(x, z, () => {
        game.a = angle;
      });
    },
    storage: localStorage,
  });
}
