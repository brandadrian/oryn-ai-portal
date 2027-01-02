// SANGAL ONE · Connects joystick, buttons and swiping (src/ui/touch) with the former scripts
import { createTouchControls, isTouchDevice } from '../../ui/touch/touch-controls';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';
import { nearVehicle } from '../traffic/vehicles.js';
import { isMapOpen } from './menu-host.js';

/** Deflection of the joystick, -1 to 1 to the right and down */
export let touchMove;
export function setup() {
  touchMove = [0, 0];
  if (!isTouchDevice()) return;
  document.documentElement.classList.add('touch');
  createTouchControls(document.getElementById('tc'), content.menus.touch, {
    isDriving: () => Boolean(game.drive),
    isNearVehicle: () => Boolean(nearVehicle()),
    isMapOpen,
    labelRideButtons: (enterButton, secondButton) => game.busButtons(enterButton, secondButton),
    onWalk: (direction) => (touchMove = direction),
  });
}
