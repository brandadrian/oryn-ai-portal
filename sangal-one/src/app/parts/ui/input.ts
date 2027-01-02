// Connects keyboard and mouse (src/ui/keyboard) with the game
import { lookPitch } from '../../../domain/controls/looking';
import type { TourStop } from '../../../domain/people/player-rules';
import { attachGameKeys } from '../../../ui/keyboard/game-keys';
import { attachMouseLook } from '../../../ui/keyboard/mouse-look';
import { game } from '../core/state';
import { parts } from '../parts';

/** When the player looked around in a vehicle the last time */
export let lastLook: number;

/** 1 while one of the keys is held down, otherwise 0 */
export const key = (...codes: string[]): number => Number(codes.some((code) => game.keys[code]));

function goToTourStop(index: number): void {
  const player: { targets: readonly TourStop[] } = parts.player;
  const stop = player.targets[index];
  if (!stop) return;
  const [x, z, , , angle, pitch] = stop;
  Object.assign(game, { exploring: false, idx: index, x, z, a: angle, pitch, drive: false, v: 0 });
  parts.menuHost.largeMap().hidden = true;
}

function look(turn: number, movementY: number): void {
  if (game.drive) {
    game.carLook += turn;
    lastLook = performance.now();
  } else game.a += turn;
  game.pitch = lookPitch(game.pitch, movementY);
}

function toggleMap(): void {
  const { largeMap, isMapOpen } = parts.menuHost;
  largeMap().hidden = isMapOpen();
  parts.citymap.mapView.centreOn(game);
}

export function setup(): void {
  const { guide, info, loading, menuHost, settings, start, vehicles } = parts;
  const { isMapOpen, isWindowOpen, largeMap } = menuHost;
  lastLook = -9999;
  attachGameKeys({
    isLocked: () => start.starting || settings.settings.open || loading.gate.isCovering,
    isGuideOpen: () => guide.archive.open,
    isInfoOpen: () => info.info.open,
    isMapOpen,
    setKey: (code, isDown) => {
      game.keys[code] = Number(isDown);
    },
    releaseKeys: menuHost.menuHost.releaseKeys,
    toggleGuide: guide.toggleGuide,
    toggleInfo: info.toggleInfo,
    showStart: start.showStart,
    toggleMap,
    closeMap: () => {
      largeMap().hidden = true;
    },
    hop: parts.camera.startHop,
    enterVehicle: () => {
      if (!parts.funicular.use()) vehicles.toggleRide();
    },
    secondRide: () => {
      if (parts.funicular.riding) parts.funicular.toggleView();
      else game.secondRide();
    },
    goToTourStop,
  });
  attachMouseLook(() => isWindowOpen() || isMapOpen() || loading.gate.isCovering, look);
}
