import { element } from '../phone/elements';
import { stopEvent } from './stop-event';

const LINES =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';

export interface TouchMenuEntry {
  button: HTMLButtonElement;
  /** Name in the list, without it the button keeps its own text */
  name?: string;
  /** The list stays open, because the button only switches something */
  staysOpen?: boolean;
}

/** One button at the top right that opens a list with all buttons that do not steer. The city goes on meanwhile. */
export function createTouchMenu(label: string, entries: readonly TouchMenuEntry[]): void {
  const trigger = element('button', { id: 'moreTrigger', type: 'button', title: label, innerHTML: LINES });
  trigger.setAttribute('aria-label', label);
  const list = element('div', { id: 'more' });
  let isShown = false;
  const show = (isOpen: boolean) => {
    isShown = isOpen;
    list.hidden = !isOpen;
    trigger.setAttribute('aria-expanded', String(isOpen));
  };
  for (const { button, name, staysOpen } of entries) {
    if (name) button.textContent = name;
    if (!staysOpen)
      button.addEventListener('click', () => {
        show(false);
      });
    list.append(button);
  }
  trigger.addEventListener('click', () => {
    trigger.blur();
    show(!isShown);
  });
  // Joystick and picture stop the event on its way up, so it is caught on the way down
  window.addEventListener(
    'pointerdown',
    ({ target }) => {
      if (target instanceof Node && !list.contains(target) && !trigger.contains(target)) show(false);
    },
    true,
  );
  list.addEventListener('contextmenu', stopEvent);
  show(false);
  document.body.append(trigger, list);
}
