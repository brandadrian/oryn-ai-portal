// SANGAL ONE · Connects joystick, buttons and swiping (src/ui/touch) with the former scripts
import { parts } from '../parts.js';
import { createTouchControls, isTouchDevice } from '../../ui/touch/touch-controls';
import { content } from '../core/loaded-data.js';
import { game } from '../core/state.js';

/** Deflection of the joystick, -1 to 1 to the right and down */
export let touchMove;
export function setup() {
  touchMove = [0, 0];
  if (!isTouchDevice()) return;
  document.documentElement.classList.add('touch');
  createTouchControls(document.getElementById('tc'), content.menus.touch, {
    isDriving: () => Boolean(game.drive),
    isNearVehicle: () => Boolean(parts.vehicles.nearVehicle()),
    isMapOpen: parts.menuHost.isMapOpen,
    labelRideButtons: (enterButton, secondButton) => game.busButtons(enterButton, secondButton),
    onWalk: (direction) => (touchMove = direction),
  });
}
