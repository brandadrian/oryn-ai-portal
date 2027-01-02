// SANGAL ONE · Connects keyboard and mouse (src/ui/keyboard) with the former scripts
import { lookPitch } from '../../domain/controls/looking';
import { attachGameKeys } from '../../ui/keyboard/game-keys';
import { attachMouseLook } from '../../ui/keyboard/mouse-look';
import { game } from '../core/state.js';
import { targets } from '../people/player.js';
import { toggleRide } from '../traffic/vehicles.js';
import { startHop } from './camera.js';
import { mapView } from './citymap.js';
import { archive, guide } from './guide.js';
import { info, showInfo } from './info.js';
import { isMapOpen, largeMap, menuHost } from './menu-host.js';
import { settings } from './settings.js';
import { showStart, starting } from './start.js';

export let lastLook;
export function key(...codes) {
  return +codes.some((code) => game.keys[code]);
}

function goToTourStop(index) {
  const [x, z, , , a, pitch] = targets[index];
  Object.assign(game, { exploring: false, idx: index, x, z, a, pitch, drive: false, v: 0 });
  largeMap().hidden = true;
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
    isLocked: () => starting || settings.open,
    isGuideOpen: () => archive.open,
    isInfoOpen: () => info.open,
    isMapOpen,
    setKey: (code, isDown) => (game.keys[code] = Number(isDown)),
    releaseKeys: menuHost.releaseKeys,
    toggleGuide: guide,
    toggleInfo: showInfo,
    showStart,
    toggleMap() {
      largeMap().hidden = isMapOpen();
      mapView.centreOn(game);
    },
    closeMap: () => (largeMap().hidden = true),
    hop: startHop,
    enterVehicle: () => toggleRide(),
    secondRide: () => game.secondRide(),
    goToTourStop,
  });
  attachMouseLook(() => archive.open || info.open || starting || settings.open || isMapOpen(), look);
}
