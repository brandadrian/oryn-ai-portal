import { button, element } from './elements';

const HANDSET =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .6 3.6 1 1 0 0 1-.3 1z"/></svg>';

const ARROW_UP = '↑';

/** The phone in the pocket: always looks out a little at the edge, a press takes it out. */
export class PeekingPhone {
  readonly #root: HTMLButtonElement;
  readonly #clock = element('span', { className: 'clock' });

  /** Without a shortcut, as on a phone without keys, no key is shown. */
  constructor(label: string, shortcut: string, onPress: () => void) {
    this.#root = button('', onPress);
    this.#root.id = 'phoneTrigger';
    this.#root.title = shortcut ? `${label} (${shortcut}, ${ARROW_UP})` : label;
    this.#root.setAttribute('aria-label', label);
    this.#root.setAttribute('aria-expanded', 'false');
    this.#root.append(this.#clock, element('span', { className: 'icon', innerHTML: HANDSET }));
    if (shortcut) {
      const keys = element('span', { className: 'keys' });
      keys.append(element('kbd', { textContent: shortcut }), element('kbd', { textContent: ARROW_UP }));
      this.#root.append(keys);
    }
    document.body.append(this.#root);
  }

  showTime(time: string): void {
    this.#clock.textContent = time;
  }

  /** While the phone is in the hand, the pocket is empty. */
  setTakenOut(isTakenOut: boolean): void {
    this.#root.inert = isTakenOut;
    this.#root.classList.toggle('taken-out', isTakenOut);
    this.#root.setAttribute('aria-expanded', String(isTakenOut));
  }
}
