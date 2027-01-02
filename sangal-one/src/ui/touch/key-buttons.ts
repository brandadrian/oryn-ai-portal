import { stopEvent } from './stop-event';
import type { VirtualKeys } from './virtual-keys';

/** A pressed button is a pressed key (`data-k`). With `data-hold` one tap presses it and the next one lets it go. */
export function attachKeyButtons(buttons: Iterable<HTMLButtonElement>, keys: VirtualKeys): void {
  for (const button of buttons) {
    const code = button.dataset.k ?? '';
    const isSwitch = 'hold' in button.dataset;
    button.addEventListener('pointerdown', (event) => {
      stopEvent(event);
      const isOn = isSwitch ? button.classList.toggle('on') : true;
      button.classList.toggle('on', isOn);
      if (isOn) keys.press(code);
      else keys.release(code);
    });
    button.addEventListener('click', stopEvent);
    button.addEventListener('contextmenu', stopEvent);
    if (isSwitch) continue;
    const letGo = (event: Event) => {
      stopEvent(event);
      button.classList.remove('on');
      keys.release(code);
    };
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, letGo);
  }
}
