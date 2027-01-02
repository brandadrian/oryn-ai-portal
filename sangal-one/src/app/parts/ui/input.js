// SANGAL ONE · Connects keyboard and mouse (src/ui/keyboard) with the former scripts
import { parts } from '../parts';
import { lookPitch } from '../../../domain/controls/looking';
import { attachGameKeys } from '../../../ui/keyboard/game-keys';
import { attachMouseLook } from '../../../ui/keyboard/mouse-look';
import { game } from '../core/state';

export let lastLook;
export function key(...codes) {
  return +codes.some((code) => game.keys[code]);
}

function goToTourStop(index) {
  const [x, z, , , a, pitch] = parts.player.targets[index];
  Object.assign(game, { exploring: false, idx: index, x, z, a, pitch, drive: false, v: 0 });
  parts.menuHost.largeMap().hidden = true;
}

function look(turn, movementY) {
  if (game.drive) {
    game.carLook += turn;
    lastLook = performance.now();
  } else game.a += turn;
  game.pitch = lookPitch(game.pitch, movementY);
}

export function setup() {
  lastLook = -9999;
  attachGameKeys({
    isLocked: () => parts.start.starting || parts.settings.settings.open,
    isGuideOpen: () => parts.guide.archive.open,
    isInfoOpen: () => parts.info.info.open,
    isMapOpen: parts.menuHost.isMapOpen,
    setKey: (code, isDown) => (game.keys[code] = Number(isDown)),
    releaseKeys: parts.menuHost.menuHost.releaseKeys,
    toggleGuide: parts.guide.guide,
    toggleInfo: parts.info.showInfo,
    showStart: parts.start.showStart,
    toggleMap() {
      parts.menuHost.largeMap().hidden = parts.menuHost.isMapOpen();
      parts.citymap.mapView.centreOn(game);
    },
    closeMap: () => (parts.menuHost.largeMap().hidden = true),
    hop: parts.camera.startHop,
    enterVehicle: () => parts.vehicles.toggleRide(),
    secondRide: () => game.secondRide(),
    goToTourStop,
  });
  attachMouseLook(
    () =>
      parts.guide.archive.open ||
      parts.info.info.open ||
      parts.start.starting ||
      parts.settings.settings.open ||
      parts.menuHost.isMapOpen(),
    look,
  );
}
