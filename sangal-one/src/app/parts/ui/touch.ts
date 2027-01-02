// Connects joystick, buttons and swiping (src/ui/touch) with the game
import { CENTRE, type Deflection } from '../../../domain/controls/joystick';
import { pageElement } from '../../../ui/page-elements';
import { createTouchControls, isTouchDevice } from '../../../ui/touch/touch-controls';
import { content } from '../core/loaded-data';
import { game } from '../core/state';
import { parts } from '../parts';

/** Deflection of the joystick, -1 to 1 to the right and down */
export let touchMove: Deflection;

export function setup(): void {
  touchMove = CENTRE;
  if (!isTouchDevice()) return;
  document.documentElement.classList.add('touch');
  createTouchControls(pageElement('tc'), content.menus.touch, {
    isDriving: () => game.drive,
    isNearVehicle: () => parts.funicular.isNear() || Boolean(parts.vehicles.nearVehicle()),
    isMapOpen: parts.menuHost.isMapOpen,
    isCarried: () => parts.funicular.riding,
    labelRideButtons: (enterButton, secondButton) => {
      game.busButtons(enterButton, secondButton);
      if (!parts.funicular.riding) return;
      secondButton.style.display = 'block';
      secondButton.textContent = content.buses.texts.buttonLook;
    },
    onWalk: (direction) => {
      touchMove = direction;
    },
  });
}
