import type { MenusContent } from '../../content/schemas/menus';
import { CENTRE } from '../../domain/controls/joystick';
import { attachJoystick, type JoystickHost } from './joystick';
import { attachKeyButtons } from './key-buttons';
import { attachSwipeLook } from './swipe-look';
import { VirtualKeys } from './virtual-keys';

const LABEL_INTERVAL_MS = 250;

export interface TouchHost extends JoystickHost {
  isNearVehicle: () => boolean;
  isMapOpen: () => boolean;
  /** Sits in the funicular: looks around and cannot hop. */
  isCarried: () => boolean;
  /** Buses and scooters write their own words on the two buttons. */
  labelRideButtons: (enterButton: HTMLElement, secondButton: HTMLElement) => void;
}

/** True on phones and tablets, and with ?touch in the address to try it on a PC. */
export const isTouchDevice = (): boolean =>
  window.matchMedia('(pointer:coarse)').matches ||
  'ontouchstart' in window ||
  /[?&]touch\b/.test(window.location.search);

function part(root: HTMLElement, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`The page has no ${selector} for the touch controls`);
  return found;
}

/** Joystick, buttons and swiping for phones and tablets. The wide button is only there when it can do something. */
export function createTouchControls(root: HTMLElement, labels: MenusContent['touch'], host: TouchHost): void {
  const keys = new VirtualKeys();
  attachJoystick(part(root, '.stick'), part(root, '.knob'), keys, host);
  attachKeyButtons(root.querySelectorAll('button'), keys);
  attachSwipeLook('game');
  window.addEventListener('blur', () => {
    host.onWalk(CENTRE);
    keys.releaseAll();
  });

  const enterButton = part(root, '.bE');
  const secondButton = part(root, '.bF');
  const hopButton = part(root, '.bS');
  const mapButton = part(root, '.bM');
  window.setInterval(() => {
    const isDriving = host.isDriving();
    enterButton.textContent = isDriving ? labels.leave : labels.enter;
    enterButton.classList.toggle('open', isDriving || host.isNearVehicle());
    host.labelRideButtons(enterButton, secondButton);
    root.classList.toggle('two-ways', secondButton.style.display === 'block');
    root.classList.toggle('carried', host.isCarried());
    hopButton.textContent = isDriving ? labels.brake : labels.hop;
    mapButton.classList.toggle('open', host.isMapOpen());
  }, LABEL_INTERVAL_MS);
}
