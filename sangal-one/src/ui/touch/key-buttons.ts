import { stopEvent } from './stop-event';
import type { VirtualKeys } from './virtual-keys';

/** A pressed button is a pressed key (`data-k`). */
export function attachKeyButtons(buttons: Iterable<HTMLButtonElement>, keys: VirtualKeys): void {
  for (const button of buttons) {
    const code = button.dataset.k ?? '';
    button.addEventListener('pointerdown', (event) => {
      stopEvent(event);
      button.classList.add('on');
      keys.press(code);
    });
    button.addEventListener('click', stopEvent);
    button.addEventListener('contextmenu', stopEvent);
    const letGo = (event: Event) => {
      stopEvent(event);
      button.classList.remove('on');
      keys.release(code);
    };
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) button.addEventListener(type, letGo);
  }
}
